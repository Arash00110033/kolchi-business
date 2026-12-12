from django.urls import path

from .admin_views import AdminPaymentListAPIView


urlpatterns = [
    path(
        "stores/<int:store_id>/payments/",
        AdminPaymentListAPIView.as_view(),
        name="admin-payment-list",
    ),
]