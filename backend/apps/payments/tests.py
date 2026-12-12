from decimal import Decimal

from django.contrib.auth import get_user_model
from django.urls import reverse

from rest_framework import status
from rest_framework.test import APITestCase

from apps.catalog.models import Category, Product
from apps.orders.models import Order

from .models import Payment


User = get_user_model()


class PaymentAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="payment-user",
            email="payment-user@kolchi.test",
            password="StrongPassword123!",
        )

        self.other_user = User.objects.create_user(
            username="other-payment-user",
            email="other-payment-user@kolchi.test",
            password="StrongPassword123!",
        )

        self.category = Category.objects.create(
            name="Coffee",
            slug="coffee",
        )

        self.product = Product.objects.create(
            category=self.category,
            name="Test Coffee",
            slug="test-coffee",
            price=Decimal("450000.00"),
            stock=10,
            is_active=True,
        )

        self.order = Order.objects.create(
            user=self.user,
            shipping_address="Test Address",
            shipping_phone="09120000000",
            status=Order.Status.PENDING,
            total=Decimal("450000.00"),
        )

        self.payment = Payment.objects.create(
            order=self.order,
            user=self.user,
            amount=self.order.total,
            method=Payment.Method.ONLINE,
            status=Payment.Status.PENDING,
        )

        self.payment_url = reverse("payment-list-create")

    def authenticate(self, user=None):
        self.client.force_authenticate(user=user or self.user)

    def test_create_payment_for_owned_order(self):
        self.payment.delete()
        self.authenticate()

        response = self.client.post(
            self.payment_url,
            {"order": self.order.id},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        payment = Payment.objects.get(order=self.order)

        self.assertEqual(
            payment.status,
            Payment.Status.PENDING,
        )
        self.assertEqual(
            payment.amount,
            self.order.total,
        )

    def test_create_payment_rejects_other_users_order(self):
        self.authenticate(self.other_user)

        response = self.client.post(
            self.payment_url,
            {"order": self.order.id},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )






    def test_payment_requires_authentication(self):
        response = self.client.post(
            self.payment_url,
            {},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    def test_payment_list_only_returns_authenticated_users_payments(self):
        other_order = Order.objects.create(
            user=self.other_user,
            shipping_address="Other Address",
            shipping_phone="09121111111",
            status=Order.Status.PENDING,
            total=Decimal("120000.00"),
        )
        Payment.objects.create(
            order=other_order,
            user=self.other_user,
            amount=other_order.total,
            method=Payment.Method.ONLINE,
            status=Payment.Status.PENDING,
        )
        self.authenticate()
        response = self.client.get(self.payment_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data.get("results", response.data)
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["id"], self.payment.id)

    def test_create_payment_requires_order(self):
        self.authenticate()
        response = self.client.post(self.payment_url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Payment.objects.count(), 1)

    def test_create_payment_rejects_cancelled_order(self):
        self.authenticate()
        self.order.status = Order.Status.CANCELLED
        self.order.save(update_fields=["status", "updated_at"])
        response = self.client.post(
            self.payment_url, {"order": self.order.id}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, Payment.Status.PENDING)

    def test_create_payment_rejects_paid_order(self):
        self.authenticate()
        self.order.status = Order.Status.PAID
        self.order.save(update_fields=["status", "updated_at"])
        response = self.client.post(
            self.payment_url, {"order": self.order.id}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.payment.refresh_from_db()
        self.assertEqual(self.payment.status, Payment.Status.PENDING)

    def test_repeated_create_payment_reuses_existing_pending_payment(self):
        self.authenticate()
        first = self.client.post(
            self.payment_url, {"order": self.order.id}, format="json"
        )
        second = self.client.post(
            self.payment_url, {"order": self.order.id}, format="json"
        )
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(Payment.objects.filter(order=self.order).count(), 1)
        self.assertEqual(first.data["id"], second.data["id"])

from urllib.parse import parse_qs, urlsplit

from django.test import TestCase, override_settings

from .models import PaymentAttempt
from .services import (
    PaymentServiceError,
    start_payment,
    verify_payment,
)


class PaymentServiceTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="payment-service-user",
            email="payment-service@kolchi.test",
            password="StrongPassword123!",
        )
        self.order = Order.objects.create(
            user=self.user,
            shipping_address="Service Test Address",
            shipping_phone="09120000000",
            status=Order.Status.PENDING,
            total=Decimal("450000.00"),
        )

    @override_settings(DEBUG=True, PAYMENTS_MOCK_RESULT="succeeded")
    def test_start_and_verify_mock_payment(self):
        started = start_payment(
            self.order,
            self.user,
            "mock",
            "http://localhost:9000/api/v1/payments/callback/",
        )

        self.assertTrue(started["redirect_url"])
        self.assertEqual(
            started["attempt"].status,
            PaymentAttempt.Status.PENDING,
        )

        query = parse_qs(urlsplit(started["redirect_url"]).query)
        callback_data = {
            "reference": query["reference"][0],
            "token": query["token"][0],
        }

        verified = verify_payment(
            started["attempt"].pk,
            callback_data,
        )

        self.order.refresh_from_db()
        started["payment"].refresh_from_db()
        started["attempt"].refresh_from_db()

        self.assertTrue(verified["success"])
        self.assertEqual(started["payment"].status, Payment.Status.PAID)
        self.assertEqual(self.order.status, Order.Status.PAID)
        self.assertEqual(
            started["attempt"].status,
            PaymentAttempt.Status.SUCCEEDED,
        )

    @override_settings(DEBUG=True, PAYMENTS_MOCK_RESULT="succeeded")
    def test_mock_callback_cannot_be_reused_to_pay_twice(self):
        started = start_payment(
            self.order,
            self.user,
            "mock",
            "http://localhost:9000/api/v1/payments/callback/",
        )
        query = parse_qs(urlsplit(started["redirect_url"]).query)
        callback_data = {
            "reference": query["reference"][0],
            "token": query["token"][0],
        }

        first = verify_payment(started["attempt"].pk, callback_data)
        second = verify_payment(started["attempt"].pk, callback_data)

        self.assertTrue(first["success"])
        self.assertTrue(second["success"])
        self.assertTrue(second["reused"])

    @override_settings(DEBUG=True, PAYMENTS_MOCK_RESULT="succeeded")
    def test_invalid_mock_callback_does_not_pay_order(self):
        started = start_payment(
            self.order,
            self.user,
            "mock",
            "http://localhost:9000/api/v1/payments/callback/",
        )

        result = verify_payment(
            started["attempt"].pk,
            {"reference": "wrong", "token": "invalid"},
        )

        self.order.refresh_from_db()
        started["payment"].refresh_from_db()

        self.assertFalse(result["success"])
        self.assertEqual(self.order.status, Order.Status.PENDING)
        self.assertEqual(started["payment"].status, Payment.Status.PENDING)

    def test_unsupported_gateway_is_rejected(self):
        with self.assertRaises(PaymentServiceError):
            start_payment(
                self.order,
                self.user,
                "unknown",
                "http://localhost:9000/callback/",
            )


class PaymentCallbackAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="payment-callback-user",
            email="payment-callback@kolchi.test",
            password="StrongPassword123!",
        )
        self.order = Order.objects.create(
            user=self.user,
            shipping_address="Callback Test Address",
            shipping_phone="09120000000",
            status=Order.Status.PENDING,
            total=Decimal("450000.00"),
        )
        self.start_url = reverse("payment-start")
        self.callback_url = reverse("payment-callback")

    @override_settings(
        DEBUG=True,
        PAYMENTS_FRONTEND_URL="http://localhost:3000",
        PAYMENTS_MOCK_RESULT="succeeded",
    )
    def test_successful_callback_redirects_to_order(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.start_url,
            {"order": self.order.pk},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        query = parse_qs(urlsplit(response.data["redirect_url"]).query)
        callback = self.client.get(
            self.callback_url,
            {
                "attempt_id": response.data["attempt_id"],
                "reference": query["reference"][0],
                "token": query["token"][0],
            },
        )

        self.assertEqual(callback.status_code, 302)
        self.assertEqual(
            callback["Location"],
            f"http://localhost:3000/orders/{self.order.pk}?payment_result=success",
        )
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, Order.Status.PAID)

    @override_settings(
        DEBUG=True,
        PAYMENTS_FRONTEND_URL="http://localhost:3000",
        PAYMENTS_MOCK_RESULT="failed",
    )
    def test_failed_callback_redirects_without_paying_order(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.start_url,
            {"order": self.order.pk},
            format="json",
        )
        query = parse_qs(urlsplit(response.data["redirect_url"]).query)

        callback = self.client.get(
            self.callback_url,
            {
                "attempt_id": response.data["attempt_id"],
                "reference": query["reference"][0],
                "token": query["token"][0],
            },
        )

        self.assertEqual(callback.status_code, 302)
        self.assertIn("payment_result=failed", callback["Location"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, Order.Status.PENDING)

    @override_settings(
        DEBUG=True,
        PAYMENTS_FRONTEND_URL="http://localhost:3000",
        PAYMENTS_MOCK_RESULT="succeeded",
    )
    def test_invalid_callback_does_not_pay_order(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.start_url,
            {"order": self.order.pk},
            format="json",
        )
        callback = self.client.get(
            self.callback_url,
            {
                "attempt_id": response.data["attempt_id"],
                "reference": "invalid",
                "token": "invalid",
            },
        )

        self.assertEqual(callback.status_code, 302)
        self.assertIn("payment_result=error", callback["Location"])
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, Order.Status.PENDING)
