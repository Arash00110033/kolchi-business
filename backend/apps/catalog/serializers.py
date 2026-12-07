from rest_framework import serializers

from .models import Category, Product, ProductAttribute


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "slug",
            "description",
            "is_active",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "created_at",
            "updated_at",
        )


class ProductAttributeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductAttribute
        fields = (
            "id",
            "key",
            "value",
            "value_type",
        )
        read_only_fields = ("id",)


class ProductSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()

    category_name = serializers.CharField(
        source="category.name",
        read_only=True,
    )

    attributes = ProductAttributeSerializer(
        many=True,
        read_only=True,
    )

    def _absolute_image_url(self, image, request):
        url = image.image.url
        return request.build_absolute_uri(url) if request else url

    def get_images(self, obj):
        request = self.context.get("request")
        uploaded = list(obj.images.all())
        if uploaded:
            return [
                {
                    "src": self._absolute_image_url(item, request),
                    "thumbnail_url": self._absolute_image_url(item, request),
                    "medium_url": self._absolute_image_url(item, request),
                    "large_url": self._absolute_image_url(item, request),
                }
                for item in uploaded
            ]
        if obj.image_url:
            url = obj.image_url
            return [{
                "src": url,
                "thumbnail_url": url,
                "medium_url": url,
                "large_url": url,
            }]
        return []

    def get_image_url(self, obj):
        first = next(iter(obj.images.all()), None)
        if first:
            return self._absolute_image_url(first, self.context.get("request"))
        return obj.image_url
    class Meta:
        model = Product
        fields = (
            "id",
            "category",
            "category_name",
            "name",
            "slug",
            "description",
            "price",
            "stock",
            "image_url",
            "images",
            "is_active",
            "attributes",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "category_name",
            "attributes",
            "created_at",
            "updated_at",
        )
