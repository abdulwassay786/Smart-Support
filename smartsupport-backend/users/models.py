from django.db import models
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.utils import timezone
import uuid

class UserRole(models.TextChoices):
    SUPER_ADMIN = "super_admin", "Super Admin"
    BUSINESS_ADMIN = "business_admin", "Business Admin"
    SUPPORT_AGENT = "support_agent", "Support Agent"


class AgentStatusChoices(models.TextChoices):
    ONLINE = "online", "Online"
    OFFLINE = "offline", "Offline"
    AWAY = "away", "Away"
    BUSY = "busy", "Busy"
    BREAK = "break", "On Break"


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Business relationship - null for super admins
    business = models.ForeignKey(
        'core.Business',
        on_delete=models.CASCADE,
        related_name="users",
        null=True,  # Super admins don't belong to a business
        blank=True,
    )

    # Role and permissions
    role = models.CharField(
        max_length=20, choices=UserRole.choices, default=UserRole.SUPPORT_AGENT
    )

    # Profile fields
    phone_number = models.CharField(
        max_length=17,
        blank=True,
        validators=[
            RegexValidator(
                regex=r"^\+?1?\d{9,15}$",
                message="Phone number must be entered in format: '+999999999'. Up to 15 digits allowed.",
            )
        ],
    )

    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)

    # Status and activity
    is_active_agent = models.BooleanField(
        default=True,
        help_text="Designates whether this user should be treated as an active support agent.",
    )

    last_activity = models.DateTimeField(default=timezone.now)
    timezone = models.CharField(
        max_length=50,
        default="UTC",
        help_text="User's timezone for scheduling and notifications",
    )

    # Notification preferences
    email_notifications = models.BooleanField(
        default=True, help_text="Receive email notifications for new chats and messages"
    )

    desktop_notifications = models.BooleanField(
        default=True, help_text="Receive desktop push notifications"
    )

    sound_notifications = models.BooleanField(
        default=True, help_text="Play sound for new message notifications"
    )

    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "users_user"
        indexes = [
            models.Index(fields=["business", "role"]),
            models.Index(fields=["is_active", "is_active_agent"]),
            models.Index(fields=["last_activity"]),
        ]

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"

    @property
    def is_super_admin(self):
        return self.role == UserRole.SUPER_ADMIN

    @property
    def is_business_admin(self):
        return self.role == UserRole.BUSINESS_ADMIN

    @property
    def is_support_agent(self):
        return self.role == UserRole.SUPPORT_AGENT

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.username

    def update_last_activity(self):
        """Update the last activity timestamp"""
        self.last_activity = timezone.now()
        self.save(update_fields=["last_activity"])

    def clean(self):
        from django.core.exceptions import ValidationError

        # Super admins shouldn't have a business
        if self.role == UserRole.SUPER_ADMIN and self.business:
            raise ValidationError("Super admins cannot be assigned to a business.")

        # Non-super admins must have a business
        if self.role != UserRole.SUPER_ADMIN and not self.business:
            raise ValidationError(
                "Business admins and support agents must be assigned to a business."
            )


class AgentStatus(models.Model):
    agent = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="agent_status"
    )

    status = models.CharField(
        max_length=20,
        choices=AgentStatusChoices.choices,
        default=AgentStatusChoices.ONLINE,
    )

    status_message = models.CharField(
        max_length=255,
        blank=True,
        help_text="Custom status message visible to other agents",
    )

    max_concurrent_chats = models.PositiveIntegerField(
        default=3, help_text="Maximum number of concurrent chats this agent can handle"
    )

    current_chat_count = models.PositiveIntegerField(
        default=0, help_text="Current number of active chats"
    )

    auto_away_minutes = models.PositiveIntegerField(
        default=10,
        help_text="Minutes of inactivity before automatically setting to away",
    )

    last_status_change = models.DateTimeField(auto_now=True)
    last_seen = models.DateTimeField(default=timezone.now)

    class Meta:
        db_table = "users_agent_status"
        verbose_name = "Agent Status"
        verbose_name_plural = "Agent Statuses"
        indexes = [
            models.Index(fields=["last_seen"]),
        ]

    def __str__(self):
        return f"{self.agent.username} - {self.get_status_display()}"

    @property
    def is_available(self):
        """Check if agent is available for new chats"""
        return (
            self.status == AgentStatusChoices.ONLINE
            and self.current_chat_count < self.max_concurrent_chats
        )

    def update_last_seen(self):
        """Update the last seen timestamp"""
        self.last_seen = timezone.now()
        self.save(update_fields=["last_seen"])


class UserSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")

    # Session info
    session_key = models.CharField(max_length=255, db_index=True)
    ip_address = models.GenericIPAddressField()
    user_agent = models.TextField()

    # Device info
    device_type = models.CharField(
        max_length=20,
        choices=[
            ("desktop", "Desktop"),
            ("mobile", "Mobile"),
            ("tablet", "Tablet"),
            ("unknown", "Unknown"),
        ],
        default="unknown",
    )

    # Timestamps
    login_at = models.DateTimeField(auto_now_add=True)
    last_activity = models.DateTimeField(default=timezone.now)
    logout_at = models.DateTimeField(null=True, blank=True)

    is_active = models.BooleanField(default=True)

    class Meta:
        db_table = "users_user_session"
        indexes = [
            models.Index(fields=["user", "is_active"]),
            models.Index(fields=["session_key"]),
            models.Index(fields=["last_activity"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.device_type} ({self.login_at})"

    def end_session(self):
        self.logout_at = timezone.now()
        self.is_active = False
        self.save(update_fields=["logout_at", "is_active"])
