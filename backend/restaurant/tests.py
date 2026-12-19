from decimal import Decimal

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Category, FoodItem, Order


User = get_user_model()


class Phase4CartAndOrderTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            email='phase4_customer@test.local',
            password='Test123!@#',
            name='Phase4 Customer',
            role='customer',
        )
        self.other_customer = User.objects.create_user(
            email='phase4_other@test.local',
            password='Test123!@#',
            name='Phase4 Other',
            role='customer',
        )
        self.admin = User.objects.create_user(
            email='phase4_admin@test.local',
            password='Test123!@#',
            name='Phase4 Admin',
            role='admin',
        )
        self.staff = User.objects.create_user(
            email='phase4_staff@test.local',
            password='Test123!@#',
            name='Phase4 Staff',
            role='staff',
        )
        category = Category.objects.create(name='Phase4 Category')
        self.food = FoodItem.objects.create(
            name='Phase4 Dish',
            description='Test dish',
            category=category,
            price=Decimal('10.50'),
            is_available=True,
        )
        self.unavailable = FoodItem.objects.create(
            name='Phase4 Unavailable Dish',
            description='Unavailable test dish',
            category=category,
            price=Decimal('4.00'),
            is_available=False,
        )

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def test_cart_rules_total_checkout_and_price_snapshot(self):
        self.authenticate(self.customer)

        response = self.client.post('/api/cart/add/', {'food_item': self.food.id, 'quantity': 2}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        cart = self.client.get('/api/cart/')
        self.assertEqual(cart.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(cart.data['total']), Decimal('21.00'))

        zero_quantity = self.client.post('/api/cart/add/', {'food_item': self.food.id, 'quantity': 0}, format='json')
        self.assertEqual(zero_quantity.status_code, status.HTTP_400_BAD_REQUEST)

        unavailable = self.client.post('/api/cart/add/', {'food_item': self.unavailable.id, 'quantity': 1}, format='json')
        self.assertEqual(unavailable.status_code, status.HTTP_400_BAD_REQUEST)

        checkout = self.client.post('/api/orders/', {}, format='json')
        self.assertEqual(checkout.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(checkout.data['total_amount']), Decimal('21.00'))

        self.food.price = Decimal('99.00')
        self.food.save(update_fields=['price'])
        order_detail = self.client.get(f"/api/orders/{checkout.data['id']}/")
        self.assertEqual(order_detail.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(order_detail.data['items'][0]['unit_price']), Decimal('10.50'))
        self.assertEqual(Decimal(order_detail.data['items'][0]['subtotal']), Decimal('21.00'))

        cart_after_checkout = self.client.get('/api/cart/')
        self.assertEqual(cart_after_checkout.data['items'], [])

    def test_cart_update_and_remove(self):
        self.authenticate(self.customer)
        self.client.post('/api/cart/add/', {'food_item': self.food.id, 'quantity': 1}, format='json')

        cart = self.client.get('/api/cart/')
        item_id = cart.data['items'][0]['id']

        updated = self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 3}, format='json')
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(updated.data['total']), Decimal('31.50'))

        invalid = self.client.patch(f'/api/cart/items/{item_id}/', {'quantity': 0}, format='json')
        self.assertEqual(invalid.status_code, status.HTTP_400_BAD_REQUEST)

        removed = self.client.delete(f'/api/cart/items/{item_id}/', format='json')
        self.assertEqual(removed.status_code, status.HTTP_200_OK)
        self.assertEqual(removed.data['items'], [])

    def test_order_visibility_and_staff_status_updates(self):
        self.authenticate(self.customer)
        self.client.post('/api/cart/add/', {'food_item': self.food.id, 'quantity': 1}, format='json')
        checkout = self.client.post('/api/orders/', {}, format='json')
        self.assertEqual(checkout.status_code, status.HTTP_201_CREATED)
        order_id = checkout.data['id']

        own_list = self.client.get('/api/orders/')
        self.assertEqual(own_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(own_list.data), 1)

        self.authenticate(self.other_customer)
        denied_detail = self.client.get(f'/api/orders/{order_id}/')
        self.assertEqual(denied_detail.status_code, status.HTTP_403_FORBIDDEN)
        denied_list = self.client.get('/api/orders/')
        self.assertEqual(denied_list.data, [])

        self.authenticate(self.admin)
        all_orders = self.client.get('/api/orders/')
        self.assertEqual(all_orders.status_code, status.HTTP_200_OK)
        self.assertEqual(len(all_orders.data), 1)

        confirmed = self.client.patch(
            f'/api/orders/{order_id}/status/',
            {'status': 'confirmed'},
            format='json',
        )
        self.assertEqual(confirmed.status_code, status.HTTP_200_OK)
        self.assertEqual(confirmed.data['status'], 'confirmed')

        self.authenticate(self.staff)
        ready = self.client.patch(
            f'/api/orders/{order_id}/status/',
            {'status': 'ready'},
            format='json',
        )
        self.assertEqual(ready.status_code, status.HTTP_200_OK)
        self.assertEqual(ready.data['status'], 'ready')


