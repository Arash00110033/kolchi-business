from collections.abc import Mapping
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from django.conf import settings
from django.core import signing
from django.core.exceptions import ImproperlyConfigured
from django.core.signing import BadSignature

from .base import BasePaymentGateway


class MockGateway(BasePaymentGateway):
    gateway_name = "mock"
    signing_salt = "payments.mock.gateway.v1"

    def _ensure_debug_mode(self):
        if not settings.DEBUG:
            raise ImproperlyConfigured(
                "Mock Gateway is available only in DEBUG mode."
            )

    def create_payment(self, attempt, callback_url):
        self._ensure_debug_mode()

        parts = urlsplit(callback_url)
        if parts.scheme not in ("http", "https") or not parts.netloc:
            raise ValueError("A valid absolute callback URL is required.")

        outcome = getattr(settings, "PAYMENTS_MOCK_RESULT", "succeeded")
        if outcome not in ("succeeded", "failed"):
            raise ImproperlyConfigured(
                "PAYMENTS_MOCK_RESULT must be succeeded or failed."
            )

        reference = f"mock_{signing.Signer().signature(str(attempt.pk))[:32]}"

        token = signing.dumps(
            {
                "attempt_id": attempt.pk,
                "reference": reference,
                "outcome": outcome,
            },
            salt=self.signing_salt,
        )

        query = dict(parse_qsl(parts.query, keep_blank_values=True))
        query.update({
            "reference": reference,
            "token": token,
        })

        redirect_url = urlunsplit((
            parts.scheme,
            parts.netloc,
            parts.path,
            urlencode(query),
            parts.fragment,
        ))

        return {
            "success": True,
            "provider_reference": reference,
            "redirect_url": redirect_url,
        }

    def verify_payment(self, attempt, callback_data):
        self._ensure_debug_mode()

        if not isinstance(callback_data, Mapping):
            return {
                "verified": False,
                "success": False,
                "status": "invalid",
                "message": "Invalid callback data.",
            }

        token = callback_data.get("token")
        if not isinstance(token, str) or not token:
            return {
                "verified": False,
                "success": False,
                "status": "invalid",
                "message": "Missing callback token.",
            }

        try:
            payload = signing.loads(
                token,
                salt=self.signing_salt,
                max_age=900,
            )
        except (BadSignature, TypeError, ValueError):
            return {
                "verified": False,
                "success": False,
                "status": "invalid",
                "message": "Invalid or expired callback token.",
            }

        if not isinstance(payload, dict):
            return {
                "verified": False,
                "success": False,
                "status": "invalid",
                "message": "Invalid callback payload.",
            }

        reference = payload.get("reference")
        outcome = payload.get("outcome")
        attempt_id = payload.get("attempt_id")

        if (
            str(attempt_id) != str(attempt.pk)
            or not isinstance(reference, str)
            or not reference
            or reference != attempt.provider_reference
            or outcome not in ("succeeded", "failed")
        ):
            return {
                "verified": False,
                "success": False,
                "status": "invalid",
                "message": "Callback does not match payment attempt.",
            }

        return {
            "verified": True,
            "success": outcome == "succeeded",
            "status": outcome,
            "provider_reference": reference,
        }
