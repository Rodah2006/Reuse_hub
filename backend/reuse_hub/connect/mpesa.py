
import base64
from datetime import datetime

import requests
from django.conf import settings


def get_access_token():
    if not settings.MPESA_CONSUMER_KEY or not settings.MPESA_CONSUMER_SECRET:
        raise ValueError("M-Pesa Consumer Key or Consumer Secret is missing.")

    base_url = (
        "https://sandbox.safaricom.co.ke"
        if settings.MPESA_ENVIRONMENT == "sandbox"
        else "https://api.safaricom.co.ke"
    )

    url = f"{base_url}/oauth/v1/generate?grant_type=client_credentials"

    response = requests.get(
        url,
        auth=(
            settings.MPESA_CONSUMER_KEY,
            settings.MPESA_CONSUMER_SECRET,
        ),
        timeout=30,
    )

    response.raise_for_status()

    data = response.json()
    access_token = data.get("access_token")

    if not access_token:
        raise ValueError("Safaricom did not return an access token.")

    return access_token


def initiate_stk_push(phone_number, amount, account_reference, description):
    required_settings = [
        settings.MPESA_SHORTCODE,
        settings.MPESA_PASSKEY,
        settings.MPESA_CALLBACK,
    ]

    if not all(required_settings):
        raise ValueError("M-Pesa shortcode, passkey or callback URL is missing.")

    phone_number = str(phone_number).strip().replace("+", "")

    if phone_number.startswith("0"):
        phone_number = "254" + phone_number[1:]
    elif phone_number.startswith(("7", "1")):
        phone_number = "254" + phone_number

    if not phone_number.startswith("254") or len(phone_number) != 12:
        raise ValueError("Enter a valid Kenyan phone number.")

    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")

    shortcode = str(settings.MPESA_SHORTCODE)

    password_string = (
        shortcode + settings.MPESA_PASSKEY + timestamp
    )

    password = base64.b64encode(
        password_string.encode("utf-8")
    ).decode("utf-8")

    access_token = get_access_token()

    base_url = (
        "https://sandbox.safaricom.co.ke"
        if settings.MPESA_ENVIRONMENT == "sandbox"
        else "https://api.safaricom.co.ke"
    )

    url = f"{base_url}/mpesa/stkpush/v1/processrequest"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json",
    }

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": phone_number,
        "PartyB": shortcode,
        "PhoneNumber": phone_number,
        "CallBackURL": settings.MPESA_CALLBACK,
        "AccountReference": str(account_reference)[:12],
        "TransactionDesc": str(description)[:13],
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30,
    )

    response.raise_for_status()

    return response.json()
