from django.urls import path

from .views import (
    PaymentCallbackAPIView,
    PaymentListCreateAPIView,
    PaymentStartAPIView,
)


urlpatterns = [
    path(
        "start/",
        PaymentStartAPIView.as_view(),
        name="payment-start",
    ),
    path(
        "callback/",
        PaymentCallbackAPIView.as_view(),
        name="payment-callback",
    ),
    path(
        "",
        PaymentListCreateAPIView.as_view(),
        name="payment-list-create",
    ),
]
