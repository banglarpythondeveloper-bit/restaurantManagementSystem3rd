<<<<<<< HEAD
# restaurantManagementSystem3rd
=======
# Restaurant Management System

A full-stack restaurant management application built with Django REST Framework and React.

## Features

- JWT authentication and role-based access
- Admin, customer, and staff roles
- Category and food-item management
- Search and category filtering
- Image uploads and availability controls
- Shopping cart and server-calculated orders
- Kitchen status workflow
- Payments and printable bills
- Admin dashboard and sales reports
- Green, white, blue, and warm-accent design system

## Technology

- Backend: Python, Django, Django REST Framework, JWT
- Frontend: React, Vite, React Router, Lucide icons
- Database: SQLite for development
- Image handling: Pillow

## Run locally

### Backend

```powershell
cd backend
& d:\RestaurantManagementSystem\venv\Scripts\python.exe manage.py migrate
& d:\RestaurantManagementSystem\venv\Scripts\python.exe manage.py runserver 0.0.0.0:8000
```

### Frontend

```powershell
cd project
npm install
npm run dev -- --host 0.0.0.0
```

Open:

- Frontend: `http://localhost:5173`
- Django API: `http://127.0.0.1:8000/api/`
- Django Admin: `http://127.0.0.1:8000/admin/`

## Main API routes

- `POST /api/auth/register/`
- `POST /api/auth/login/`
- `GET /api/foods/`
- `POST /api/foods/`
- `GET /api/cart/`
- `POST /api/cart/add/`
- `POST /api/orders/`
- `GET /api/orders/`
- `PATCH /api/orders/:id/status/`
- `GET /api/dashboard/`
- `GET /api/reports/sales/`
- `GET /api/reports/orders/`

## Validation

```powershell
cd backend
& d:\RestaurantManagementSystem\venv\Scripts\python.exe manage.py test restaurant -v 2

cd ..\project
npm run build
```

## Project structure

- `backend/` - Django project and REST APIs
- `project/` - React/Vite frontend
- `backend/restaurant/migrations/` - database migrations
- `project/public/images/` - generated and static image assets
>>>>>>> f91dab1 (initial commit)
