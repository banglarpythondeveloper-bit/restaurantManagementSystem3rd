from rest_framework import serializers

from .models import Cart, CartItem, Category, FoodItem, Order, OrderItem, RestaurantTable, Payment


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('id', 'name', 'description', 'created_at')
        read_only_fields = ('id', 'created_at')


class RestaurantTableSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantTable
        fields = ('id', 'table_number', 'capacity', 'status', 'created_at')
        read_only_fields = ('id', 'created_at')

    def validate_capacity(self, value):
        if value < 1:
            raise serializers.ValidationError('Capacity must be at least 1.')
        return value


class FoodItemSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = FoodItem
        fields = ('id', 'name', 'description', 'image', 'category', 'category_name', 'price', 'is_available', 'created_at')
        read_only_fields = ('id', 'created_at', 'category_name')


class CartItemSerializer(serializers.ModelSerializer):
    food = FoodItemSerializer(source='food_item', read_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'food_item', 'food', 'quantity')
        read_only_fields = ('id',)

    def validate_quantity(self, value):
        if value < 1:
            raise serializers.ValidationError('Quantity must be greater than 0.')
        return value


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ('id', 'items', 'total', 'created_at')

    def get_total(self, obj):
        return str(sum((item.food_item.price * item.quantity for item in obj.items.all()), 0))


class OrderItemSerializer(serializers.ModelSerializer):
    food_name = serializers.CharField(source='food_item.name', read_only=True)

    class Meta:
        model = OrderItem
        fields = ('id', 'food_item', 'food_name', 'quantity', 'unit_price', 'subtotal')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = ('id', 'order_number', 'customer', 'total_amount', 'status', 'created_at', 'items')
        read_only_fields = ('id', 'order_number', 'customer', 'total_amount', 'created_at', 'items')


class PaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)

    class Meta:
        model = Payment
        fields = ('id', 'order', 'order_number', 'payment_method', 'payment_status', 'amount', 'created_at')
        read_only_fields = ('id', 'order_number', 'amount', 'created_at')

    def validate_payment_method(self, value):
        if value not in ('cash', 'card', 'mobile'):
            raise serializers.ValidationError('Invalid payment method.')
        return value

    def validate_payment_status(self, value):
        if value not in ('pending', 'paid'):
            raise serializers.ValidationError('Invalid payment status.')
        return value
