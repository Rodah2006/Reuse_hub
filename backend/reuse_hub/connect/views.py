
import base64
import os
import json

import requests

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Q
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import ensure_csrf_cookie, csrf_exempt

from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Profile,
    Item,
    Conversation,
    Message,
    Delivery,
    DeliveryUpdate,
    Payment,
)

from .serializers import (
    ProfileSerializer,
    UserSerializer,
    RegisterSerializer,
    ItemSerializer,
    ConversationSerializer,
    MessageSerializer,
    DeliverySerializer,
    DeliveryUpdateSerializer,
    PaymentSerializer,
)


# ---------------------------------------------------------
# CSRF
# ---------------------------------------------------------

@ensure_csrf_cookie
def csrf_view(request):
    return JsonResponse({"detail": "CSRF cookie set."})


# ---------------------------------------------------------
# REGISTRATION
# ---------------------------------------------------------

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


# ---------------------------------------------------------
# LOGIN
# ---------------------------------------------------------

def login_view(request):
    if request.method != "POST":
        return JsonResponse(
            {"detail": "Only POST requests are allowed."},
            status=405
        )

    try:
        data = json.loads(request.body or "{}")
    except json.JSONDecodeError:
        return JsonResponse(
            {"detail": "Invalid JSON data."},
            status=400
        )

    identifier = data.get("email") or data.get("username")
    password = data.get("password")

    if not identifier or not password:
        return JsonResponse(
            {"detail": "Email/username and password are required."},
            status=400
        )

    user_record = User.objects.filter(
        Q(email__iexact=identifier) |
        Q(username__iexact=identifier)
    ).first()

    if not user_record:
        return JsonResponse(
            {"detail": "Invalid login credentials."},
            status=400
        )

    user = authenticate(
        request,
        username=user_record.username,
        password=password
    )

    if user is None:
        return JsonResponse(
            {"detail": "Invalid login credentials."},
            status=400
        )

    login(request, user)

    return JsonResponse({
        "detail": "Login successful.",
        "user": UserSerializer(user).data
    })


# ---------------------------------------------------------
# LOGOUT
# ---------------------------------------------------------

def logout_view(request):
    if request.method != "POST":
        return JsonResponse(
            {"detail": "Only POST requests are allowed."},
            status=405
        )

    logout(request)

    return JsonResponse({
        "detail": "Logout successful."
    })


# ---------------------------------------------------------
# CURRENT USER
# ---------------------------------------------------------

def current_user(request):
    if not request.user.is_authenticated:
        return JsonResponse(
            {"detail": "Authentication credentials were not provided."},
            status=401
        )

    return JsonResponse({
        "user": UserSerializer(request.user).data
    })


# ---------------------------------------------------------
# PROFILE
# ---------------------------------------------------------

class ProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, created = Profile.objects.get_or_create(
            user=request.user
        )

        return Response(ProfileSerializer(profile).data)

    def patch(self, request):
        profile, created = Profile.objects.get_or_create(
            user=request.user
        )

        serializer = ProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)


# ---------------------------------------------------------
# ITEMS: CREATE AND EXPLORE
# ---------------------------------------------------------

class ItemListCreateView(APIView):
    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    def get(self, request):
        # Show both available and reserved items in Explore.
        items = Item.objects.filter(
            status__in=["available", "reserved"]
        ).select_related(
            "owner",
            "reserved_by"
        ).order_by("-created_at")

        search = request.query_params.get("search")
        category = request.query_params.get("category")
        destination = request.query_params.get("destination")
        area = request.query_params.get("area")

        if search:
            items = items.filter(
                Q(name__icontains=search) |
                Q(description__icontains=search) |
                Q(category__icontains=search) |
                Q(area__icontains=search)
            )

        if category:
            items = items.filter(category__iexact=category)

        if destination:
            items = items.filter(destination=destination)

        if area:
            items = items.filter(area__icontains=area)

        serializer = ItemSerializer(
            items,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)

    def post(self, request):
        serializer = ItemSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)
        serializer.save(owner=request.user)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


# ---------------------------------------------------------
# MY ITEMS
# ---------------------------------------------------------

class MyItemsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get(self, request):
        items = Item.objects.filter(
            owner=request.user
        ).select_related(
            "owner",
            "reserved_by"
        ).order_by("-created_at")

        serializer = ItemSerializer(
            items,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)


# ---------------------------------------------------------
# ITEMS RESERVED BY THE CURRENT USER
# ---------------------------------------------------------

class ReservedItemsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        items = Item.objects.filter(
            reserved_by=request.user,
            status="reserved"
        ).select_related(
            "owner",
            "reserved_by"
        ).order_by("-updated_at")

        serializer = ItemSerializer(
            items,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)


# ---------------------------------------------------------
# RESERVE AN ITEM
# ---------------------------------------------------------

class ReserveItemView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        try:
            item = Item.objects.select_for_update().get(pk=pk)
        except Item.DoesNotExist:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if item.owner_id == request.user.id:
            return Response(
                {"detail": "You cannot reserve your own item."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.status != "available":
            return Response(
                {"detail": "This item is no longer available."},
                status=status.HTTP_400_BAD_REQUEST
            )

        item.reserved_by = request.user
        item.status = "reserved"

        item.save(
            update_fields=[
                "reserved_by",
                "status",
                "updated_at"
            ]
        )

        return Response({
            "detail": "Item reserved successfully.",
            "item": ItemSerializer(
                item,
                context={"request": request}
            ).data
        })

    @transaction.atomic
    def delete(self, request, pk):
        try:
            item = Item.objects.select_for_update().get(pk=pk)
        except Item.DoesNotExist:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if item.reserved_by_id != request.user.id:
            return Response(
                {"detail": "You cannot cancel this reservation."},
                status=status.HTTP_403_FORBIDDEN
            )

        item.reserved_by = None
        item.status = "available"

        item.save(
            update_fields=[
                "reserved_by",
                "status",
                "updated_at"
            ]
        )

        return Response({
            "detail": "Reservation cancelled successfully."
        })


# ---------------------------------------------------------
# ITEM DETAILS, UPDATE AND DELETE
# ---------------------------------------------------------

class ItemDetailView(APIView):
    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly
    ]

    parser_classes = [
        MultiPartParser,
        FormParser,
        JSONParser
    ]

    def get_object(self, pk):
        try:
            return Item.objects.select_related(
                "owner",
                "reserved_by"
            ).get(pk=pk)
        except Item.DoesNotExist:
            return None

    def get(self, request, pk):
        item = self.get_object(pk)

        if item is None:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response(
            ItemSerializer(
                item,
                context={"request": request}
            ).data
        )

    def put(self, request, pk):
        return self.update_item(
            request,
            pk,
            partial=False
        )

    def patch(self, request, pk):
        return self.update_item(
            request,
            pk,
            partial=True
        )

    def update_item(self, request, pk, partial):
        item = self.get_object(pk)

        if item is None:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        # Only the owner can update an item.
        if item.owner_id != request.user.id:
            return Response(
                {"detail": "You can only edit your own items."},
                status=status.HTTP_403_FORBIDDEN
            )

        submitted_fields = set(request.data.keys())

        # Handle Mark as Done / Mark as Available separately.
        if "status" in submitted_fields:

            if submitted_fields != {"status"}:
                return Response(
                    {
                        "detail": (
                            "Update the item status separately "
                            "from other listing details."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Never modify an item that is reserved.
            if item.status == "reserved" or item.reserved_by_id is not None:
                return Response(
                    {
                        "detail": (
                            "This item is reserved. "
                            "Its reservation must remain protected."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            new_status = request.data.get("status")

            allowed_statuses = [
                "available",
                "completed"
            ]

            if new_status not in allowed_statuses:
                return Response(
                    {"detail": "Invalid item status."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            item.status = new_status

            item.save(
                update_fields=[
                    "status",
                    "updated_at"
                ]
            )

            return Response(
                ItemSerializer(
                    item,
                    context={"request": request}
                ).data
            )

        # Do not permit normal edits to reserved items.
        if item.status == "reserved" or item.reserved_by_id is not None:
            return Response(
                {"detail": "A reserved item cannot be edited."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = ItemSerializer(
            item,
            data=request.data,
            partial=partial,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, pk):
        item = self.get_object(pk)

        if item is None:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if item.owner_id != request.user.id:
            return Response(
                {"detail": "You can only delete your own items."},
                status=status.HTTP_403_FORBIDDEN
            )

        if item.status == "reserved" or item.reserved_by_id is not None:
            return Response(
                {
                    "detail": (
                        "Cancel the reservation before deleting this item."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        item.delete()

        return Response({
            "detail": "Item deleted successfully."
        })


# ---------------------------------------------------------
# COLLECTORS AND RECYCLING CENTRES
# ---------------------------------------------------------

class CollectorListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        profiles = Profile.objects.select_related(
            "user"
        ).filter(
            account_type__in=[
                "collector",
                "recycling_centre"
            ]
        )

        search = request.query_params.get("search")
        area = request.query_params.get("area")
        material = request.query_params.get("material")

        if search:
            profiles = profiles.filter(
                Q(user__username__icontains=search) |
                Q(area__icontains=search) |
                Q(materials_collected__icontains=search)
            )

        if area:
            profiles = profiles.filter(
                area__icontains=area
            )

        if material:
            profiles = profiles.filter(
                materials_collected__icontains=material
            )

        results = []

        for profile in profiles:
            results.append({
                "id": profile.id,
                "user_id": profile.user_id,
                "name": profile.user.username,
                "account_type": profile.account_type,
                "area": profile.area,
                "contact": profile.contact,
                "materials_collected": [
                    value.strip()
                    for value in profile.materials_collected.split(",")
                    if value.strip()
                ],
                "offers_collection": profile.offers_collection,
            })

        return Response(results)


# ---------------------------------------------------------
# PUBLIC HOME PAGE STATISTICS
# ---------------------------------------------------------

class HomeStatisticsView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            "items_listed": Item.objects.count(),

            "collectors_registered": Profile.objects.filter(
                account_type__in=[
                    "collector",
                    "recycling_centre"
                ]
            ).count(),

            "items_given_home": Item.objects.filter(
                status="completed"
            ).count(),
        })


# ---------------------------------------------------------
# CONVERSATIONS
# ---------------------------------------------------------

class ConversationListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        conversations = Conversation.objects.filter(
            participants=request.user
        ).distinct().prefetch_related(
            "participants",
            "messages"
        ).order_by("-updated_at")

        serializer = ConversationSerializer(
            conversations,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)

    def post(self, request):
        item_id = request.data.get("item")
        recipient_id = request.data.get("recipient_id")

        item = None
        recipient = None

        if item_id:
            try:
                item = Item.objects.get(pk=item_id)
            except Item.DoesNotExist:
                return Response(
                    {"detail": "Item not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

            recipient = item.owner

        elif recipient_id:
            try:
                recipient = User.objects.get(pk=recipient_id)
            except User.DoesNotExist:
                return Response(
                    {"detail": "Recipient not found."},
                    status=status.HTTP_404_NOT_FOUND
                )

        else:
            return Response(
                {"detail": "Provide an item or recipient_id."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if recipient.id == request.user.id:
            return Response(
                {
                    "detail": (
                        "You cannot start a conversation with yourself."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        conversation = Conversation.objects.filter(
            item=item,
            participants=request.user
        ).filter(
            participants=recipient
        ).first()

        if conversation is None:
            conversation = Conversation.objects.create(item=item)
            conversation.participants.add(
                request.user,
                recipient
            )

        serializer = ConversationSerializer(
            conversation,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


# ---------------------------------------------------------
# MESSAGES IN A CONVERSATION
# ---------------------------------------------------------

class ConversationMessagesView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_conversation(self, pk, user):
        try:
            return Conversation.objects.get(
                pk=pk,
                participants=user
            )
        except Conversation.DoesNotExist:
            return None

    def get(self, request, pk):
        conversation = self.get_conversation(
            pk,
            request.user
        )

        if conversation is None:
            return Response(
                {"detail": "Conversation not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        Message.objects.filter(
            conversation=conversation
        ).exclude(
            sender=request.user
        ).filter(
            is_read=False
        ).update(is_read=True)

        messages = conversation.messages.select_related(
            "sender"
        ).order_by("created_at")

        serializer = MessageSerializer(
            messages,
            many=True
        )

        return Response(serializer.data)

    def post(self, request, pk):
        conversation = self.get_conversation(
            pk,
            request.user
        )

        if conversation is None:
            return Response(
                {"detail": "Conversation not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = MessageSerializer(
            data={
                "conversation": conversation.id,
                "content": request.data.get("content", "")
            }
        )

        serializer.is_valid(raise_exception=True)
        serializer.save(sender=request.user)

        conversation.save(
            update_fields=["updated_at"]
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )


# ---------------------------------------------------------
# EDIT OR DELETE A MESSAGE
# ---------------------------------------------------------

class MessageDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self, pk):
        try:
            return Message.objects.select_related(
                "conversation",
                "sender"
            ).get(pk=pk)
        except Message.DoesNotExist:
            return None

    def patch(self, request, pk):
        message = self.get_object(pk)

        if message is None:
            return Response(
                {"detail": "Message not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if message.sender_id != request.user.id:
            return Response(
                {"detail": "You can only edit your own messages."},
                status=status.HTTP_403_FORBIDDEN
            )

        serializer = MessageSerializer(
            message,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data)

    def delete(self, request, pk):
        message = self.get_object(pk)

        if message is None:
            return Response(
                {"detail": "Message not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if message.sender_id != request.user.id:
            return Response(
                {"detail": "You can only delete your own messages."},
                status=status.HTTP_403_FORBIDDEN
            )

        message.delete()

        return Response({
            "detail": "Message deleted successfully."
        })


# ---------------------------------------------------------
# DELIVERIES
# ---------------------------------------------------------

class DeliveryListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        deliveries = Delivery.objects.filter(
            Q(buyer=request.user) |
            Q(seller=request.user)
        ).select_related(
            "item",
            "buyer",
            "seller"
        ).prefetch_related(
            "updates"
        ).order_by("-created_at")

        serializer = DeliverySerializer(
            deliveries,
            many=True,
            context={"request": request}
        )

        return Response(serializer.data)

    def post(self, request):
        item_id = request.data.get("item")
        address = (
            request.data.get("address")
            or request.data.get("delivery_address")
        )

        if not item_id or not address:
            return Response(
                {"detail": "Item and delivery address are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            item = Item.objects.get(pk=item_id)
        except Item.DoesNotExist:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if item.owner_id == request.user.id:
            return Response(
                {
                    "detail": (
                        "You cannot arrange delivery for your own item."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.reserved_by_id != request.user.id:
            return Response(
                {
                    "detail": (
                        "You must reserve this item before arranging delivery."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.destination == "sell":
            paid = Payment.objects.filter(
                item=item,
                buyer=request.user,
                status="paid"
            ).exists()

            if not paid:
                return Response(
                    {
                        "detail": (
                            "Payment must be confirmed before delivery."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

        delivery, created = Delivery.objects.get_or_create(
            item=item,
            buyer=request.user,
            defaults={
                "seller": item.owner,
                "delivery_address": address
            }
        )

        serializer = DeliverySerializer(
            delivery,
            context={"request": request}
        )

        return Response(
            serializer.data,
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            )
        )


# ---------------------------------------------------------
# DELIVERY DETAILS AND STATUS UPDATES
# ---------------------------------------------------------

class DeliveryDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self, pk):
        try:
            return Delivery.objects.select_related(
                "item",
                "buyer",
                "seller"
            ).prefetch_related(
                "updates"
            ).get(pk=pk)
        except Delivery.DoesNotExist:
            return None

    def get(self, request, pk):
        delivery = self.get_object(pk)

        if delivery is None:
            return Response(
                {"detail": "Delivery not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.id not in [
            delivery.buyer_id,
            delivery.seller_id
        ]:
            return Response(
                {"detail": "You cannot view this delivery."},
                status=status.HTTP_403_FORBIDDEN
            )

        return Response(
            DeliverySerializer(
                delivery,
                context={"request": request}
            ).data
        )

    def patch(self, request, pk):
        delivery = self.get_object(pk)

        if delivery is None:
            return Response(
                {"detail": "Delivery not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if request.user.id != delivery.seller_id:
            return Response(
                {
                    "detail": (
                        "Only the seller can update delivery progress."
                    )
                },
                status=status.HTTP_403_FORBIDDEN
            )

        new_status = request.data.get("status")

        # Accept both naming conventions used by the frontend.
        location = (
            request.data.get("location")
            or request.data.get("current_location")
            or ""
        )

        note = (
            request.data.get("note")
            or request.data.get("status_note")
            or ""
        )

        valid_statuses = [
            choice[0]
            for choice in Delivery.DELIVERY_STATUS_CHOICES
        ]

        if new_status and new_status not in valid_statuses:
            return Response(
                {"detail": "Invalid delivery status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if new_status:
            delivery.status = new_status

        if location:
            delivery.current_location = location

        if note:
            delivery.status_note = note

        delivery.save()

        if new_status or location or note:
            DeliveryUpdate.objects.create(
                delivery=delivery,
                status=delivery.status,
                location=location,
                note=note
            )

        return Response(
            DeliverySerializer(
                delivery,
                context={"request": request}
            ).data
        )


# ---------------------------------------------------------
# M-PESA CONFIGURATION
# ---------------------------------------------------------

def mpesa_access_token():
    consumer_key = getattr(
        settings,
        "MPESA_CONSUMER_KEY",
        os.getenv("MPESA_CONSUMER_KEY", "")
    )

    consumer_secret = getattr(
        settings,
        "MPESA_CONSUMER_SECRET",
        os.getenv("MPESA_CONSUMER_SECRET", "")
    )

    environment = getattr(
        settings,
        "MPESA_ENVIRONMENT",
        os.getenv("MPESA_ENVIRONMENT", "sandbox")
    )

    if not consumer_key or not consumer_secret:
        raise ValueError(
            "M-Pesa consumer credentials are not configured."
        )

    if environment == "production":
        url = (
            "https://api.safaricom.co.ke/oauth/v1/generate"
            "?grant_type=client_credentials"
        )
    else:
        url = (
            "https://sandbox.safaricom.co.ke/oauth/v1/generate"
            "?grant_type=client_credentials"
        )

    response = requests.get(
        url,
        auth=(consumer_key, consumer_secret),
        timeout=30
    )

    response.raise_for_status()

    return response.json()["access_token"]


# ---------------------------------------------------------
# CREATE PAYMENT AND INITIATE M-PESA STK PUSH
# ---------------------------------------------------------

class PaymentListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        payments = Payment.objects.filter(
            buyer=request.user
        ).select_related(
            "item"
        ).order_by("-created_at")

        return Response(
            PaymentSerializer(
                payments,
                many=True
            ).data
        )

    def post(self, request):
        item_id = request.data.get("item")
        phone_number = request.data.get("phone_number")

        if not item_id or not phone_number:
            return Response(
                {"detail": "Item and phone number are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            item = Item.objects.get(pk=item_id)
        except Item.DoesNotExist:
            return Response(
                {"detail": "Item not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if item.destination != "sell":
            return Response(
                {
                    "detail": (
                        "Payment is only required for items listed for sale."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if item.reserved_by_id != request.user.id:
            return Response(
                {
                    "detail": (
                        "Reserve this item before making payment."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        if not item.price or item.price <= 0:
            return Response(
                {"detail": "This item does not have a valid price."},
                status=status.HTTP_400_BAD_REQUEST
            )

        shortcode = getattr(
            settings,
            "MPESA_SHORTCODE",
            os.getenv("MPESA_SHORTCODE", "")
        )

        passkey = getattr(
            settings,
            "MPESA_PASSKEY",
            os.getenv("MPESA_PASSKEY", "")
        )

        callback_url = getattr(
            settings,
            "MPESA_CALLBACK",
            os.getenv("MPESA_CALLBACK", "")
        )

        environment = getattr(
            settings,
            "MPESA_ENVIRONMENT",
            os.getenv("MPESA_ENVIRONMENT", "sandbox")
        )

        if not shortcode or not passkey or not callback_url:
            return Response(
                {"detail": "M-Pesa payment settings are incomplete."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        phone = str(phone_number).strip().replace("+", "")

        if phone.startswith("0"):
            phone = "254" + phone[1:]

        if phone.startswith("7") or phone.startswith("1"):
            phone = "254" + phone

        if not phone.isdigit() or not phone.startswith("254"):
            return Response(
                {"detail": "Enter a valid Kenyan phone number."},
                status=status.HTTP_400_BAD_REQUEST
            )

        amount = int(item.price)

        if amount < 1:
            return Response(
                {
                    "detail": (
                        "The payment amount must be at least KSh 1."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        timestamp = timezone.localtime().strftime(
            "%Y%m%d%H%M%S"
        )

        password = base64.b64encode(
            (
                str(shortcode)
                + str(passkey)
                + timestamp
            ).encode("utf-8")
        ).decode("utf-8")

        if environment == "production":
            stk_url = (
                "https://api.safaricom.co.ke/"
                "mpesa/stkpush/v1/processrequest"
            )
        else:
            stk_url = (
                "https://sandbox.safaricom.co.ke/"
                "mpesa/stkpush/v1/processrequest"
            )

        try:
            token = mpesa_access_token()

            payload = {
                "BusinessShortCode": shortcode,
                "Password": password,
                "Timestamp": timestamp,
                "TransactionType": "CustomerPayBillOnline",
                "Amount": amount,
                "PartyA": phone,
                "PartyB": shortcode,
                "PhoneNumber": phone,
                "CallBackURL": callback_url,
                "AccountReference": f"ReuseHub-{item.id}",
                "TransactionDesc": f"Payment for {item.name}"
            }

            response = requests.post(
                stk_url,
                json=payload,
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                timeout=30
            )

            result = response.json()

            if response.status_code not in [200, 201]:
                return Response(
                    {
                        "detail": (
                            "M-Pesa could not start the payment."
                        ),
                        "mpesa_response": result
                    },
                    status=status.HTTP_502_BAD_GATEWAY
                )

            payment = Payment.objects.create(
                item=item,
                buyer=request.user,
                amount=item.price,
                phone_number=phone,
                status="pending",
                checkout_request_id=result.get(
                    "CheckoutRequestID",
                    ""
                ),
                merchant_request_id=result.get(
                    "MerchantRequestID",
                    ""
                )
            )

            return Response(
                {
                    "detail": (
                        "Payment request sent. Check your phone."
                    ),
                    "payment": PaymentSerializer(payment).data,
                    "mpesa_response": result
                },
                status=status.HTTP_201_CREATED
            )

        except (
            requests.RequestException,
            ValueError,
            KeyError
        ) as error:
            return Response(
                {
                    "detail": (
                        "Unable to initiate M-Pesa payment."
                    ),
                    "error": str(error)
                },
                status=status.HTTP_502_BAD_GATEWAY
            )


# ---------------------------------------------------------
# M-PESA CALLBACK
# ---------------------------------------------------------

@csrf_exempt
def mpesa_callback(request):
    if request.method != "POST":
        return JsonResponse(
            {"detail": "Only POST requests are allowed."},
            status=405
        )

    try:
        data = json.loads(request.body or "{}")
        callback = data["Body"]["stkCallback"]

        checkout_id = callback.get("CheckoutRequestID")
        result_code = callback.get("ResultCode")

        payment = Payment.objects.filter(
            checkout_request_id=checkout_id
        ).first()

        if payment is None:
            return JsonResponse({
                "ResultCode": 0,
                "ResultDesc": "Accepted"
            })

        if result_code == 0:
            metadata = callback.get(
                "CallbackMetadata",
                {}
            ).get("Item", [])

            metadata_values = {
                item.get("Name"): item.get("Value")
                for item in metadata
            }

            payment.status = "paid"
            payment.mpesa_receipt_number = metadata_values.get(
                "MpesaReceiptNumber"
            )

            payment.save()

        else:
            payment.status = "failed"

            payment.save(
                update_fields=[
                    "status",
                    "updated_at"
                ]
            )

        return JsonResponse({
            "ResultCode": 0,
            "ResultDesc": "Accepted"
        })

    except (ValueError, KeyError, TypeError):
        return JsonResponse({
            "ResultCode": 0,
            "ResultDesc": "Callback received"
        })
