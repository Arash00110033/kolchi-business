from django.test import TestCase
from rest_framework.test import APIClient

from apps.stores.models import Store
from apps.users.models import User


class StorePublicConfigTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(
            username="public-config-owner",
            email="public-config-owner@test.local",
            password="StrongPass123!",
        )
        self.store = Store.objects.create(
            owner=self.owner,
            name="Public Config Test",
            slug="public-config-test",
            default_locale="fa",
            enabled_locales=[],
            theme_preset="modern",
            theme_overrides={},
        )
        self.url = f"/api/v1/stores/{self.store.id}/config/"

    def test_default_locale_is_in_enabled_locales(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["default_locale"], "fa")
        self.assertIn("fa", response.data["enabled_locales"])

    def test_public_config_returns_theme_settings(self):
        self.store.theme_preset = "ocean"
        self.store.theme_overrides = {"primary": "#123456"}
        self.store.save(update_fields=["theme_preset", "theme_overrides"])

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["theme_preset"], "ocean")
        self.assertEqual(
            response.data["theme_overrides"],
            {"primary": "#123456"},
        )

    def test_inactive_store_public_config_returns_404(self):
        self.store.is_active = False
        self.store.save(update_fields=["is_active"])

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 404)