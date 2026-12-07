from django.core.files.storage import default_storage
from django.db import transaction
from rest_framework import serializers

from .models import Category, Product, ProductImage
from apps.stores.models import Store


class AdminCategorySerializer(serializers.ModelSerializer):
    store = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Category
        fields = (
            "id",
            "store",
            "name",
            "slug",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "store",
            "created_at",
            "updated_at",
        )


class AdminProductSerializer(serializers.ModelSerializer):
    store = serializers.PrimaryKeyRelatedField(read_only=True)
    image_files = serializers.ListField(child=serializers.ImageField(), required=False, write_only=True)
    primary_image_index = serializers.IntegerField(required=False, min_value=0, write_only=True)
    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
    )

    class Meta:
        model = Product
        fields = (
            "id",
            "store",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "price",
            "stock",
            "image_url",
            "image_files",
            "is_active",
            "created_at",
            "updated_at",
            "primary_image_index",
        )
        read_only_fields = (
            "id",
            "store",
            "category_name",
            "created_at",
            "updated_at",
        )

    def validate_image_files(self, value):
        if len(value) > 8:
            raise serializers.ValidationError("A product can have at most 8 images.")
        for image in value:
            if image.size > 5 * 1024 * 1024:
                raise serializers.ValidationError("Each image must be 5 MB or smaller.")
            if getattr(image, "content_type", "") not in (
                "image/jpeg", "image/png", "image/webp"
            ):
                raise serializers.ValidationError("Only JPEG, PNG, and WebP images are allowed.")
        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)
        files = attrs.get("image_files", [])
        primary_index = attrs.get("primary_image_index", 0)
        if files and primary_index >= len(files):
            raise serializers.ValidationError({
                "primary_image_index": "Primary image index must match an uploaded image."
            })
        return attrs

    def create(self, validated_data):
        image_files = validated_data.pop("image_files", [])
        primary_index = validated_data.pop("primary_image_index", 0)
        with transaction.atomic():
            product = super().create(validated_data)
            for index, image in enumerate(image_files):
                ProductImage.objects.create(
                    product=product,
                    image=image,
                    sort_order=index,
                    is_primary=(index == primary_index),
                )
        return product

    def update(self, instance, validated_data):
        image_files = validated_data.pop("image_files", [])
        primary_index = validated_data.pop("primary_image_index", 0)
        with transaction.atomic():
            product = super().update(instance, validated_data)
            if image_files:
                old_names = list(product.images.values_list("image", flat=True))
                product.images.all().delete()
                for index, image in enumerate(image_files):
                    ProductImage.objects.create(
                        product=product,
                        image=image,
                        sort_order=index,
                        is_primary=(index == primary_index),
                    )
                transaction.on_commit(
                    lambda names=old_names: [
                        default_storage.delete(name) for name in names if name
                    ]
                )
        return product
    def validate_category(self, category):
        store = self.context["store"]

        if category.store_id != store.id:
            raise serializers.ValidationError(
                "Category does not belong to this store."
            )

        return category
