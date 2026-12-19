from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (
    CategoryViewSet,
    FoodItemViewSet,
    RestaurantTableViewSet,
    cart_add,
    cart_detail,
    cart_item_action,
    order_detail,
    order_list,
    order_status,
    place_order,
    dashboard,
    sales_report,
    order_report,
    order_bill,
    payments,
    payment_detail,
    customers,
)

router = DefaultRouter()
router.register(r'categories', CategoryViewSet, basename='category')
router.register(r'tables', RestaurantTableViewSet, basename='table')
router.register(r'foods', FoodItemViewSet, basename='food')

urlpatterns = router.urls + [
    path('cart/', cart_detail, name='cart-detail'),
    path('cart/add/', cart_add, name='cart-add'),
    path('cart/items/<int:item_id>/', cart_item_action, name='cart-item-action'),
    path('orders/create/', place_order, name='order-create'),
    path('orders/', order_list, name='order-list'),
    path('orders/<int:order_id>/', order_detail, name='order-detail'),
    path('orders/<int:order_id>/status/', order_status, name='order-status'),
    path('dashboard/', dashboard, name='dashboard'),
    path('reports/sales/', sales_report, name='sales-report'),
    path('reports/orders/', order_report, name='order-report'),
    path('billing/orders/', order_bill, name='order-bill'),
    path('payments/', payments, name='payments'),
    path('payments/<int:payment_id>/', payment_detail, name='payment-detail'),
    path('customers/', customers, name='customers'),
    path('orders/<int:order_id>/bill/', order_bill, name='order-bill-rest'),
]
