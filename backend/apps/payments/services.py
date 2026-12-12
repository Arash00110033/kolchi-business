from collections.abc import Mapping
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from django.db import transaction
from django.utils import timezone

from apps.orders.models import Order

from .gateways.registry import get_gateway
from .models import Payment, PaymentAttempt


class PaymentServiceError(Exception):
    pass


def start_payment(order, user, gateway_name, callback_url):
    with transaction.atomic():
        locked_order = Order.objects.select_for_update().get(pk=order.pk)

        if locked_order.user_id != user.pk:
            raise PaymentServiceError("Order ownership is invalid.")

        if locked_order.status in (
            Order.Status.CANCELLED,
            Order.Status.PAID,
        ):
            raise PaymentServiceError("Order cannot be paid.")

        if not locked_order.can_transition_to(Order.Status.PAID):
            raise PaymentServiceError("Order cannot transition to paid.")

        payment, _ = Payment.objects.get_or_create(
            order=locked_order,
            defaults={
                "user": user,
                "amount": locked_order.total,
                "method": Payment.Method.ONLINE,
                "status": Payment.Status.PENDING,
            },
        )

        if payment.user_id != user.pk:
            raise PaymentServiceError("Payment ownership is invalid.")

        if payment.status != Payment.Status.PENDING:
            raise PaymentServiceError("Payment is not pending.")

        if payment.amount != locked_order.total:
            raise PaymentServiceError("Payment amount does not match order.")

        existing = payment.attempts.filter(
            gateway=gateway_name,
            status=PaymentAttempt.Status.PENDING,
        ).exclude(redirect_url="").first()

        if existing:
            return {
                "payment": payment,
                "attempt": existing,
                "redirect_url": existing.redirect_url,
                "reused": True,
            }

        attempt = PaymentAttempt.objects.create(
            payment=payment,
            gateway=gateway_name,
            amount=payment.amount,
        )

    try:
        parts = urlsplit(callback_url)
        query = [
            (key, value)
            for key, value in parse_qsl(parts.query, keep_blank_values=True)
            if key != "attempt_id"
        ]
        query.append(("attempt_id", str(attempt.pk)))
        callback_url = urlunsplit((
            parts.scheme,
            parts.netloc,
            parts.path,
            urlencode(query),
            parts.fragment,
        ))

        gateway = get_gateway(gateway_name)
        result = gateway.create_payment(attempt, callback_url)

        if (
            not isinstance(result, dict)
            or not result.get("success")
            or not result.get("provider_reference")
            or not result.get("redirect_url")
        ):
            raise PaymentServiceError("Gateway could not create payment.")

        attempt.provider_reference = result["provider_reference"]
        attempt.redirect_url = result["redirect_url"]
        attempt.save(update_fields=[
            "provider_reference",
            "redirect_url",
            "updated_at",
        ])

    except Exception as exc:
        PaymentAttempt.objects.filter(
            pk=attempt.pk,
            status=PaymentAttempt.Status.PENDING,
        ).update(
            status=PaymentAttempt.Status.FAILED,
            failure_reason=str(exc)[:255],
            completed_at=timezone.now(),
        )
        if isinstance(exc, PaymentServiceError):
            raise
        raise PaymentServiceError("Unable to start payment.") from exc

    return {
        "payment": payment,
        "attempt": attempt,
        "redirect_url": attempt.redirect_url,
        "reused": False,
    }


