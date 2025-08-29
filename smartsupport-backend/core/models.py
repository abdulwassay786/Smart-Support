from django.db import models
import uuid
from users.models import User

class Business(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=255)
    domain = models.CharField(max_length=255)
    email = models.EmailField(blank=True, null=True)
    phone = models.CharField(max_length=20, blank=True)
    owner = models.OneToOneField(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="owned_business")
    widget_token = models.CharField(max_length=64, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'core_business'
        ordering = ['-created_at']
    
    def __str__(self):
        return self.name
    

class BusinessSettings(models.Model):
    business = models.OneToOneField(Business, on_delete=models.CASCADE, related_name="settings")
    theme_color = models.CharField(max_length=128, default="#2c3e50")
    logo_url = models.URLField(blank=True, null=True)
    font_family = models.CharField(max_length=128, default="Arial")
    widget_position = models.CharField(max_length=128, default="bottom-right")

    class Meta:
        db_table = 'core_business_settings'


class Visitor(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey(Business, on_delete=models.CASCADE, related_name='visitors')
    session_id = models.CharField(max_length=255, blank=True, null=True, help_text="Session ID for anonymous tracking")
    name = models.CharField(max_length=255, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    user_agent = models.ForeignKey(User,on_delete=models.SET_NULL, null=True, blank=True, related_name='visitor_agent')
    ip_address = models.GenericIPAddressField(blank=True, null=True)
    last_seen = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'core_visitor'
        ordering = ['-last_seen']
        unique_together = ['business', 'session_id']  # Ensure unique session per business
    
    def __str__(self):
        if self.name:
            return f"{self.name} ({self.business.name})"
        return f"Anonymous Visitor ({self.business.name}) - {self.session_id[:8]}..."

