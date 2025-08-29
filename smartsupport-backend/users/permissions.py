from rest_framework import permissions
from .models import UserRole


class IsSuperAdmin(permissions.BasePermission):
    """Permission class that only allows access to super admins"""
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_super_admin
        )


class IsBusinessAdmin(permissions.BasePermission):
    """Permission class that only allows access to business admins"""
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_business_admin
        )


class IsSuperOrBusinessAdmin(permissions.BasePermission):
    """Permission class that allows access to super admins or business admins"""
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            (request.user.is_super_admin or request.user.is_business_admin)
        )


class IsSupportAgent(permissions.BasePermission):
    """Permission class that only allows access to support agents"""
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_support_agent
        )


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Permission class that allows:
    - Super admins: access to everything
    - Business admins: access to users in their business
    - Users: access to their own data only
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Super admins can access everything
        if request.user.is_super_admin:
            return True
        
        # For User objects
        if hasattr(obj, 'business'):
            # Users can access their own data
            if obj == request.user:
                return True
            
            # Business admins can access users in their business
            if (request.user.is_business_admin and 
                request.user.business == obj.business):
                return True
        
        # For objects related to users (like AgentStatus)
        if hasattr(obj, 'agent'):
            # Users can access their own agent status
            if obj.agent == request.user:
                return True
            
            # Business admins can access agent status in their business
            if (request.user.is_business_admin and 
                request.user.business == obj.agent.business):
                return True
        
        return False


class SameBusinessPermission(permissions.BasePermission):
    """
    Permission class that ensures users can only access data
    from their own business (except super admins)
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Super admins can access everything
        if request.user.is_super_admin:
            return True
        
        # For User objects
        if hasattr(obj, 'business'):
            return request.user.business == obj.business
        
        # For objects with agent relationship
        if hasattr(obj, 'agent'):
            return request.user.business == obj.agent.business
        
        # For objects with user relationship
        if hasattr(obj, 'user'):
            return request.user.business == obj.user.business
        
        return False


class CanManageUsers(permissions.BasePermission):
    """
    Permission class for user management:
    - Super admins can manage all users
    - Business admins can manage users in their business
    - Support agents cannot manage users
    """
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            (request.user.is_super_admin or request.user.is_business_admin)
        )
    
    def has_object_permission(self, request, view, obj):
        # Super admins can manage all users
        if request.user.is_super_admin:
            return True
        
        # Business admins can manage users in their business
        if request.user.is_business_admin:
            return request.user.business == obj.business
        
        return False


class CanManageAgentStatus(permissions.BasePermission):
    """
    Permission class for agent status management:
    - Super admins can manage all agent statuses
    - Business admins can manage agent statuses in their business
    - Support agents can manage their own status
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Super admins can manage all agent statuses
        if request.user.is_super_admin:
            return True
        
        # Business admins can manage agent statuses in their business
        if (request.user.is_business_admin and 
            request.user.business == obj.agent.business):
            return True
        
        # Agents can manage their own status
        if obj.agent == request.user:
            return True
        
        return False


class ReadOnlyForAgents(permissions.BasePermission):
    """
    Permission class that allows:
    - Super admins: full access
    - Business admins: full access to their business data
    - Support agents: read-only access to their business data
    """
    
    def has_permission(self, request, view):
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        # Super admins have full access
        if request.user.is_super_admin:
            return True
        
        # Check if user has access to the object
        has_access = False
        if hasattr(obj, 'business'):
            has_access = request.user.business == obj.business
        elif hasattr(obj, 'agent'):
            has_access = request.user.business == obj.agent.business
        elif hasattr(obj, 'user'):
            has_access = request.user.business == obj.user.business
        
        if not has_access:
            return False
        
        # Business admins have full access to their business data
        if request.user.is_business_admin:
            return True
        
        # Support agents have read-only access
        if request.user.is_support_agent:
            return request.method in permissions.SAFE_METHODS
        
        return False


class CanCreateBusinessUsers(permissions.BasePermission):
    """
    Permission for creating users within a business:
    - Super admins can create users for any business
    - Business admins can create users for their business
    """
    
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        
        # Super admins can create users for any business
        if request.user.is_super_admin:
            return True
        
        # Business admins can create users
        if request.user.is_business_admin:
            # Check if they're trying to create a user for their business
            business_id = request.data.get('business')
            if business_id:
                return str(request.user.business.id) == str(business_id)
            return True
        
        return False


class IsActiveAgent(permissions.BasePermission):
    """Permission class that only allows access to active support agents"""
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            request.user.is_support_agent and
            request.user.is_active_agent
        )


class CanViewBusinessAnalytics(permissions.BasePermission):
    """
    Permission for viewing business analytics and reports:
    - Super admins can view all business analytics
    - Business admins can view their business analytics
    """
    
    def has_permission(self, request, view):
        return (
            request.user and
            request.user.is_authenticated and
            (request.user.is_super_admin or request.user.is_business_admin)
        )
    
    def has_object_permission(self, request, view, obj):
        if request.user.is_super_admin:
            return True
        
        # For business-related objects
        if hasattr(obj, 'business'):
            return request.user.business == obj.business
        
        return False


class AgentsPermission(permissions.BasePermission):
    """
    Simple permission for agents view
    """
    
    def has_permission(self, request, view):
        """Check if user has basic permission to access the view"""
        return request.user and request.user.is_authenticated
    
    def has_object_permission(self, request, view, obj):
        """Check object-level permissions"""
        user = request.user
        
        # Super admins can access all agents
        if user.is_super_admin:
            return True
        
        # Business admins can access agents in their business
        if user.is_business_admin:
            return user.business == obj.business
        
        # Support agents can view agents in their business but only update themselves
        if user.is_support_agent:
            if request.method in permissions.SAFE_METHODS:
                # For GET requests, agents can view other agents in their business
                return user.business == obj.business
            else:
                # For PATCH requests, agents can only update themselves
                return obj == user
        
        return False
