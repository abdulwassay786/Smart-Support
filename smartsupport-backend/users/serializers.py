from rest_framework import serializers
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth import authenticate
from .models import User, UserRole, AgentStatus


class UserSerializer(serializers.ModelSerializer):
    """Serializer for User CRUD operations"""
    password = serializers.CharField(write_only=True, required=False)
    password_confirm = serializers.CharField(write_only=True, required=False)
    full_name = serializers.ReadOnlyField()
    business_name = serializers.CharField(source='business.name', read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'username', 'email', 'password', 'password_confirm',
            'first_name', 'last_name', 'full_name', 'phone_number', 'avatar',
            'role', 'business', 'business_name', 'timezone',
            'email_notifications', 'desktop_notifications', 'sound_notifications',
            'is_active', 'is_active_agent', 'last_activity', 'created_at'
        ]
        read_only_fields = ['id', 'created_at', 'last_activity']
        extra_kwargs = {
            'email': {'required': True},
            'password': {'required': False},
        }
    
    def validate(self, attrs):
        # Password validation for create/update
        password = attrs.get('password')
        password_confirm = attrs.get('password_confirm')
        
        if password or password_confirm:
            if password != password_confirm:
                raise serializers.ValidationError("Password and password confirmation don't match.")
            
            # if password:
            #     validate_password(password)
        
        # Validate role-business relationship
        role = attrs.get('role', getattr(self.instance, 'role', None))
        business = attrs.get('business', getattr(self.instance, 'business', None))
        
        if role == UserRole.SUPER_ADMIN and business:
            raise serializers.ValidationError("Super admins cannot be assigned to a business.")
        
        if role != UserRole.SUPER_ADMIN and not business:
            raise serializers.ValidationError("Business admins and support agents must be assigned to a business.")
        
        return attrs
    
    def create(self, validated_data):
        password = validated_data.pop('password', None)
        validated_data.pop('password_confirm', None)
        
        if password:
            user = User.objects.create_user(password=password, **validated_data)
        else:
            user = User.objects.create(**validated_data)
        
        return user
    
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        validated_data.pop('password_confirm', None)
        
        if password:
            instance.set_password(password)
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        return instance


class LoginSerializer(serializers.Serializer):
    """Serializer for user login"""
    username = serializers.CharField()
    password = serializers.CharField(write_only=True)
    
    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')
        
        if username and password:
            user = authenticate(
                request=self.context.get('request'),
                username=username,
                password=password
            )
            
            if not user:
                raise serializers.ValidationError("Invalid credentials.")
            
            if not user.is_active:
                raise serializers.ValidationError("User account is disabled.")
            
            attrs['user'] = user
            return attrs
        
        raise serializers.ValidationError("Must include username and password.")




class AgentStatusSerializer(serializers.ModelSerializer):
    """Serializer for AgentStatus CRUD operations"""
    is_available = serializers.ReadOnlyField()
    
    class Meta:
        model = AgentStatus
        fields = [
            'status', 'status_message',
            'max_concurrent_chats', 'current_chat_count', 'auto_away_minutes',
            'last_status_change', 'last_seen', 'is_available'
        ]    
    def update(self, instance, validated_data):
        # Update last_seen when status is updated
        instance.update_last_seen()
        return super().update(instance, validated_data)


class AgentSerializer(serializers.ModelSerializer):
    business_name = serializers.CharField(source='business.name', read_only=True)

    # Nest agent_status
    agent_status = AgentStatusSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name",
            "phone_number", "avatar", "role", "is_active_agent","timezone",
            "email_notifications", "desktop_notifications", "sound_notifications",
            "created_at", "updated_at",
           "business_name", "agent_status"
        ]