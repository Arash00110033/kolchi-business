from urllib.parse import urlencode

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.http import HttpResponseRedirect
from django.urls import reverse
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.orders.models import Order

from .models import Payment, PaymentAttempt
from .services import PaymentServiceError, start_payment, verify_payment
from .serializers import PaymentSerializer


class PaymentListCreateAPIView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return Payment.objects.filter(
            user=self.request.user,
        ).select_related(
            "order",
        )

    def create(self, request, *args, **kwargs):
        order_id = request.data.get("order")

        if not order_id:
            return Response(
                {"detail": "Order is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = get_object_or_404(
            Order.objects.select_related("user"),
            id=order_id,
            user=request.user,
        )

        if order.status == Order.Status.CANCELLED:
            return Response(
                {"detail": "Cancelled orders cannot be paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if order.status == Order.Status.PAID:
            return Response(
                {"detail": "This order is already paid."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment, created = Payment.objects.get_or_create(
            order=order,
            defaults={
                "user": request.user,
                "amount": order.total,
                "method": Payment.Method.ONLINE,
                "status": Payment.Status.PENDING,
            },
        )

        if payment.user_id != request.user.id:
            return Response(
                {"detail": "Payment does not belong to this user."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if payment.status == Payment.Status.PAID:
            return Response(
                {"detail": "This payment is already completed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if payment.amount != order.total:
            payment.amount = order.total
            payment.save(
                update_fields=["amount", "updated_at"],
            )

        response_status = (
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        )

        return Response(
            PaymentSerializer(payment).data,
            status=response_status,
        )


class PaymentStartAPIView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        order_id = request.data.get("order")
        gateway_name = request.data.get("gateway", "mock")

        if not order_id:
            return Response(
                {"detail": "Order is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = get_object_or_404(
            Order,
            pk=order_id,
            user=request.user,
        )

        callback_url = request.build_absolute_uri(
            reverse("payment-callback")
        )

        try:
            result = start_payment(
                order,
                request.user,
                gateway_name,
                callback_url,
            )
        except PaymentServiceError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "payment_id": result["payment"].pk,
                "attempt_id": result["attempt"].pk,
                "redirect_url": result["redirect_url"],
                "reused": result["reused"],
            },
            status=status.HTTP_200_OK,
        )


class PaymentCallbackAPIView(APIView):
    permission_classes = (permissions.AllowAny,)

    def _redirect(self, order_id=None, result="error"):
        frontend_url = getattr(settings, "PAYMENTS_FRONTEND_URL", None)
        if not frontend_url:
            raise ImproperlyConfigured(
                "PAYMENTS_FRONTEND_URL must be configured."
            )

        path = (
            f"/orders/{order_id}"
            if order_id is not None
            else "/orders/"
        )
        query = urlencode({"payment_result": result})
        return HttpResponseRedirect(
            f"{frontend_url.rstrip('/')}{path}?{query}"
        )

    def get(self, request):
        attempt_id = request.query_params.get("attempt_id")
        if not attempt_id:
            return self._redirect()

        try:
            attempt = PaymentAttempt.objects.select_related(
                "payment",
                "payment__order",
            ).get(pk=attempt_id)
        except (PaymentAttempt.DoesNotExist, ValueError, TypeError):
            return self._redirect()

        order_id = attempt.payment.order_id

        try:
            result = verify_payment(attempt.pk, request.query_params)
        except PaymentServiceError:
            return self._redirect(order_id, "error")

        if result.get("success") is True:
            return self._redirect(order_id, "success")

        if result.get("status") == "failed":
            return self._redirect(order_id, "failed")

        return self._redirect(order_id, "error")
