from rest_framework.permissions import BasePermission
from rest_framework.exceptions import PermissionDenied
from django.shortcuts import get_object_or_404
from chat.models import Conversation
from core.models import Visitor


class ConversationAccessPermission(BasePermission):
    """
    Custom permission for conversation access rules:
    - Admin: Can retrieve ALL conversations.
    - Business Admin: Can retrieve conversations for their business.
    - Agent: Can retrieve only conversations assigned to them.
    - No token: Must provide session_id; returns only that session's conversations.
    """

    def has_permission(self, request, view):
        user = request.user
        session_id = request.query_params.get("session_id") or request.data.get("session_id")

        if request.method == "POST":
            return True
        
        if request.method == "PATCH":
            return True

        # ✅ If user is authenticated
        if user and user.is_authenticated:
            if getattr(user, "role", None) == "super_admin":
                return True  # Admin can access all
            elif getattr(user, "role", None) == "business_admin":
                return True  # We'll filter in queryset
            elif getattr(user, "role", None) == "support_agent":
                return True  # We'll filter in queryset
            else:
                raise PermissionDenied("You don't have permission to view conversations.")

        # ✅ If NOT authenticated, check for session_id
        if not user.is_authenticated:
            if not session_id:
                raise PermissionDenied("Authentication or session_id is required.")
            # Check if the session exists in visitors
            if not Visitor.objects.filter(session_id=session_id).exists():
                raise PermissionDenied("Invalid session_id.")
            return True

        return False
