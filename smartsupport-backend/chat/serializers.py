from rest_framework import serializers
from .models import *
from core.models import Business, Visitor
from users.models import User
from django.utils import timezone
from users.serializers import UserSerializer, AgentSerializer

# serializers.py

class ConversationSerializer(serializers.ModelSerializer):
    business_id = serializers.PrimaryKeyRelatedField(source='business', queryset=Business.objects.all())
    visitor_id = serializers.PrimaryKeyRelatedField(source='visitor', queryset=Visitor.objects.all())
    visitor_session_id = serializers.CharField(source='visitor.session_id', read_only=True)
    agent_id = serializers.PrimaryKeyRelatedField(source='agent', read_only=True)
    agent_data = serializers.SerializerMethodField()
    conversation_messages = serializers.SerializerMethodField()
    rating_display = serializers.CharField(read_only=True)
    
    class Meta:
        model = Conversation
        fields = [
            'id', 'business_id', 'visitor_id', 'agent_id', 'visitor_session_id', 
            'started_at', 'ended_at', 'is_active','rating', 'rating_display',
            'rating_comment', 'rated_at', 'agent_data', 'conversation_messages'
        ]

    def get_conversation_messages(self, obj):
        conversation_messages = []
        messages = Message.objects.filter(conversation = obj.id)
        for message in messages:
            convo_message = MessageSerializer(message).data
            conversation_messages.append(convo_message)

        return conversation_messages
    
    def get_agent_data(self, obj):
        if obj.agent_id:
            agent = User.objects.get(id=obj.agent_id)
            AgentSerializer(agent).data
            return AgentSerializer(agent).data




class MessageSerializer(serializers.ModelSerializer):
    conversation_id = serializers.UUIDField(format='hex_verbose')

    class Meta:
        model = Message
        fields = ['id', 'conversation_id', 'sender_type', 'sender_id', 'text', 'sent_at', 'is_read', 'read_at']


