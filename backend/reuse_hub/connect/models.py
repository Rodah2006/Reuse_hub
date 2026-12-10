
from django.db import models
from django.contrib.auth.models import User
import uuid


class Profile(models.Model):
    ACCOUNT_TYPES = [
        ("household", "Household"),
        ("collector", "Collector"),
        ("recycling_centre", "Recycling Centre"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile"
    )
    account_type = models.CharField(
        max_length=30,
        choices=ACCOUNT_TYPES,
        default="household"
    )
    area = models.CharField(max_length=150, blank=True)
    contact = models.CharField(max_length=30, blank=True)
    materials_collected = models.TextField(blank=True)
    offers_collection = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.user.username} - {self.account_type}"


class Item(models.Model):
    CONDITION_CHOICES = [
        ("good", "Good"),
        ("fair", "Fair"),
        ("broken", "Broken"),
    ]

    DESTINATION_CHOICES = [
        ("give_away", "Give Away"),
        ("sell", "Sell"),
        ("recycle", "Recycle"),
        ("repair", "Repair"),
        ("exchange", "Exchange"),
    ]

    STATUS_CHOICES = [
        ("available", "Available"),
        ("reserved", "Reserved"),
        ("completed", "Completed"),
    ]

    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="items"
    )
    reserved_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reserved_items"
    )
    name = models.CharField(max_length=200)
    category = models.CharField(max_length=100)
    condition = models.CharField(
        max_length=20,
        choices=CONDITION_CHOICES,
        default="good"
    )
    destination = models.CharField(
        max_length=20,
        choices=DESTINATION_CHOICES,
        default="give_away"
    )
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="available"
    )
    area = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    photo = models.ImageField(
        upload_to="items/",
        null=True,
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Conversation(models.Model):
    participants = models.ManyToManyField(
        User,
        related_name="conversations"
    )
    item = models.ForeignKey(
        Item,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="conversations"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Conversation {self.id}"


class Message(models.Model):
    conversation = models.ForeignKey(
        Conversation,
        on_delete=models.CASCADE,
        related_name="messages"
    )
    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="sent_messages"
    )
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Message from {self.sender.username}"


class Delivery(models.Model):
    DELIVERY_STATUS_CHOICES = [
        ("ordered", "Ordered"),
        ("dispatched", "Dispatched"),
        ("in_transit", "In Transit"),
        ("delivered", "Delivered"),
    ]

    item = models.ForeignKey(
        Item,
        on_delete=models.CASCADE,
        related_name="deliveries"
    )
    buyer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="deliveries_as_buyer"
    )
    seller = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="deliveries_as_seller"
    )
    delivery_address = models.TextField()
    tracking_reference = models.CharField(
        max_length=100,
        unique=True,
        default=uuid.uuid4
    )
    status = models.CharField(
        max_length=20,
        choices=DELIVERY_STATUS_CHOICES,
        default="ordered"
    )
    current_location = models.CharField(
        max_length=255,
        blank=True
    )
    status_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.tracking_reference


class DeliveryUpdate(models.Model):
    delivery = models.ForeignKey(
        Delivery,
        on_delete=models.CASCADE,
        related_name="updates"
    )
    status = models.CharField(
        max_length=20,
        choices=Delivery.DELIVERY_STATUS_CHOICES
    )
    location = models.CharField(max_length=200, blank=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.delivery.tracking_reference} - {self.status}"


class Payment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    item = models.ForeignKey(
        Item,
        on_delete=models.CASCADE,
        related_name="payments"
    )
    buyer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="payments"
    )
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )
    phone_number = models.CharField(max_length=20)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )
    checkout_request_id = models.CharField(
        max_length=200,
        blank=True,
        null=True
    )
    merchant_request_id = models.CharField(
        max_length=200,
        blank=True,
        null=True
    )
    mpesa_receipt_number = models.CharField(
        max_length=100,
        blank=True,
        null=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Payment for {self.item.name} - {self.status}"
