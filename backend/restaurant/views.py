from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import Count, Sum
from django.utils import timezone
from rest_framework import filters, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    Category,
    FoodItem,
    RestaurantTable,
    Cart,
    CartItem,
    Order,
    OrderItem,
    Payment,
)
from .permissions import ReadForAuthenticatedWriteForAdmin
from .serializers import (
    CategorySerializer,
    FoodItemSerializer,
    RestaurantTableSerializer,
    CartSerializer,
    OrderSerializer,
    PaymentSerializer,
)


PaymentModel = None

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = (ReadForAuthenticatedWriteForAdmin,)


class RestaurantTableViewSet(viewsets.ModelViewSet):
    queryset = RestaurantTable.objects.all()
    serializer_class = RestaurantTableSerializer
    permission_classes = (ReadForAuthenticatedWriteForAdmin,)


class FoodItemViewSet(viewsets.ModelViewSet):
    serializer_class = FoodItemSerializer
    permission_classes = (ReadForAuthenticatedWriteForAdmin,)
    filter_backends = (filters.SearchFilter,)
    search_fields = ('name', 'description', 'category__name')

    def get_queryset(self):
        queryset = FoodItem.objects.select_related('category').all()
        if not (self.request.user.is_authenticated and (
            self.request.user.role == 'admin' or self.request.user.is_superuser
        )):
            queryset = queryset.filter(is_available=True)

        category = self.request.query_params.get('category')
        if category:
            queryset = queryset.filter(category_id=category)
        return queryset


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_to_cart(request, food_item_id):
    user = request.user
    try:
        with transaction.atomic():
            cart, created = Cart.objects.get_or_create(user=user, is_active=True)
            food_item = FoodItem.objects.get(id=food_item_id)
            cart_item, created = CartItem.objects.get_or_create(cart=cart, food_item=food_item)
            if not created:
                cart_item.quantity += 1
                cart_item.save()
            serializer = CartSerializer(cart)
            return Response(serializer.data, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_order(request):
    user = request.user
    try:
        with transaction.atomic():
            cart = Cart.objects.get(user=user, is_active=True)
            if not cart.cartitem_set.exists():
                return Response({"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST)
            
            order = Order.objects.create(user=user)
            total_amount = 0
            for item in cart.cartitem_set.all():
                food_item = item.food_item
                total_amount += food_item.price * item.quantity
                OrderItem.objects.create(order=order, food_item=food_item, quantity=item.quantity)
            
            order.total_amount = total_amount
            order.save()
            
            cart.is_active = False
            cart.save()
            
            serializer = OrderSerializer(order)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def cart_detail(request):
    cart, _ = Cart.objects.get_or_create(user=request.user)
    return Response(CartSerializer(cart).data)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cart_add(request):
    food_id = request.data.get('food_item')
    quantity = int(request.data.get('quantity', 1))
    if quantity < 1:
        return Response({'quantity': 'Quantity must be greater than 0.'}, status=status.HTTP_400_BAD_REQUEST)

    try:
        food = FoodItem.objects.get(id=food_id)
    except (FoodItem.DoesNotExist, ValueError, TypeError):
        return Response({'detail': 'Food item not found.'}, status=status.HTTP_404_NOT_FOUND)
    if not food.is_available:
        return Response({'detail': 'Unavailable foods cannot be ordered.'}, status=status.HTTP_400_BAD_REQUEST)

    cart, _ = Cart.objects.get_or_create(user=request.user)
    item, created = CartItem.objects.get_or_create(cart=cart, food_item=food, defaults={'quantity': quantity})
    if not created:
        item.quantity += quantity
        item.save(update_fields=['quantity'])
    return Response(CartSerializer(cart).data)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def cart_item_action(request, item_id):
    cart, _ = Cart.objects.get_or_create(user=request.user)
    try:
        item = CartItem.objects.get(id=item_id, cart=cart)
    except CartItem.DoesNotExist:
        return Response({'detail': 'Cart item not found.'}, status=status.HTTP_404_NOT_FOUND)

    if request.method == 'DELETE':
        item.delete()
        return Response(CartSerializer(cart).data)

    try:
        quantity = int(request.data.get('quantity', item.quantity))
    except (TypeError, ValueError):
        return Response({'quantity': 'Invalid quantity.'}, status=status.HTTP_400_BAD_REQUEST)
    if quantity < 1:
        return Response({'quantity': 'Quantity must be greater than 0.'}, status=status.HTTP_400_BAD_REQUEST)
    item.quantity = quantity
    item.save(update_fields=['quantity'])
    return Response(CartSerializer(cart).data)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def order_list(request):
    if request.method == 'POST':
        cart, _ = Cart.objects.get_or_create(user=request.user)
        items = list(cart.items.select_related('food_item'))
        if not items:
            return Response({'detail': 'Cart is empty.'}, status=status.HTTP_400_BAD_REQUEST)
        unavailable = [item.food_item.name for item in items if not item.food_item.is_available]
        if unavailable:
            return Response({'detail': f'Unavailable foods cannot be ordered: {", ".join(unavailable)}'}, status=status.HTTP_400_BAD_REQUEST)
        with transaction.atomic():
            order = Order.objects.create(customer=request.user)
            total = 0
            for cart_item in items:
                unit_price = cart_item.food_item.price
                subtotal = unit_price * cart_item.quantity
                total += subtotal
                OrderItem.objects.create(order=order, food_item=cart_item.food_item, quantity=cart_item.quantity, unit_price=unit_price, subtotal=subtotal)
            order.total_amount = total
            order.save(update_fields=['total_amount'])
            cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
    if request.user.role in ('admin', 'staff') or request.user.is_superuser:
        orders = Order.objects.all()
    else:
        orders = Order.objects.filter(customer=request.user)
    return Response(OrderSerializer(orders, many=True).data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_detail(request, order_id):
    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
    if not (request.user.role in ('admin', 'staff') or request.user.is_superuser or order.customer_id == request.user.id):
        return Response({'detail': 'You do not have permission to view this order.'}, status=status.HTTP_403_FORBIDDEN)
    return Response(OrderSerializer(order).data)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def order_status(request, order_id):
    if not (request.user.role in ('admin', 'staff') or request.user.is_superuser):
        return Response({'detail': 'Only staff or administrators can update order status.'}, status=status.HTTP_403_FORBIDDEN)
    try:
        order = Order.objects.get(id=order_id)
    except Order.DoesNotExist:
        return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    new_status = request.data.get('status')
    allowed = {choice[0] for choice in Order.Status.choices}
    if new_status not in allowed:
        return Response({'status': 'Invalid order status.'}, status=status.HTTP_400_BAD_REQUEST)
    order.status = new_status
    order.save(update_fields=['status'])
    return Response(OrderSerializer(order).data)


def _is_admin_or_staff(request):
    return request.user.is_superuser or request.user.role in ('admin', 'staff')


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard(request):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    today = timezone.localdate()
    paid_orders = Order.objects.filter(status__in=[Order.Status.COMPLETED, Order.Status.READY]).exclude(status=Order.Status.CANCELLED)
    total_sales = paid_orders.aggregate(total=Sum('total_amount'))['total'] or 0
    todays_orders = Order.objects.filter(created_at__date=today)

    return Response({
        'total_categories': Category.objects.count(),
        'total_food_items': FoodItem.objects.count(),
        'total_customers': get_user_model().objects.filter(role='customer').count(),
        'total_orders': Order.objects.count(),
        'today_orders': todays_orders.count(),
        'total_sales': str(total_sales),
        'today_sales': str(todays_orders.filter(status__in=[Order.Status.COMPLETED, Order.Status.READY]).aggregate(total=Sum('total_amount'))['total'] or 0),
        'recent_orders': OrderSerializer(Order.objects.select_related('customer').prefetch_related('items')[:8], many=True).data,
    })


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def sales_report(request):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    period = request.query_params.get('period', 'daily')
    now = timezone.localdate()
    if period == 'monthly':
        start = now.replace(day=1)
        bucket_days = 31
    elif period == 'weekly':
        start = now - timedelta(days=now.weekday())
        bucket_days = 7
    else:
        period = 'daily'
        start = now
        bucket_days = 1

    end = start + timedelta(days=bucket_days)
    orders = Order.objects.filter(
        created_at__date__gte=start,
        created_at__date__lt=end,
    ).exclude(status=Order.Status.CANCELLED)

    total = orders.aggregate(total=Sum('total_amount'))['total'] or 0
    series = []
    if period == 'daily':
        for hour in range(0, 24, 3):
            series.append({'label': f'{hour:02d}:00', 'sales': 0})
    else:
        cursor = start
        while cursor < end:
            day_total = orders.filter(created_at__date=cursor).aggregate(total=Sum('total_amount'))['total'] or 0
            series.append({'label': str(cursor), 'sales': str(day_total)})
            cursor += timedelta(days=1)

    return Response({'period': period, 'start': str(start), 'end': str(end - timedelta(days=1)), 'total': str(total), 'order_count': orders.count(), 'series': series})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_report(request):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    counts = list(Order.objects.values('status').annotate(count=Count('id')).order_by('status'))
    return Response({'counts': counts, 'total': Order.objects.count(), 'cancelled': Order.objects.filter(status=Order.Status.CANCELLED).count()})


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def order_bill(request, order_id):
    try:
        order = Order.objects.select_related('customer').prefetch_related('items__food_item').get(id=order_id)
    except Order.DoesNotExist:
        return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

    if not (_is_admin_or_staff(request) or order.customer_id == request.user.id):
        return Response({'detail': 'You do not have permission to view this bill.'}, status=status.HTTP_403_FORBIDDEN)

    items = [{
        'name': item.food_item.name,
        'quantity': item.quantity,
        'unit_price': str(item.unit_price),
        'subtotal': str(item.subtotal),
    } for item in order.items.all()]
    payment = getattr(order, 'payment', None)
    return Response({
        'order_number': order.order_number,
        'customer': order.customer.name,
        'customer_email': order.customer.email,
        'created_at': order.created_at,
        'status': order.status,
        'items': items,
        'total': str(order.total_amount),
        'payment': PaymentSerializer(payment).data if payment else None,
    })


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def payments(request):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)

    if request.method == 'GET':
        return Response(PaymentSerializer(Payment.objects.select_related('order'), many=True).data)

    order_id = request.data.get('order')
    try:
        order = Order.objects.get(id=order_id)
    except (Order.DoesNotExist, TypeError, ValueError):
        return Response({'order': 'Valid order is required.'}, status=status.HTTP_400_BAD_REQUEST)
    if hasattr(order, 'payment'):
        return Response({'detail': 'Payment already exists for this order.'}, status=status.HTTP_400_BAD_REQUEST)

    payment = Payment.objects.create(
        order=order,
        payment_method=request.data.get('payment_method', Payment.Method.CASH),
        payment_status=request.data.get('payment_status', Payment.Status.PENDING),
        amount=order.total_amount,
    )
    return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def payment_detail(request, payment_id):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)
    try:
        payment = Payment.objects.select_related('order').get(id=payment_id)
    except Payment.DoesNotExist:
        return Response({'detail': 'Payment not found.'}, status=status.HTTP_404_NOT_FOUND)

    serializer = PaymentSerializer(payment, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def customers(request):
    if not _is_admin_or_staff(request):
        return Response({'detail': 'Administrator or staff access required.'}, status=status.HTTP_403_FORBIDDEN)
    users = get_user_model().objects.filter(role='customer').order_by('-created_at')
    return Response([{
        'id': user.id,
        'name': user.name,
        'email': user.email,
        'phone': user.phone,
        'created_at': user.created_at,
        'order_count': user.orders.count(),
    } for user in users])

# Backward-compatible name used by the order-create route.
place_order = order_list
