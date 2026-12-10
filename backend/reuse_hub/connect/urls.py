
from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path("csrf/", views.csrf_view, name="csrf"),
    path("register/", views.RegisterView.as_view(), name="register"),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path("user/", views.current_user, name="current-user"),
    path("profile/", views.ProfileView.as_view(), name="profile"),

    # Home page statistics
    path(
        "home-statistics/",
        views.HomeStatisticsView.as_view(),
        name="home-statistics"
    ),

    # Items
    path("items/", views.ItemListCreateView.as_view(), name="items"),
    path("items/mine/", views.MyItemsView.as_view(), name="my-items"),
    path("items/reserved/", views.ReservedItemsView.as_view(), name="reserved-items"),
    path("items/<int:pk>/reserve/", views.ReserveItemView.as_view(), name="reserve-item"),
    path("items/<int:pk>/", views.ItemDetailView.as_view(), name="item-detail"),

    # Collectors
    path("collectors/", views.CollectorListView.as_view(), name="collectors"),

    # Conversations and messages
    path("conversations/", views.ConversationListCreateView.as_view(), name="conversations"),
    path("conversations/<int:pk>/messages/", views.ConversationMessagesView.as_view(), name="conversation-messages"),
    path("messages/<int:pk>/", views.MessageDetailView.as_view(), name="message-detail"),

    # Deliveries
    path("deliveries/", views.DeliveryListCreateView.as_view(), name="deliveries"),
    path("deliveries/<int:pk>/", views.DeliveryDetailView.as_view(), name="delivery-detail"),

    # Payments
    path("payments/", views.PaymentListCreateView.as_view(), name="payments"),
    path("payments/callback/", views.mpesa_callback, name="mpesa-callback"),
]
