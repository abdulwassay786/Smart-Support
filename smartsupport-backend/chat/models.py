from django.db import models
import uuid

class Conversation(models.Model):
    RATING_CHOICES = (
        (1, '1 - Very Poor'),
        (2, '2 - Poor'), 
        (3, '3 - Average'),
        (4, '4 - Good'),
        (5, '5 - Excellent'),
    )
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    business = models.ForeignKey('core.Business', on_delete=models.CASCADE, related_name='conversations')
    visitor = models.ForeignKey('core.Visitor', on_delete=models.CASCADE, related_name='conversations')
    agent = models.ForeignKey('users.User', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_conversations')
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    
    # Rating fields
    rating = models.IntegerField(
        choices=RATING_CHOICES,
        null=True,
        blank=True,
        help_text="Rating from 1 (Very Poor) to 5 (Excellent)"
    )
    rating_comment = models.TextField(
        blank=True, 
        null=True,
        max_length=1000,
        help_text="Optional feedback comment from the visitor"
    )
    rated_at = models.DateTimeField(
        null=True, 
        blank=True,
        help_text="When the conversation was rated"
    )

    class Meta:
        db_table = 'core_conversation'
        ordering = ['-started_at']

    @property
    def rating_display(self):
        """Return human-readable rating display"""
        if self.rating:
            return dict(self.RATING_CHOICES).get(self.rating)
        return None
    
    def can_be_rated(self):
        """Check if the conversation can be rated"""
        return not self.is_active and self.rating is None
    
    def is_rated(self):
        """Check if the conversation has been rated"""
        return self.rating is not None

    def __str__(self):
        return f"Conversation {self.id} (Business: {self.business.name})"


class Message(models.Model):
    SENDER_TYPE_CHOICES = (
        ('agent', 'Agent'),
        ('visitor', 'Visitor'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    sender_type = models.CharField(max_length=10, choices=SENDER_TYPE_CHOICES)
    sender_id = models.UUIDField(help_text="UUID of the agent or visitor who sent the message")
    text = models.TextField()
    sent_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)
    read_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'core_message'
        ordering = ['sent_at']

    def __str__(self):
        return f"{self.sender_type.capitalize()} Message in {self.conversation.id}"


