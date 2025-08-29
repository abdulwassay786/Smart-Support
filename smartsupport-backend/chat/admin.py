from django.contrib import admin
from .models import Conversation, Message

@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ('id', 'business', 'visitor', 'agent', 'is_active', 'rating', 'rating_display', 'started_at', 'ended_at')
    list_filter = ('is_active', 'rating', 'started_at', 'business')
    search_fields = ('id', 'visitor__session_id', 'agent__username')
    readonly_fields = ('id', 'started_at', 'rating_display')
    raw_id_fields = ('business', 'visitor', 'agent')
    ordering = ('-started_at',)
    
    fieldsets = (
        ('Basic Information', {
            'fields': ('id', 'business', 'visitor', 'agent', 'started_at', 'ended_at', 'is_active')
        }),
        ('Rating', {
            'fields': ('rating', 'rating_display', 'rating_comment', 'rated_at'),
            'classes': ('collapse',),
        }),
    )

@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ('id', 'conversation', 'sender_type', 'sender_id', 'text_preview', 'sent_at', 'is_read')
    list_filter = ('sender_type', 'is_read', 'sent_at')
    search_fields = ('text', 'sender_id')
    readonly_fields = ('id', 'sent_at')
    raw_id_fields = ('conversation',)
    ordering = ('-sent_at',)
    
    def text_preview(self, obj):
        return obj.text[:50] + '...' if len(obj.text) > 50 else obj.text
    text_preview.short_description = 'Message Preview'

