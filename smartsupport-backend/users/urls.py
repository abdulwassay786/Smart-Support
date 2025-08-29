from django.urls import path
from . import views

app_name = 'users'

urlpatterns = [
    # Authentication
    path('login/', views.LoginViewSet.as_view({
        'post': 'create'
    }), name='login'),
    
    # User CRUD operations
    path('users/', views.UserViewSet.as_view({
        'get': 'list',
        'post': 'create'
    }), name='user-list'),
    
    path('users/<uuid:pk>/', views.UserViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='user-detail'),
    
    # Agents endpoints (includes status management)
    path('agents/', views.AgentsViewSet.as_view({
        'get': 'list'
    }), name='agents-list'),
    
    path('agents/<uuid:pk>/', views.AgentsViewSet.as_view({
        'get': 'retrieve',
        'patch': 'partial_update'
    }), name='agents-detail'),
]
