from pydantic import BaseModel


class RegisterRequest(BaseModel):
    username: str
    password: str
    role: str = "doctor"


class LoginRequest(BaseModel):
    username: str
    password: str
