from django.http import Http404
from django.shortcuts import get_object_or_404

from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied

from apps.core.permissions.store import can_access_store
from apps.core.permissions.store_permissions import has_store_permission
from apps.stores.models import Store

from .models import Payment
from .admin_serializers import AdminPaymentSerializer


class AdminPaymentListAPIView(generics.ListAPIView):
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = AdminPaymentSerializer

    def get_queryset(self):
        store = get_object_or_404(
            Store,
            pk=self.kwargs["store_id"],
            is_active=True,
        )

        if not can_access_store(self.request.user, store):
            raise Http404

        if not has_store_permission(
            self.request.user,
            store,
            "payments",
        ):
            raise PermissionDenied("Payment access is not permitted.")

        return (
            Payment.objects
            .filter(order__store=store)
            .select_related("order", "user", "order__store")
            .prefetch_related("attempts")
            .order_by("-created_at")
        )