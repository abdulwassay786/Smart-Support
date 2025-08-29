import json
from channels.generic.websocket import AsyncWebsocketConsumer

class MessageConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.conversation_id = self.scope["url_route"]["kwargs"]["conversation_id"]
        self.room_group_name = f"conversation_{self.conversation_id}"

        # Join room group
        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        message = data["message"]

        # Broadcast message to group
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "chat_message",
                "message": message
            }
        )

    async def chat_message(self, event):
        await self.send(text_data=json.dumps({
            "type": "chat_message",
            "message": event["data"]
        }))
    
    async def conversation_update(self, event):
        """Handle conversation updates like conversation ended"""
        await self.send(text_data=json.dumps({
            "type": "conversation_update",
            "data": event["data"]
        }))

        

class AgentConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.agent_id = self.scope["url_route"]["kwargs"]["agent_id"]
        self.room_group_name = f"agent_{self.agent_id}"

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def new_conversation(self, event):
        """Notify agent about new assigned conversation"""
        await self.send(text_data=json.dumps({
            "event": "new_conversation",
            "business_id":event["business_id"],
            "conversation_id": event["conversation_id"],
            "visitor_id": event["visitor_id"],
            "message": event["message"],
        }))
    
    async def conversation_ended(self, event):
        print(event)
        """Notify agent about conversation being ended"""
        await self.send(text_data=json.dumps({
            "event": "conversation_ended",
            "business_id": event["business_id"],
            "conversation_id": event["conversation_id"],
            "visitor_id": event["visitor_id"],
            "message": event["message"],
            "update_type": event.get("update_type"),
            "timestamp": event.get("timestamp"),
        }))

