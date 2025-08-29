from django.urls import re_path
from . import consumers

websocket_urlpatterns = [
    re_path(r'ws/chat/(?P<conversation_id>[0-9A-Fa-f-]+)/$', consumers.MessageConsumer.as_asgi()),
    re_path(r'ws/agent/(?P<agent_id>[0-9A-Fa-f-]+)/$', consumers.AgentConsumer.as_asgi()
)

]   