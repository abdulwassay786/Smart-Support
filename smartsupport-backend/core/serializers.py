from rest_framework import serializers
from .models import Business, Visitor, BusinessSettings
import secrets





class BusinessSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = BusinessSettings
        fields = [
            "id",
            "business",
            "theme_color",
            "logo_url",
            "font_family",
            "widget_position",
        ]
        read_only_fields = ["id", "business"]




class BusinessSerializer(serializers.ModelSerializer):
    settings = BusinessSettingsSerializer(read_only=True)
    
    class Meta:
        model = Business
        fields = ['id', 'name', 'domain', 'email', 'phone','owner', 'widget_token', 'is_active', 'created_at', 'updated_at','settings']
        read_only_fields = ['id', 'created_at', 'updated_at', 'widget_token']
        extra_kwargs = {
            'name': {'required': True},
            'domain': {'required': True},
        }
    
    def create(self, validated_data):
        # Generate a unique widget token
        validated_data['widget_token'] = secrets.token_urlsafe(32)
        return super().create(validated_data)
    
    def validate_domain(self, value):
        if not value:
            raise serializers.ValidationError("Domain is required.")
        
        # Basic domain validation
        if '.' not in value:
            raise serializers.ValidationError("Please enter a valid domain.")
        
        return value.lower()
    


class VisitorSerializer(serializers.ModelSerializer):
    """Serializer for Visitor CRUD operations"""
    
    class Meta:
        model = Visitor
        fields = ['id', 'business', 'session_id', 'name', 'email', 'user_agent', 'ip_address', 'last_seen', 'created_at']
        read_only_fields = ['id', 'last_seen', 'created_at']
        extra_kwargs = {
            'business': {'required': True},
        }
    
    # def validate_email(self, value):
    #     if value:
    #         # Basic email validation
    #         import re
    #         email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    #         if not re.match(email_pattern, value):
    #             raise serializers.ValidationError("Please enter a valid email address.")
    #     return value
