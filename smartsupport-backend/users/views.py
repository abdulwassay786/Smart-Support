from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.http import Http404

from .models import User, UserRole, AgentStatus
from .serializers import UserSerializer, LoginSerializer, AgentSerializer
from .permissions import IsSuperAdmin, IsBusinessAdmin, AgentsPermission
from core.response import custom_response
from django.db.models import Q, F


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        
        if user.is_super_admin:
            # Super admins can see all users
            return User.objects.all().select_related('business')
        elif user.is_business_admin:
            # Business admins can only see users in their business
            return User.objects.filter(business=user.business).select_related('business')
        else:
            # Support agents can only see themselves
            return User.objects.filter(id=user.id).select_related('business')
    
    
    def list(self, request, *args, **kwargs):
        """List users with custom response"""
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Users retrieved successfully",
            data=serializer.data,
            success=True
        )
    
    def retrieve(self, request, *args, **kwargs):
        """Retrieve user with custom response"""
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="User retrieved successfully",
            data=serializer.data,
            success=True
        )
    
    def create(self, request, *args, **kwargs):
        """Create user with custom response"""
        user = self.request.user
        
        # Only super admins and business admins can create users
        if not (user.is_super_admin or user.is_business_admin):
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied.",
                data=None,
                success=False
            )
        
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            # Set business for non-super admins
            if not user.is_super_admin:
                serializer.save(business=user.business)
            else:
                serializer.save()
                
            return custom_response(
                status_code=status.HTTP_201_CREATED,
                message="User created successfully",
                data=serializer.data,
                success=True
            )
        
        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Validation failed",
            data=serializer.errors,
            success=False
        )
    
    def update(self, request, *args, **kwargs):
        """Update user with custom response"""
        partial = kwargs.pop('partial', False)
        user = self.request.user
        instance = self.get_object()
        
        # Users can update themselves, admins can update users in their scope
        if not (instance == user or 
                user.is_super_admin or 
                (user.is_business_admin and instance.business == user.business)):
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied.",
                data=None,
                success=False
            )
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        
        if serializer.is_valid():
            serializer.save()
            instance.update_last_activity()
            return custom_response(
                status_code=status.HTTP_200_OK,
                message="User updated successfully",
                data=serializer.data,
                success=True
            )
        
        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Validation failed",
            data=serializer.errors,
            success=False
        )
    
    def partial_update(self, request, *args, **kwargs):
        """Partial update user with custom response"""
        kwargs['partial'] = True
        return self.update(request, *args, **kwargs)
    
    def destroy(self, request, *args, **kwargs):
        """Delete user with custom response"""
        user = self.request.user
        instance = self.get_object()
        
        # Only admins can delete users
        if not (user.is_super_admin or 
                (user.is_business_admin and instance.business == user.business)):
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied.",
                data=None,
                success=False
            )
        
        # Prevent users from deleting themselves
        if instance == user:
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message="Cannot delete your own account.",
                data=None,
                success=False
            )
        
        # Prevent deletion of the last business admin
        if (instance.is_business_admin and 
            instance.business.users.filter(role=UserRole.BUSINESS_ADMIN).count() == 1):
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message="Cannot delete the last business admin.",
                data=None,
                success=False
            )
        
        instance.delete()
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="User deleted successfully",
            data=None,
            success=True
        )


