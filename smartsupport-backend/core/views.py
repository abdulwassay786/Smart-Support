from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from django.utils import timezone
from django.db import IntegrityError
from .models import Business, Visitor, BusinessSettings
from .serializers import (
    BusinessSerializer,
    VisitorSerializer,
    BusinessSettingsSerializer,
)
from .response import custom_response
import uuid


class BusinessViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_super_admin:
            # Super admins can see all businesses
            return Business.objects.all()
        elif user.is_business_admin:
            # Business admins can only see their own business
            return (
                Business.objects.filter(id=user.business.id)
                if user.business
                else Business.objects.none()
            )
        else:
            # Support agents can only see their business
            return (
                Business.objects.filter(id=user.business.id)
                if user.business
                else Business.objects.none()
            )

    def list(self, request, *args, **kwargs):
        """List businesses with custom response"""
        queryset = self.filter_queryset(self.get_queryset())
        serializer = self.get_serializer(queryset, many=True)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Businesses retrieved successfully",
            data=serializer.data,
            success=True,
        )

    def retrieve(self, request, *args, **kwargs):
        """Retrieve business with custom response"""
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Business retrieved successfully",
            data=serializer.data,
            success=True,
        )

    def create(self, request, *args, **kwargs):
        """Create business with custom response"""
        user = self.request.user

        # Only super admins can create businesses
        if not user.is_super_admin:
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied. Only super admins can create businesses.",
                data=None,
                success=False,
            )

        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return custom_response(
                status_code=status.HTTP_201_CREATED,
                message="Business created successfully",
                data=serializer.data,
                success=True,
            )

        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Validation failed",
            data=serializer.errors,
            success=False,
        )

    def update(self, request, *args, **kwargs):
        """Update business with custom response"""
        partial = kwargs.pop("partial", False)
        user = self.request.user
        instance = self.get_object()

        # Super admins can update any business, business admins can update their own
        if not (
            user.is_super_admin
            or (user.is_business_admin and instance == user.business)
        ):
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied.",
                data=None,
                success=False,
            )

        serializer = self.get_serializer(instance, data=request.data, partial=partial)

        if serializer.is_valid():
            serializer.save()
            return custom_response(
                status_code=status.HTTP_200_OK,
                message="Business updated successfully",
                data=serializer.data,
                success=True,
            )

        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Validation failed",
            data=serializer.errors,
            success=False,
        )

    def partial_update(self, request, *args, **kwargs):
        """Partial update business with custom response"""
        kwargs["partial"] = True
        return self.update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        """Delete business with custom response"""
        user = self.request.user
        instance = self.get_object()

        # Only super admins can delete businesses
        if not user.is_super_admin:
            return custom_response(
                status_code=status.HTTP_403_FORBIDDEN,
                message="Permission denied. Only super admins can delete businesses.",
                data=None,
                success=False,
            )

        # Check if business has users
        if instance.users.exists():
            return custom_response(
                status_code=status.HTTP_400_BAD_REQUEST,
                message="Cannot delete business with existing users.",
                data=None,
                success=False,
            )

        instance.delete()
        return custom_response(
            status_code=status.HTTP_200_OK,
            message="Business deleted successfully",
            data=None,
            success=True,
        )


class BusinessSettingViewSet(viewsets.ModelViewSet):
    serializer_class = BusinessSettingsSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Each user has only one business, so return the settings for that business
        if not hasattr(self.request.user, "business") or self.request.user.business is None:
            return BusinessSettings.objects.none()
        return BusinessSettings.objects.filter(business=self.request.user.business)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return custom_response(data=serializer.data)

    def retrieve(self, request, pk=None, *args, **kwargs):
        try:
            instance = self.get_queryset().get(pk=pk)
        except BusinessSettings.DoesNotExist:
            return custom_response(
                status.HTTP_404_NOT_FOUND, "Settings not found", success=False
            )
        serializer = self.get_serializer(instance)
        return custom_response(data=serializer.data)


    def update(self, request, pk=None, *args, **kwargs):
        instance = self.get_queryset().first()
        if not instance:
            return custom_response(
                status.HTTP_404_NOT_FOUND, "Settings not found", success=False
            )
        partial = kwargs.pop("partial", True)  # allow PATCH
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        if serializer.is_valid():
            serializer.save()
            return custom_response(
                status.HTTP_200_OK, "Settings updated", serializer.data
            )
        return custom_response(
            status.HTTP_400_BAD_REQUEST,
            "Validation failed",
            serializer.errors,
            success=False,
        )

    def destroy(self, request, pk=None, *args, **kwargs):
        try:
            instance = self.get_queryset().get(pk=pk)
        except BusinessSettings.DoesNotExist:
            return custom_response(
                status.HTTP_404_NOT_FOUND, "Settings not found", success=False
            )

        instance.delete()
        return custom_response(status.HTTP_204_NO_CONTENT, "Settings deleted")


class VisitorsViewSet(viewsets.ModelViewSet):
    serializer_class = VisitorSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        user = self.request.user

        if user.is_super_admin:
            # Super admins can see all businesses
            return Visitor.objects.all()
        elif user.is_business_admin:
            # Business admins can only see their own business
            return (
                Visitor.objects.filter(id=user.business.id)
                if user.business
                else Business.objects.none()
            )
        else:
            # Support agents can only see their business
            return (
                Visitor.objects.filter(id=user.business.id)
                if user.business
                else Business.objects.none()
            )

    def create(self, request, *args, **kwargs):
        print(request.data)
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return custom_response(
                status_code=status.HTTP_201_CREATED,
                message="Visitor created successfully",
                data=serializer.data,
                success=True,
            )

        return custom_response(
            status_code=status.HTTP_400_BAD_REQUEST,
            message="Validation failed",
            data=serializer.errors,
            success=False,
        )
