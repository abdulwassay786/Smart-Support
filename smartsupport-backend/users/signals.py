# users/signals.py

from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import User, AgentStatus, UserRole

@receiver(post_save, sender=User)
def create_agent_status(sender, instance, created, **kwargs):
    if created and instance.role == UserRole.SUPPORT_AGENT:
        AgentStatus.objects.create(agent=instance)