def verify_payment(attempt_id, callback_data):
    try:
        attempt = PaymentAttempt.objects.select_related(
            "payment",
            "payment__order",
        ).get(pk=attempt_id)
    except PaymentAttempt.DoesNotExist as exc:
        raise PaymentServiceError("Payment attempt was not found.") from exc

    if attempt.status == PaymentAttempt.Status.SUCCEEDED:
        return {
            "success": True,
            "status": "succeeded",
            "attempt": attempt,
            "reused": True,
        }

    if attempt.status != PaymentAttempt.Status.PENDING:
        raise PaymentServiceError("Payment attempt is not pending.")

    if not isinstance(callback_data, Mapping):
        return {
            "success": False,
            "status": "invalid",
            "message": "Invalid callback data.",
        }

    try:
        gateway = get_gateway(attempt.gateway)
        result = gateway.verify_payment(attempt, callback_data)
    except Exception as exc:
        raise PaymentServiceError(
            "Payment gateway verification failed."
        ) from exc

    if not isinstance(result, dict):
        raise PaymentServiceError(
            "Payment gateway returned an invalid response."
        )

    # An unauthenticated callback must not change payment state.
    if result.get("verified") is not True:
        return {
            "success": False,
            "status": "unverified",
            "message": result.get("message", "Callback could not be verified."),
        }

    success = result.get("success")
    if type(success) is not bool:
        raise PaymentServiceError(
            "Payment gateway returned an invalid success value."
        )

    provider_reference = result.get("provider_reference")
    if (
        not isinstance(provider_reference, str)
        or not provider_reference
        or provider_reference != attempt.provider_reference
    ):
        raise PaymentServiceError(
            "Verified provider reference is missing or invalid."
        )

    if not success:
        with transaction.atomic():
            locked_attempt = PaymentAttempt.objects.select_for_update().get(
                pk=attempt.pk
            )
            locked_payment = Payment.objects.select_for_update().get(
                pk=locked_attempt.payment_id
            )

            if locked_attempt.status == PaymentAttempt.Status.SUCCEEDED:
                return {
                    "success": True,
                    "status": "succeeded",
                    "attempt": locked_attempt,
                    "reused": True,
                }

            if locked_attempt.status != PaymentAttempt.Status.PENDING:
                raise PaymentServiceError(
                    "Payment attempt is no longer pending."
                )

            locked_attempt.status = PaymentAttempt.Status.FAILED
            locked_attempt.failure_reason = str(
                result.get("message") or "Payment was declined."
            )[:255]
            locked_attempt.completed_at = timezone.now()
            locked_attempt.save(
                update_fields=[
                    "status",
                    "failure_reason",
                    "completed_at",
                    "updated_at",
                ]
            )

        return {
            "success": False,
            "status": "failed",
            "attempt": locked_attempt,
        }

    with transaction.atomic():
        locked_attempt = PaymentAttempt.objects.select_for_update().get(
            pk=attempt.pk
        )
        locked_payment = Payment.objects.select_for_update().get(
            pk=locked_attempt.payment_id
        )
        locked_order = Order.objects.select_for_update().get(
            pk=locked_payment.order_id
        )

        if locked_attempt.status == PaymentAttempt.Status.SUCCEEDED:
            return {
                "success": True,
                "status": "succeeded",
                "attempt": locked_attempt,
                "reused": True,
            }

        if locked_attempt.status != PaymentAttempt.Status.PENDING:
            raise PaymentServiceError(
                "Payment attempt is no longer pending."
            )

        if locked_payment.status != Payment.Status.PENDING:
            raise PaymentServiceError("Payment is no longer pending.")

        if locked_attempt.amount != locked_payment.amount:
            raise PaymentServiceError("Payment amount mismatch.")

        if locked_payment.amount != locked_order.total:
            raise PaymentServiceError("Order amount mismatch.")

        if not locked_order.can_transition_to(Order.Status.PAID):
            raise PaymentServiceError(
                "Order cannot transition to paid."
            )

        locked_attempt.status = PaymentAttempt.Status.SUCCEEDED
        locked_attempt.provider_reference = provider_reference
        locked_attempt.failure_reason = ""
        locked_attempt.completed_at = timezone.now()
        locked_attempt.save(
            update_fields=[
                "status",
                "provider_reference",
                "failure_reason",
                "completed_at",
                "updated_at",
            ]
        )

        locked_payment.status = Payment.Status.PAID
        locked_payment.transaction_id = provider_reference
        locked_payment.save(
            update_fields=["status", "transaction_id", "updated_at"]
        )

        locked_order.transition_to(Order.Status.PAID)
        locked_order.save()

    return {
        "success": True,
        "status": "succeeded",
        "attempt": locked_attempt,
        "reused": False,
    }