class AgentsViewSet(viewsets.ModelViewSet):
    serializer_class = AgentSerializer
    permission_classes = [AgentsPermission]
    
    def get_queryset(self):
        queryset = User.objects.filter(
            role=UserRole.SUPPORT_AGENT,
            is_active=True,
            is_active_agent=True
        ).select_related('business', 'agent_status')
        
        # Apply role-based filtering using simple logic
        user = self.request.user
        if user.is_super_admin:
            # Super admins can see all agents
            pass
        elif user.is_business_admin:
            # Business admins can only see agents in their business
            queryset = queryset.filter(business=user.business)
        elif user.is_support_agent:
            # For PATCH requests, agents need to access themselves
            # For GET requests, exclude themselves from the list
            if self.action in ['partial_update', 'update', 'retrieve']:
                # Support agents can access themselves and other agents in their business
                queryset = queryset.filter(business=user.business)
            else:
                # For list view, exclude themselves
                queryset = queryset.filter(business=user.business).exclude(id=user.id)
        else:
            # No access for other roles
            queryset = queryset.none()
        
        # Filter by status
        status_filter = self.request.GET.get('status')
        if status_filter:
            queryset = queryset.filter(agent_status__status=status_filter)
        
        # Filter by availability
        available = self.request.GET.get('available')
        if available is not None:
            if available.lower() in ['true', '1']:
                queryset = queryset.filter(
                    agent_status__status='online',
                    agent_status__current_chat_count__lt=F('agent_status__max_concurrent_chats')
                )
            elif available.lower() in ['false', '0']:
                queryset = queryset.exclude(
                    agent_status__status='online',
                    agent_status__current_chat_count__lt=F('agent_status__max_concurrent_chats')
                )
        
        # Filter by business (only for super admins)
        business_id = self.request.GET.get('business')
        if business_id and user.is_super_admin:
            queryset = queryset.filter(business_id=business_id)
        
        # Search by name or username
        search = self.request.GET.get('search')
        if search:
            queryset = queryset.filter(
                Q(first_name__icontains=search) |
                Q(last_name__icontains=search) |
                Q(username__icontains=search) |
                Q(email__icontains=search)
            )
        
        return queryset.order_by('-last_activity')
    
    def list(self, request, *args, **kwargs):
        """List agents with custom response and pagination"""
        queryset = self.filter_queryset(self.get_queryset())
        
        # Pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        
        serializer = self.get_serializer(queryset, many=True)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Agents retrieved successfully",
            data=serializer.data,
            success=True
        )
    
    def retrieve(self, request, *args, **kwargs):
        """Retrieve agent with custom response"""
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Agent retrieved successfully",
            data=serializer.data,
            success=True
        )
    
    def update(self, request, *args, **kwargs):
        """Update agent's status (status, status_message, etc.)"""
        agent = self.get_object()

        # Ensure agent_status exists
        agent_status, created = AgentStatus.objects.get_or_create(agent=agent)

        print(agent_status)

        # Update allowed fields
        status_value = request.data.get("status")
        status_message = request.data.get("status_message")
        if status_value:
            if status_value not in ['online', 'offline', 'away', 'busy', 'break']:
                return Response(
                    {"error": f"Invalid status '{status_value}'"},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            agent_status.status = status_value

        if status_message is not None:
            agent_status.status_message = status_message

        agent_status.save()

        agent.refresh_from_db()
        
        # Re-serialize updated agent
        serializer = self.get_serializer(agent)
        return Response(
            {
                "success": True,
                "message": "Agent status updated successfully",
                "data": serializer.data,
            },
            status=status.HTTP_200_OK,
        )



class LoginViewSet(viewsets.ViewSet):
    """Simple login ViewSet"""
    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]
    
    def create(self, request):
        """Handle user login"""
        serializer = LoginSerializer(data=request.data, context={'request': request})
        
        if serializer.is_valid():
            user = serializer.validated_data['user']
            
            # Get or create token
            token, created = Token.objects.get_or_create(user=user)
            
            # Update user's last activity
            user.update_last_activity()
            
            # Prepare user data
            user_data = {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'full_name': user.full_name,
                'role': user.role,
                'business': user.business.id if user.business else None,
                'business_name': user.business.name if user.business else None,
            }
            
            return custom_response(
                status_code=status.HTTP_200_OK,
                message="Login successful",
                data={
                    'token': token.key,
                    'user': user_data
                },
                success=True
            )
        
        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Login failed",
            data=serializer.errors,
            success=False
        )
