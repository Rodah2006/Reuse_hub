ReUse Hub 

Reuse More. Waste Less.

About the Project

ReUse Hub is a web-based platform designed to connect people who have unwanted reusable or recyclable items with individuals, collectors and recycling centres that can give those items a new purpose.

The platform provides a convenient way to list, discover, buy, sell, donate, repair and recycle items instead of allowing useful materials to go to waste.

It aims to encourage responsible consumption, reduce unnecessary waste and make it easier for communities to access reusable resources.

Problem Statement

Many reusable items are thrown away because people do not know where to take them or who might need them. At the same time, collectors and recycling centres may struggle to connect with people who have these materials.

ReUse Hub addresses this gap by providing one platform where people can list unwanted items and connect with interested individuals and organisations.

Key Features

- User Authentication: Users can register and log in to their accounts.
- Item Listings: Users can upload items with photos, descriptions, categories and conditions.
- Explore Items: Browse, search and filter available listings.
- Flexible Item Destinations: Choose to give away, sell, repair or recycle items.
- Collectors Directory: Find collectors and recycling centres based on location and materials handled.
- Messaging: Communicate with interested users and collectors.
- Personal Dashboard: Manage listings and monitor activities.
- M-Pesa Integration: Supports mobile money payments for applicable transactions.
- Delivery Tracking: Allows users to monitor the progress of deliveries.

Target Users

- Households and individuals.
- Collectors.
- Recycling centres.
- Platform administrators.

Technologies Used

Frontend

- React
- JavaScript
- HTML
- CSS

Backend

- Python
- Django
- Django REST Framework

Database

- SQLite

Payment Integration

- M-Pesa

Project Structure

ReUseHub/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── pages/
│       ├── App.jsx
│       ├── App.css
│       ├── index.css
│       └── main.jsx
│
├── backend/
│   └── reuse_hub/
│       ├── connect/
│       ├── reuse_hub/
│       └── manage.py
│
└── README.md

Getting Started

1. Clone the repository

git clone https://github.com/Rodah2006/Reuse_hub

2. Set up the backend

Navigate to the Django project directory:

cd backend/reuse_hub

Install the required dependencies:

pip install django djangorestframework django-cors-headers Pillow

Apply database migrations:

python manage.py migrate

Start the Django development server:

python manage.py runserver

3. Set up the frontend

Open another terminal and navigate to the frontend:

cd frontend

Install dependencies:

npm install

Start the React development server:

npm run dev

Project Objectives

- Encourage reuse and recycling of unwanted items.
- Connect individuals with collectors and recycling centres.
- Make reusable resources easier to discover and access.
- Provide convenient communication and transaction features.
- Promote responsible consumption and sustainable communities.

Sustainable Development Goals

ReUse Hub contributes to:

- Responsible Consumption and Production.
- Sustainable Cities and Communities.
- Climate Action.

Project Scope

ReUse Hub focuses on connecting users and facilitating communication, item exchanges and applicable transactions. Delivery arrangements and tracking support the exchange process.

