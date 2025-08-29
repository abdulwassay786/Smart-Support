from django.urls import path
from . import views

app_name = 'core'

urlpatterns = [
    path('businesses/', views.BusinessViewSet.as_view({
        'get': 'list',
        'post': 'create'
    }), name='business-list'),
    
    path('businesses/<uuid:pk>/', views.BusinessViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='business-detail'),

    path('visitors/', views.VisitorsViewSet.as_view({
        'get': 'list',
        'post': 'create'
    }), name='visitor-list'),

    path('business-settings/', views.BusinessSettingViewSet.as_view({
        'get': 'list',
        'post': 'create'
    }), name='business-settings-list'),
    
    path('business-settings/<uuid:pk>/', views.BusinessSettingViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='business-settings-detail'),
]
