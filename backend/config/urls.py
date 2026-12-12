from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import include, path

from apps.core.views import health_check


urlpatterns = [
    path("admin/", admin.site.urls),

    path(
        "api/v1/owner/",
        include("apps.platform_control.urls"),
    ),

    path(
        "api/v1/health/",
        health_check,
        name="health-check",
    ),

    path(
        "api/v1/",
        include("apps.catalog.urls"),
    ),
    path(
        "api/v1/",
        include("apps.stores.urls"),
    ),

    path(
        "api/v1/auth/",
        include("apps.users.urls"),
    ),

    path(
        "api/v1/cart/",
        include("apps.cart.urls"),
    ),

    path(
        "api/v1/wishlist/",
        include("apps.wishlist.urls"),
    ),

    path(
        "api/v1/payments/",
        include("apps.payments.urls"),
    ),

    path(
        "api/v1/admin/",
        include("apps.orders.admin_urls"),
    ),

    path(
        "api/v1/admin/",
        include("apps.stores.admin_urls"),
    ),

    path(
        "api/v1/admin/",
        include("apps.inventory.admin_urls"),
    ),
    path(
        "api/v1/admin/",
        include("apps.payments.admin_urls"),
    ),

    path(
        "api/v1/orders/",
        include("apps.orders.urls"),
    ),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
