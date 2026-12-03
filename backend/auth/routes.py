from fastapi import APIRouter, HTTPException

from auth.schemas import LoginRequest, RegisterRequest
from auth.services import login_user, register_user

router = APIRouter()


@router.post("/register")
def register(data: RegisterRequest):
    try:
        return register_user(data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login")
def login(data: LoginRequest):
    result = login_user(data)
    if result is None:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return result
