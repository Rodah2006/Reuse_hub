
from django.contrib.auth.models import User
from rest_framework import serializers
from django.db import transaction

from .models import (
    Profile,
    Item,
    Conversation,
    Message,
    Delivery,
    DeliveryUpdate,
    Payment,
)


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Profile
        fields = [
            "account_type",
            "area",
            "contact",
            "materials_collected",
            "offers_collection",
        ]


class UserSerializer(serializers.ModelSerializer):
    account_type = serializers.SerializerMethodField()
    area = serializers.SerializerMethodField()
    contact = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "account_type",
            "area",
            "contact",
        ]

    def get_account_type(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.account_type if profile else None

    def get_area(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.area if profile else ""

    def get_contact(self, obj):
        profile = getattr(obj, "profile", None)
        return profile.contact if profile else ""


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8
    )

    account_type = serializers.ChoiceField(
        choices=Profile.ACCOUNT_TYPES,
        write_only=True
    )

    area = serializers.CharField(
        required=False,
        allow_blank=True
    )

    contact = serializers.CharField(
        required=False,
        allow_blank=True
    )

    materials_collected = serializers.ListField(
        child=serializers.CharField(),
        required=False,
        allow_empty=True,
        write_only=True
    )

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "password",
            "account_type",
            "area",
            "contact",
            "materials_collected",
        ]

    @transaction.atomic
    def create(self, validated_data):
        account_type = validated_data.pop("account_type")
        area = validated_data.pop("area", "")
        contact = validated_data.pop("contact", "")
        materials_collected = validated_data.pop(
            "materials_collected",
            []
        )
        password = validated_data.pop("password")

        user = User.objects.create_user(
            password=password,
            **validated_data
        )

        Profile.objects.create(
            user=user,
            account_type=account_type,
            area=area,
            contact=contact,
            materials_collected=", ".join(materials_collected),
        )

        return user


class ItemSerializer(serializers.ModelSerializer):
    owner_id = serializers.IntegerField(
        source="owner.id",
        read_only=True
    )

    owner_name = serializers.CharField(
        source="owner.username",
        read_only=True
    )

    reserved_by_id = serializers.IntegerField(
        source="reserved_by.id",
        read_only=True,
        allow_null=True
    )

    reserved_by_name = serializers.CharField(
        source="reserved_by.username",
        read_only=True,
        allow_null=True
    )

    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = Item
        fields = [
            "id",
            "owner_id",
            "owner_name",
            "reserved_by_id",
            "reserved_by_name",
            "name",
            "category",
            "condition",
            "destination",
            "price",
            "status",
            "area",
            "description",
            "photo",
            "photo_url",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "owner_id",
            "owner_name",
            "reserved_by_id",
            "reserved_by_name",
            "created_at",
            "updated_at",
        ]

    def get_photo_url(self, obj):
        if not obj.photo:
            return None

        request = self.context.get("request")

        if request:
            return request.build_absolute_uri(obj.photo.url)

        return obj.photo.url

    def validate(self, data):
        destination = data.get(
            "destination",
            getattr(self.instance, "destination", "give_away")
        )

        price = data.get(
            "price",
            getattr(self.instance, "price", None)
        )

        price_was_submitted = "price" in data
        destination_was_submitted = "destination" in data

        if destination == "sell":
            must_validate_price = (
                self.instance is None
                or price_was_submitted
                or destination_was_submitted
            )

            if must_validate_price and (
                price is None or price <= 0
            ):
                raise serializers.ValidationError({
                    "price": "A selling price greater than zero is required."
                })

        elif price_was_submitted or destination_was_submitted:
            data["price"] = None

        return data


class MessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(
        source="sender.username",
        read_only=True
    )

    class Meta:
        model = Message
        fields = [
            "id",
            "conversation",
            "sender",
            "sender_name",
            "content",
            "is_read",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "sender",
            "sender_name",
            "is_read",
            "created_at",
            "updated_at",
        ]


class ConversationSerializer(serializers.ModelSerializer):
    participants = UserSerializer(many=True, read_only=True)

    messages = MessageSerializer(many=True, read_only=True)

    item_name = serializers.CharField(
        source="item.name",
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Conversation
        fields = [
            "id",
            "participants",
            "item",
            "item_name",
            "messages",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]


class DeliveryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryUpdate
        fields = [
            "id",
            "delivery",
            "status",
            "location",
            "note",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
        ]


class DeliverySerializer(serializers.ModelSerializer):
    address = serializers.CharField(
        source="delivery_address"
    )

    item_name = serializers.CharField(
        source="item.name",
        read_only=True
    )

    buyer_name = serializers.CharField(
        source="buyer.username",
        read_only=True
    )

    seller_name = serializers.CharField(
        source="seller.username",
        read_only=True
    )

    updates = DeliveryUpdateSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = Delivery
        fields = [
            "id",
            "item",
            "item_name",
            "buyer",
            "buyer_name",
            "seller",
            "seller_name",
            "address",
            "tracking_reference",
            "status",
            "current_location",
            "status_note",
            "updates",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "buyer",
            "seller",
            "tracking_reference",
            "created_at",
            "updated_at",
        ]


class PaymentSerializer(serializers.ModelSerializer):
    item_name = serializers.CharField(
        source="item.name",
        read_only=True
    )

    buyer_name = serializers.CharField(
        source="buyer.username",
        read_only=True
    )

    class Meta:
        model = Payment
        fields = [
            "id",
            "item",
            "item_name",
            "buyer",
            "buyer_name",
            "amount",
            "phone_number",
            "status",
            "checkout_request_id",
            "merchant_request_id",
            "mpesa_receipt_number",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "buyer",
            "status",
            "checkout_request_id",
            "merchant_request_id",
            "mpesa_receipt_number",
            "created_at",
            "updated_at",
        ]
