from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

from apps.stores.models import (
    Store,
    StoreMembership,
    StoreMembershipPermission,
)

from .models import Category, Product


User = get_user_model()


class AdminCatalogAPITests(TestCase):

    def setUp(self):
        self.client = APIClient()

        self.owner_a = User.objects.create_user(
            username="catalog_owner_a",
            email="catalog-owner-a@test.local",
            password="TestPassword123!",
        )

        self.owner_b = User.objects.create_user(
            username="catalog_owner_b",
            email="catalog-owner-b@test.local",
            password="TestPassword123!",
        )

        self.editor_a = User.objects.create_user(
            username="catalog_editor_a",
            email="catalog-editor-a@test.local",
            password="TestPassword123!",
        )

        self.store_a = Store.objects.create(
            owner=self.owner_a,
            name="Catalog Store A",
            slug="catalog-store-a",
        )

        self.store_b = Store.objects.create(
            owner=self.owner_b,
            name="Catalog Store B",
            slug="catalog-store-b",
        )

        editor_membership = StoreMembership.objects.create(
            store=self.store_a,
            user=self.editor_a,
            role=StoreMembership.Role.EDITOR,
        )

        StoreMembershipPermission.objects.create(
            membership=editor_membership,
            code="products",
        )

        self.category_a = Category.objects.create(
            store=self.store_a,
            name="Coffee",
            slug="coffee-admin-test",
        )

        self.product_a = Product.objects.create(
            store=self.store_a,
            category=self.category_a,
            name="Coffee Product",
            slug="coffee-admin-product",
            price="100000.00",
            stock=5,
        )

    def auth(self, user):
        self.client.force_authenticate(user=user)

    def test_owner_can_list_products(self):
        self.auth(self.owner_a)

        response = self.client.get(
            f"/api/v1/admin/stores/{self.store_a.id}/products/"
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    def test_owner_can_create_product(self):
        self.auth(self.owner_a)

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": self.category_a.id,
                "name": "New Product",
                "slug": "new-admin-product",
                "description": "Created by store owner.",
                "price": "250000.00",
                "stock": 10,
                "image_url": "",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.data["store"],
            self.store_a.id,
        )

    def test_editor_can_update_product(self):
        self.auth(self.editor_a)

        response = self.client.patch(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{self.product_a.id}/",
            {"name": "Updated Product"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data["name"],
            "Updated Product",
        )

    def test_cross_store_product_is_hidden(self):
        self.auth(self.owner_b)

        response = self.client.get(
            f"/api/v1/admin/stores/{self.store_b.id}/products/{self.product_a.id}/"
        )

        self.assertEqual(response.status_code, 404)

    def test_cross_store_category_cannot_be_used(self):
        category_b = Category.objects.create(
            store=self.store_b,
            name="Other",
            slug="other-admin-test",
        )

        self.auth(self.owner_a)

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": category_b.id,
                "name": "Invalid Product",
                "slug": "invalid-cross-store-product",
                "price": "100000.00",
                "stock": 1,
                "image_url": "",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_editor_cannot_delete_product(self):
        self.auth(self.editor_a)

        response = self.client.delete(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{self.product_a.id}/"
        )

        self.assertEqual(response.status_code, 403)


    def test_owner_cannot_delete_product_with_inventory_history(self):
        from apps.inventory.models import InventoryItem

        item = InventoryItem.objects.create(
            product=self.product_a,
            store=self.store_a,
            quantity=5,
        )
        self.auth(self.owner_a)
        response = self.client.delete(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{self.product_a.id}/"
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.data)
        self.assertIn("سابقه انبار", str(response.data["detail"]))
        self.assertTrue(Product.objects.filter(pk=self.product_a.pk).exists())
        self.assertTrue(
            InventoryItem.objects.filter(
                pk=item.pk, product=self.product_a
            ).exists()
        )
    def test_owner_can_delete_product(self):
        self.auth(self.owner_a)

        response = self.client.delete(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{self.product_a.id}/"
        )

        self.assertEqual(response.status_code, 204)
    def test_owner_can_delete_product_removes_image_files_after_commit(self):
        from tempfile import TemporaryDirectory
        from django.core.files.uploadedfile import SimpleUploadedFile
        from django.test.utils import override_settings
        from .models import ProductImage

        self.auth(self.owner_a)

        with TemporaryDirectory() as media_root:
            with override_settings(MEDIA_ROOT=media_root):
                image = ProductImage.objects.create(
                    product=self.product_a,
                    image=SimpleUploadedFile(
                        "delete-test.png", b"test-image-content",
                        content_type="image/png",
                    ),
                )
                storage = image.image.storage
                image_name = image.image.name
                self.assertTrue(storage.exists(image_name))

                with self.captureOnCommitCallbacks(execute=True):
                    response = self.client.delete(
                        f"/api/v1/admin/stores/{self.store_a.id}/products/{self.product_a.id}/"
                    )

                self.assertEqual(response.status_code, 204)
                self.assertFalse(storage.exists(image_name))
    def test_editor_without_products_permission_is_denied(self):
        editor_no_permission = User.objects.create_user(
            username="catalog_editor_no_permission",
            email="catalog-editor-no-permission@test.local",
            password="TestPassword123!",
        )

        StoreMembership.objects.create(
            store=self.store_a,
            user=editor_no_permission,
            role=StoreMembership.Role.EDITOR,
        )

        self.auth(editor_no_permission)

        response = self.client.get(
            f"/api/v1/admin/stores/{self.store_a.id}/products/"
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_with_products_can_manage_product(self):
        admin_a = User.objects.create_user(
            username="catalog_admin_products",
            email="catalog-admin-products@test.local",
            password="TestPassword123!",
        )

        membership = StoreMembership.objects.create(
            store=self.store_a,
            user=admin_a,
            role=StoreMembership.Role.ADMIN,
        )

        StoreMembershipPermission.objects.create(
            membership=membership,
            code="products",
        )

        self.auth(admin_a)

        create_response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": self.category_a.id,
                "name": "Admin Product",
                "slug": "admin-products-test",
                "description": "Created by store admin.",
                "price": "150000.00",
                "stock": 3,
                "image_url": "",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)

        product_id = create_response.data["id"]

        update_response = self.client.patch(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{product_id}/",
            {"name": "Admin Product Updated"},
            format="json",
        )

        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(
            update_response.data["name"],
            "Admin Product Updated",
        )

        delete_response = self.client.delete(
            f"/api/v1/admin/stores/{self.store_a.id}/products/{product_id}/"
        )

        self.assertEqual(delete_response.status_code, 204)

    def test_admin_without_products_permission_is_denied(self):
        admin_no_products = User.objects.create_user(
            username="catalog_admin_no_products",
            email="catalog-admin-no-products@test.local",
            password="TestPassword123!",
        )

        StoreMembership.objects.create(
            store=self.store_a,
            user=admin_no_products,
            role=StoreMembership.Role.ADMIN,
        )

        self.auth(admin_no_products)

        response = self.client.get(
            f"/api/v1/admin/stores/{self.store_a.id}/products/"
        )

        self.assertEqual(response.status_code, 403)

    def test_admin_with_categories_can_manage_category(self):
        admin_categories = User.objects.create_user(
            username="catalog_admin_categories",
            email="catalog-admin-categories@test.local",
            password="TestPassword123!",
        )

        membership = StoreMembership.objects.create(
            store=self.store_a,
            user=admin_categories,
            role=StoreMembership.Role.ADMIN,
        )

        StoreMembershipPermission.objects.create(
            membership=membership,
            code="categories",
        )

        self.auth(admin_categories)

        create_response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/categories/",
            {
                "name": "Admin Category",
                "slug": "admin-category-test",
                "description": "Created by store admin.",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(create_response.status_code, 201)

        category_id = create_response.data["id"]

        update_response = self.client.patch(
            f"/api/v1/admin/stores/{self.store_a.id}/categories/{category_id}/",
            {"name": "Admin Category Updated"},
            format="json",
        )

        self.assertEqual(update_response.status_code, 200)
        self.assertEqual(
            update_response.data["name"],
            "Admin Category Updated",
        )

        delete_response = self.client.delete(
            f"/api/v1/admin/stores/{self.store_a.id}/categories/{category_id}/"
        )

        self.assertEqual(delete_response.status_code, 204)

    def test_admin_without_categories_permission_is_denied(self):
        admin_no_categories = User.objects.create_user(
            username="catalog_admin_no_categories",
            email="catalog-admin-no-categories@test.local",
            password="TestPassword123!",
        )

        StoreMembership.objects.create(
            store=self.store_a,
            user=admin_no_categories,
            role=StoreMembership.Role.ADMIN,
        )

        self.auth(admin_no_categories)

        response = self.client.get(
            f"/api/v1/admin/stores/{self.store_a.id}/categories/"
        )

        self.assertEqual(response.status_code, 403)
    def test_owner_can_upload_product_images(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        from .models import ProductImage

        self.auth(self.owner_a)

        def make_image(name, color):
            buffer = BytesIO()
            Image.new("RGB", (8, 8), color=color).save(buffer, format="PNG")
            return SimpleUploadedFile(
                name, buffer.getvalue(), content_type="image/png"
            )

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Gallery Upload Product",
                "slug": "gallery-upload-product",
                "price": "250000.00",
                "stock": "2",
                "image_files": [
                    make_image("first.png", "red"),
                    make_image("second.png", "blue"),
                ],
                "primary_image_index": "1",
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 201, response.data)
        images = list(
            ProductImage.objects.filter(
                product_id=response.data["id"]
            ).order_by("sort_order")
        )
        self.assertEqual(len(images), 2)
        self.assertEqual([image.sort_order for image in images], [0, 1])
        self.assertEqual([image.is_primary for image in images], [False, True])
        self.assertTrue(all(image.image and image.image.storage.exists(image.image.name) for image in images))

    def test_owner_can_replace_product_images(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        from .models import ProductImage

        self.auth(self.owner_a)

        def make_image(name, color):
            buffer = BytesIO()
            Image.new("RGB", (8, 8), color=color).save(buffer, format="PNG")
            return SimpleUploadedFile(
                name, buffer.getvalue(), content_type="image/png"
            )

        create_response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Gallery Replace Product",
                "slug": "gallery-replace-product",
                "price": "250000.00",
                "stock": "2",
                "image_files": [make_image("old.png", "red")],
            },
            format="multipart",
        )
        self.assertEqual(create_response.status_code, 201, create_response.data)

        product_id = create_response.data["id"]
        old_image = ProductImage.objects.get(product_id=product_id)
        old_name = old_image.image.name

        with self.captureOnCommitCallbacks(execute=True):
            response = self.client.patch(
                f"/api/v1/admin/stores/{self.store_a.id}/products/{product_id}/",
                {
                    "image_files": [
                        make_image("new-one.png", "green"),
                        make_image("new-two.png", "yellow"),
                    ],
                    "primary_image_index": "0",
                },
                format="multipart",
            )

        self.assertEqual(response.status_code, 200, response.data)
        images = list(
            ProductImage.objects.filter(product_id=product_id).order_by("sort_order")
        )
        self.assertEqual(len(images), 2)
        self.assertEqual([image.is_primary for image in images], [True, False])
        self.assertFalse(images[0].image.storage.exists(old_name))
        self.assertTrue(all(image.image.storage.exists(image.image.name) for image in images))

    def test_product_image_upload_rejects_invalid_primary_index(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.auth(self.owner_a)
        buffer = BytesIO()
        Image.new("RGB", (8, 8), color="red").save(buffer, format="PNG")
        upload = SimpleUploadedFile(
            "index-test.png", buffer.getvalue(), content_type="image/png"
        )

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Invalid Primary Index Product",
                "slug": "invalid-primary-index-product",
                "price": "100000.00",
                "stock": "1",
                "image_files": [upload],
                "primary_image_index": "1",
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            Product.objects.filter(slug="invalid-primary-index-product").exists()
        )
    def test_product_image_upload_rejects_fake_image(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.auth(self.owner_a)
        upload = SimpleUploadedFile(
            "fake.png", b"this is not an image", content_type="image/png"
        )

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Fake Image Product",
                "slug": "fake-image-product",
                "price": "100000.00",
                "stock": "1",
                "image_files": [upload],
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            Product.objects.filter(slug="fake-image-product").exists()
        )

    def test_product_image_upload_rejects_more_than_eight_images(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.auth(self.owner_a)

        uploads = []
        for index in range(9):
            buffer = BytesIO()
            Image.new("RGB", (8, 8), color="red").save(buffer, format="PNG")
            uploads.append(
                SimpleUploadedFile(
                    f"limit-{index}.png",
                    buffer.getvalue(),
                    content_type="image/png",
                )
            )

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Too Many Images Product",
                "slug": "too-many-images-product",
                "price": "100000.00",
                "stock": "1",
                "image_files": uploads,
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            Product.objects.filter(slug="too-many-images-product").exists()
        )

    def test_product_image_upload_rejects_files_over_five_mb(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile

        self.auth(self.owner_a)

        buffer = BytesIO()
        Image.new("RGB", (8, 8), color="red").save(buffer, format="PNG")
        image_data = buffer.getvalue()
        oversized_data = image_data + (
            b"\0" * (5 * 1024 * 1024 + 1 - len(image_data))
        )

        upload = SimpleUploadedFile(
            "oversized.png", oversized_data, content_type="image/png"
        )

        response = self.client.post(
            f"/api/v1/admin/stores/{self.store_a.id}/products/",
            {
                "category": str(self.category_a.id),
                "name": "Oversized Image Product",
                "slug": "oversized-image-product",
                "price": "100000.00",
                "stock": "1",
                "image_files": [upload],
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(
            Product.objects.filter(slug="oversized-image-product").exists()
        )

    def test_product_image_upload_accepts_jpeg_png_webp(self):
        from io import BytesIO
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        from .models import ProductImage

        self.auth(self.owner_a)

        formats = (
            ("JPEG", "image/jpeg", "jpeg"),
            ("PNG", "image/png", "png"),
            ("WEBP", "image/webp", "webp"),
        )

        for image_format, content_type, extension in formats:
            with self.subTest(format=image_format):
                buffer = BytesIO()
                Image.new("RGB", (8, 8), color="blue").save(
                    buffer, format=image_format
                )
                upload = SimpleUploadedFile(
                    f"valid.{extension}",
                    buffer.getvalue(),
                    content_type=content_type,
                )
                slug = f"valid-{extension}-image-product"

                response = self.client.post(
                    f"/api/v1/admin/stores/{self.store_a.id}/products/",
                    {
                        "category": str(self.category_a.id),
                        "name": f"Valid {image_format} Product",
                        "slug": slug,
                        "price": "100000.00",
                        "stock": "1",
                        "image_files": [upload],
                    },
                    format="multipart",
                )

                self.assertEqual(response.status_code, 201, response.data)
                self.assertEqual(
                    ProductImage.objects.filter(
                        product__slug=slug
                    ).count(),
                    1,
                )
