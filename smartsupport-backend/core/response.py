from rest_framework.response import Response
from rest_framework import status


def custom_response(status_code=status.HTTP_200_OK, message="Success", data=None, success=True):
    """
    Standardized API response format
    
    Args:
        status_code: HTTP status code
        message: Response message
        data: Response data
        success: Boolean indicating success/failure status
    
    Returns:
        DRF Response object with standardized format
    """
    response_data = {
        "status": success,
        "status_code": status_code,
        "message": message,
        "data": data
    }
    
    return Response(response_data, status=status_code)
