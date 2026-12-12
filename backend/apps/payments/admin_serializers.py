from rest_framework import serializers

from .models import Payment, PaymentAttempt


class AdminPaymentAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentAttempt
        fields = (
            "id",
            "gateway",
            "amount",
            "status",
            "provider_reference",
            "failure_reason",
            "completed_at",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields


class AdminPaymentSerializer(serializers.ModelSerializer):
    attempts = AdminPaymentAttemptSerializer(many=True, read_only=True)

    class Meta:
        model = Payment
        fields = (
            "id",
            "order",
            "user",
            "amount",
            "method",
            "status",
            "transaction_id",
            "created_at",
            "updated_at",
            "attempts",
        )
        read_only_fields = fields