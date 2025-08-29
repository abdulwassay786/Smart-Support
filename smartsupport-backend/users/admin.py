from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.html import format_html
from django.utils import timezone
from datetime import timedelta

from .models import User, AgentStatus, UserSession, UserRole, AgentStatusChoices


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    """Admin interface for User model"""
    
    # Display fields in the list view
    list_display = [
        'username', 'email', 'full_name', 'role', 'business',
        'is_active_agent', 'last_activity_display', 'is_active', 'created_at'
    ]
    
    list_filter = [
        'role', 'business', 'is_active', 'is_active_agent',
        'created_at', 'last_activity'
    ]
    
    search_fields = [
        'username', 'email', 'first_name', 'last_name',
        'business__name'
    ]
    
    ordering = ['-created_at']
    
    # Fieldsets for the detail view
    fieldsets = (
        (None, {
            'fields': ('username', 'password')
        }),
        ('Personal Info', {
            'fields': ('first_name', 'last_name', 'email', 'phone_number', 'avatar')
        }),
        ('Business & Role', {
            'fields': ('business', 'role', 'is_active_agent')
        }),
        ('Settings', {
            'fields': (
                'timezone', 'email_notifications', 'desktop_notifications',
                'sound_notifications'
            )
        }),
        ('Permissions', {
            'fields': ('is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions'),
            'classes': ('collapse',)
        }),
        ('Important Dates', {
            'fields': ('last_login', 'last_activity', 'date_joined'),
            'classes': ('collapse',)
        })
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': (
                'username', 'email', 'password1', 'password2',
                'first_name', 'last_name', 'business', 'role'
            ),
        }),
    )
    
    readonly_fields = ['last_activity', 'created_at', 'updated_at']
    
    def last_activity_display(self, obj):
        """Display last activity with color coding"""
        if not obj.last_activity:
            return format_html('<span style="color: gray;">Never</span>')
        
        now = timezone.now()
        diff = now - obj.last_activity
        
        if diff < timedelta(minutes=5):
            color = 'green'
            status = 'Active'
        elif diff < timedelta(hours=1):
            color = 'orange'
            status = 'Recent'
        else:
            color = 'red'
            status = 'Inactive'
        
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span><br/><small>{}</small>',
            color, status, obj.last_activity.strftime('%Y-%m-%d %H:%M')
        )
    
    last_activity_display.short_description = 'Last Activity'
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('business')


@admin.register(AgentStatus)
class AgentStatusAdmin(admin.ModelAdmin):
    """Admin interface for AgentStatus model"""
    
    list_display = [
        'agent_display', 'status_display', 'status_message',
        'current_chat_count', 'max_concurrent_chats',
        'is_available_display', 'last_seen'
    ]
    
    list_filter = [
        'status', 'agent__business', 'last_status_change'
    ]
    
    search_fields = [
        'agent__username', 'agent__first_name', 'agent__last_name',
        'agent__email', 'status_message'
    ]
    
    ordering = ['-last_seen']
    
    fieldsets = (
        ('Agent Info', {
            'fields': ('agent',)
        }),
        ('Status', {
            'fields': ('status', 'status_message')
        }),
        ('Capacity Management', {
            'fields': ('max_concurrent_chats', 'current_chat_count')
        }),
        ('Settings', {
            'fields': ('auto_away_minutes',)
        }),
        ('Timestamps', {
            'fields': ('last_status_change', 'last_seen'),
            'classes': ('collapse',)
        })
    )
    
    readonly_fields = ['last_status_change', 'last_seen']
    
    def agent_display(self, obj):
        """Display agent info with business"""
        return format_html(
            '<strong>{}</strong><br/><small>{}</small>',
            obj.agent.full_name,
            obj.agent.business.name if obj.agent.business else 'No Business'
        )
    
    agent_display.short_description = 'Agent'
    
    def status_display(self, obj):
        """Display status with color coding"""
        color_map = {
            AgentStatusChoices.ONLINE: 'green',
            AgentStatusChoices.AWAY: 'orange',
            AgentStatusChoices.BUSY: 'red',
            AgentStatusChoices.BREAK: 'blue',
            AgentStatusChoices.OFFLINE: 'gray',
        }
        
        color = color_map.get(obj.status, 'black')
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            color, obj.get_status_display()
        )
    
    status_display.short_description = 'Status'
    
    def is_available_display(self, obj):
        """Display availability status"""
        if obj.is_available:
            return format_html('<span style="color: green;">✓ Available</span>')
        else:
            return format_html('<span style="color: red;">✗ Unavailable</span>')
    
    is_available_display.short_description = 'Available'
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('agent', 'agent__business')


@admin.register(UserSession)
class UserSessionAdmin(admin.ModelAdmin):
    """Admin interface for UserSession model"""
    
    list_display = [
        'user_display', 'device_type', 'ip_address',
        'login_at', 'session_duration_display', 'is_active'
    ]
    
    list_filter = [
        'device_type', 'is_active', 'login_at',
        'user__business'
    ]
    
    search_fields = [
        'user__username', 'user__email', 'ip_address',
        'user_agent', 'session_key'
    ]
    
    ordering = ['-login_at']
    
    fieldsets = (
        ('User Info', {
            'fields': ('user',)
        }),
        ('Session Details', {
            'fields': ('session_key', 'ip_address', 'device_type')
        }),
        ('User Agent', {
            'fields': ('user_agent',)
        }),
        ('Timestamps', {
            'fields': ('login_at', 'last_activity', 'logout_at', 'is_active')
        })
    )
    
    readonly_fields = ['login_at', 'last_activity', 'logout_at']
    
    def user_display(self, obj):
        """Display user info with business"""
        return format_html(
            '<strong>{}</strong><br/><small>{}</small>',
            obj.user.full_name,
            obj.user.business.name if obj.user.business else 'No Business'
        )
    
    user_display.short_description = 'User'
    
    def session_duration_display(self, obj):
        """Display session duration"""
        end_time = obj.logout_at or timezone.now()
        duration = end_time - obj.login_at
        
        hours, remainder = divmod(duration.total_seconds(), 3600)
        minutes, _ = divmod(remainder, 60)
        
        if hours > 0:
            return f"{int(hours)}h {int(minutes)}m"
        else:
            return f"{int(minutes)}m"
    
    session_duration_display.short_description = 'Duration'
    
    def get_queryset(self, request):
        return super().get_queryset(request).select_related('user', 'user__business')


# Customize admin site headers
admin.site.site_header = 'SmartSupport Admin'
admin.site.site_title = 'SmartSupport Admin'
admin.site.index_title = 'SmartSupport Administration'
