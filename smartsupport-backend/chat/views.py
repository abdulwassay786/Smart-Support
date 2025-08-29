import uuid
from .models import Conversation, Message
from .serializers import ConversationSerializer, MessageSerializer
from django.utils.timezone import now
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import viewsets, status, permissions
from core.models import Visitor
from rest_framework import serializers
from core.response import custom_response
from users.models import User, AgentStatus, AgentStatusChoices, UserRole
from django.db import transaction, models
from permissions.permissions import ConversationAccessPermission
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.serializers.json import DjangoJSONEncoder
import json
from django.utils import timezone




class ConversationViewSet(viewsets.ModelViewSet):
    queryset = Conversation.objects.all()
    serializer_class = ConversationSerializer
    permission_classes = [ConversationAccessPermission]

    def get_queryset(self):
        user = self.request.user

        if self.request.method == "GET" and user.is_authenticated and user.role == 'support_agent':
            return Conversation.objects.filter(agent=user)

        return Conversation.objects.all()

    def create(self, request, *args, **kwargs):
        try:
            business_id = request.data.get("business_id")
            if not business_id:
                raise serializers.ValidationError({"business_id": "This field is required."})

            session_id = request.data.get("session_id") or str(uuid.uuid4())
            ip_address = self.get_client_ip(request)

            visitor = self._get_or_create_visitor(business_id, session_id, ip_address)

            # If an active conversation exists, return it
            active_convo = self._get_active_conversation(visitor, business_id)
            if active_convo:
                return custom_response(
                    status_code=status.HTTP_200_OK,
                    message="Active conversation already exists",
                    data=self.get_serializer(active_convo).data,
                    success=True
                )

            # Otherwise, create a new conversation
            convo_data = {
                **request.data,
                "session_id": session_id,
                "visitor_id": visitor.id,
                "business_id": business_id
            }

            serializer = self.get_serializer(data=convo_data)
            serializer.is_valid(raise_exception=True)
            self.perform_create(serializer)

            return custom_response(
                status_code=status.HTTP_200_OK,
                message="Conversation Started",
                data=serializer.data,
                success=True
            )

        except serializers.ValidationError as e:
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message=e.detail,
                success=False
            )
        except Exception as e:
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message=str(e),
                success=False
            )
        
    def _get_or_create_visitor(self, business_id, session_id, ip_address):
        visitor, _ = Visitor.objects.get_or_create(
            business_id=business_id,
            session_id=session_id,
            defaults={
                "ip_address": ip_address,
                "last_seen": now(),
            }
        )
        return visitor

    def _get_active_conversation(self, visitor, business_id):
        return Conversation.objects.filter(
            visitor=visitor,
            business_id=business_id,
            is_active=True
        ).first()
    


    def update(self, request, *args, **kwargs):
        try:
            partial = kwargs.pop('partial', False)
            instance = self.get_object()
            serializer = self.get_serializer(instance, data=request.data, partial=partial)
            serializer.is_valid(raise_exception=True)
            old_is_active = instance.is_active
            
            # Handle rating submission
            if 'rating' in request.data:
                rating = request.data.get('rating')
                rating_comment = request.data.get('rating_comment', '')
                
                # Validate rating value
                if rating not in [1, 2, 3, 4, 5]:
                    return custom_response(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        message="Rating must be between 1 and 5",
                        success=False
                    )
                
                # Check if conversation can be rated
                if not instance.can_be_rated():
                    return custom_response(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        message="This conversation cannot be rated. It must be ended and not already rated.",
                        success=False
                    )
                
                # Set rating fields
                serializer.validated_data['rating'] = rating
                serializer.validated_data['rating_comment'] = rating_comment
                serializer.validated_data['rated_at'] = now()

            # Check if end_conversation flag is set in request data
            request_data = getattr(self.request, 'data', {})
            if request_data.get('end_conversation', False):
                serializer.validated_data['is_active'] = False
                serializer.validated_data['ended_at'] = now()

            # If conversation is being ended (marked as inactive), set ended_at timestamp
            elif old_is_active and not serializer.validated_data.get('is_active', True):
                serializer.validated_data['ended_at'] = now()

            # Save the updated conversation
            conversation = serializer.save()
            
            # Send appropriate WebSocket notifications
            if 'rating' in request.data:
                return custom_response(
                    status_code=status.HTTP_200_OK,
                    message="Rating submitted successfully",
                    data=serializer.data,
                    success=True
                )

            # Send WebSocket notification for conversation updates
            if old_is_active and not conversation.is_active:
                self._send_conversation_update_websocket(conversation, 'conversation_ended')

            # If conversation was marked as inactive and had an agent, unassign the agent
            if old_is_active and not conversation.is_active and conversation.agent:
                self._unassign_agent_from_conversation(conversation)

            return custom_response(
                status_code=status.HTTP_200_OK,
                message="Conversation updated successfully",
                data=serializer.data,
                success=True
            )

        except Exception as e:
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message="Error while updating conversation",
                data={"error": str(e)},
                success=False
            )
    
    def _unassign_agent_from_conversation(self, conversation):
        try:
            if conversation.agent:
                agent = conversation.agent
                agent_status = agent.agent_status
                
                # Decrease current chat count
                if agent_status.current_chat_count > 0:
                    agent_status.current_chat_count -= 1
                    agent_status.save(update_fields=['current_chat_count'])
                
                print(f"Unassigned agent {agent.username} from conversation {conversation.id}")
                
        except Exception as e:
            print(f"Error unassigning agent: {str(e)}")
    
    def _send_conversation_update_websocket(self, conversation, update_type):
        """Send conversation update via existing WebSocket connection"""
        print("WS")
        try:
            channel_layer = get_channel_layer()
            
            # Send to conversation-specific channel for real-time chat updates
            async_to_sync(channel_layer.group_send)(
                f"conversation_{conversation.id}",
                {
                    "type": "conversation_update",
                    "data": json.loads(json.dumps({
                        "update_type": update_type,
                        "conversation": ConversationSerializer(conversation).data,
                        "timestamp": now().isoformat()
                    }, cls=DjangoJSONEncoder))
                }
            )
            
            # Also send to agent-specific channel if agent is assigned
            if conversation.agent:
                async_to_sync(channel_layer.group_send)(
                    f"agent_{conversation.agent.id}",
                    {
                        "type": "conversation_ended",  # Use the event name the frontend expects
                        "business_id": str(conversation.business_id),
                        "conversation_id": str(conversation.id),
                        "visitor_id": str(conversation.visitor_id),
                        "message": f"Conversation with {conversation.visitor.session_id} has ended",
                        "update_type": update_type,
                        "timestamp": now().isoformat()
                    }
                )
            
            print(f"Sent WebSocket update for conversation {conversation.id}: {update_type}")
        except Exception as e:
            print(f"Error sending conversation update to WebSocket: {e}")

        

    def get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip


class MessageAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        print("Message data received:", request.data)
        serializer = MessageSerializer(data=request.data)
        
        try:
            if serializer.is_valid():
                with transaction.atomic():
                    message = serializer.save()
                    
                    # Check if this is a visitor message and auto-assign agent if needed
                    if message.sender_type == 'visitor':
                        self._auto_assign_agent(message.conversation)

                    # Send WebSocket update
                    print("Serializer: ", MessageSerializer(message).data)
                    try:
                        channel_layer = get_channel_layer()
                        async_to_sync(channel_layer.group_send)(
                            f"conversation_{message.conversation.id}",
                            {
                                "type": "chat_message",
                                "data": MessageSerializer(message).data
                            }
                        )
                    except Exception as e:
                        print(f"Error sending update to WebSocket: {e}")
                    
                    return Response({
                        "status": True,
                        "message": "Message created successfully",
                        "data": serializer.data
                    }, status=status.HTTP_201_CREATED)
            
            return Response({
                "status": False,
                "message": "Validation error",
                "errors": serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            print(e)


    def patch(self, request, *args, **kwargs):

        message_ids = request.data.get("message_ids", [])
        if not message_ids:
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message="No message IDs provided",
                success=False
            )

        messages = Message.objects.filter(id__in=message_ids)
        if not messages.exists():
            return custom_response(
                status_code=status.HTTP_404_NOT_FOUND,
                message="No messages found",
                success=False
            )

        now = timezone.now()
        messages.update(is_read=True, read_at=now)

        serializer = MessageSerializer(messages, many=True)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Messages marked as read",
            data=serializer.data
        )
    
    def _auto_assign_agent(self, conversation):
        try:
            # Skip if conversation already has an agent assigned
            if conversation.agent:
                print(f"Conversation {conversation.id} already has agent {conversation.agent.username}")
                return
            
            # Find available agent in the same business
            available_agent = self._find_available_agent(conversation.business)
            
            if available_agent:
                # Assign agent to conversation
                conversation.agent = available_agent
                print("Available Agent: ",available_agent.id)
                conversation.save(update_fields=['agent'])
                
                # Update agent's current chat count
                agent_status = available_agent.agent_status
                agent_status.current_chat_count += 1
                agent_status.save(update_fields=['current_chat_count'])
                
                print(f"Assigned agent {available_agent.username} to conversation {conversation.id}")
                
                try:
                    channel_layer = get_channel_layer()
                    async_to_sync(channel_layer.group_send)(
                        f"agent_{available_agent.id}",   # matches AgentConsumer group
                        {
                            "type": "new_conversation",
                            "business_id":str(conversation.business_id),
                            "conversation_id": str(conversation.id),
                            "visitor_id": str(conversation.visitor_id),
                            "message": conversation.messages.last().text[:50] if conversation.messages.exists() else ""
                        }
                    )
                except Exception as e:
                    print(f"Error notifying agent via WebSocket: {e}")
                
            else:
                print(f"No available agents found for business {conversation.business.name}")
                # TODO: Add conversation to queue or send notification to admins
                
        except Exception as e:
            print(f"Error in auto-assign agent: {str(e)}")
    
    def _find_available_agent(self, business):
        try:
            # Get all support agents for the business who are online and available
            available_agents = User.objects.filter(
                business=business,
                role=UserRole.SUPPORT_AGENT,
                is_active=True,
                is_active_agent=True,
                agent_status__status=AgentStatusChoices.ONLINE
            ).select_related('agent_status').annotate(
                is_available=models.Case(
                    models.When(
                        agent_status__current_chat_count__lt=models.F('agent_status__max_concurrent_chats'),
                        then=models.Value(True)
                    ),
                    default=models.Value(False),
                    output_field=models.BooleanField()
                )
            ).filter(is_available=True).order_by('agent_status__current_chat_count')
            
            return available_agents.first()
            
        except Exception as e:
            print(f"Error finding available agent: {str(e)}")
            return None
    
    def _unassign_agent_from_conversation(self, conversation):
        try:
            if conversation.agent:
                agent = conversation.agent
                agent_status = agent.agent_status
                
                # Decrease current chat count
                if agent_status.current_chat_count > 0:
                    agent_status.current_chat_count -= 1
                    agent_status.save(update_fields=['current_chat_count'])
                
                print(f"Unassigned agent {agent.username} from conversation {conversation.id}")
                
        except Exception as e:
            print(f"Error unassigning agent: {str(e)}")

    def get(self, request, conversation_id=None):
        if not conversation_id:
            return Response({"message": "Conversation ID is required"}, status=status.HTTP_400_BAD_REQUEST)

        messages = Message.objects.filter(conversation_id=conversation_id).order_by("created_at")
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)


