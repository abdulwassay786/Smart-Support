from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import Business, BusinessSettings

@receiver(post_save, sender=Business)
def create_default_settings(sender, instance, created, **kwargs):
    if created:
        BusinessSettings.objects.create(
            business=instance,
            theme_color="#2c3e50",     # default theme color
            widget_position="bottom-right"  # default widget position
        )