class Phase5DashboardBillingTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(email='phase5_admin@test.local', password='Test123!@#', name='Admin', role='admin')
        self.customer = User.objects.create_user(email='phase5_customer@test.local', password='Test123!@#', name='Customer', role='customer')
        category = Category.objects.create(name='Phase5 Category')
        food = FoodItem.objects.create(name='Phase5 Food', category=category, price=Decimal('25.00'), is_available=True)
        self.order = Order.objects.create(customer=self.customer, total_amount=Decimal('25.00'), status=Order.Status.COMPLETED)
        from .models import OrderItem
        OrderItem.objects.create(order=self.order, food_item=food, quantity=1, unit_price=Decimal('25.00'), subtotal=Decimal('25.00'))

    def authenticate(self, user):
        self.client.force_authenticate(user=user)

    def test_dashboard_and_reports(self):
        self.authenticate(self.admin)
        dashboard = self.client.get('/api/dashboard/')
        self.assertEqual(dashboard.status_code, status.HTTP_200_OK)
        self.assertEqual(dashboard.data['total_orders'], 1)
        self.assertEqual(Decimal(dashboard.data['total_sales']), Decimal('25.00'))

        sales = self.client.get('/api/reports/sales/?period=daily')
        self.assertEqual(sales.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(sales.data['total']), Decimal('25.00'))

        order_report = self.client.get('/api/reports/orders/')
        self.assertEqual(order_report.status_code, status.HTTP_200_OK)
        self.assertEqual(order_report.data['total'], 1)

    def test_cancelled_orders_excluded_from_sales(self):
        self.authenticate(self.admin)
        cancelled = Order.objects.create(customer=self.customer, total_amount=Decimal('100.00'), status=Order.Status.CANCELLED)
        sales = self.client.get('/api/reports/sales/?period=monthly')
        self.assertEqual(sales.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(sales.data['total']), Decimal('25.00'))

    def test_bill_and_payment_tracking(self):
        self.authenticate(self.customer)
        bill = self.client.get(f'/api/orders/{self.order.id}/bill/')
        self.assertEqual(bill.status_code, status.HTTP_200_OK)
        self.assertEqual(Decimal(bill.data['total']), Decimal('25.00'))
        self.assertEqual(bill.data['items'][0]['subtotal'], '25.00')

        self.authenticate(self.admin)
        payment = self.client.post('/api/payments/', {
            'order': self.order.id,
            'payment_method': 'card',
            'payment_status': 'pending',
        }, format='json')
        self.assertEqual(payment.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(payment.data['amount']), Decimal('25.00'))

        updated = self.client.patch(f"/api/payments/{payment.data['id']}/", {'payment_status': 'paid'}, format='json')
        self.assertEqual(updated.status_code, status.HTTP_200_OK)
        self.assertEqual(updated.data['payment_status'], 'paid')
