from django.urls import path
from .views import ConversationViewSet, MessageAPIView

urlpatterns = [
    # Conversation endpoints
    path('conversations/', ConversationViewSet.as_view({
        'get': 'list',
        'post': 'create'
    }), name='conversation-list'),

    path('conversations/<uuid:pk>/', ConversationViewSet.as_view({
        'get': 'retrieve',
        'put': 'update',
        'patch': 'partial_update',
        'delete': 'destroy'
    }), name='conversation-detail'),
    
    # path('conversations/<uuid:pk>/assign/', ConversationViewSet.as_view({
    #     'patch': 'assign_conversation'
    # }), name='conversation-assign'),

    # Message endpoints
    path('message/', MessageAPIView.as_view(), name='message-create'),
    path('message/<uuid:conversation_id>/', MessageAPIView.as_view(), name='message-list'),
    path('message/read/', MessageAPIView.as_view(), name='messages-read'),
    
    # Ratings are now handled through conversation update endpoint
    # To rate: PATCH /conversations/<uuid:conversation_id>/ with {"rating": 1-5, "rating_comment": "optional"}
]
