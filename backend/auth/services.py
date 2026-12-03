from auth.security import create_token, hash_password, verify_password
from database.connection import SessionLocal
from database.models import User

VALID_ROLES = {"admin", "doctor", "technician", "patient"}


def register_user(data):
    """Returns the new user dict, or raises ValueError with a readable message."""
    role = (data.role or "doctor").lower()
    if role not in VALID_ROLES:
        raise ValueError(f"Role must be one of: {', '.join(sorted(VALID_ROLES))}")

    db = SessionLocal()
    try:
        if db.query(User).filter(User.username == data.username).first():
            raise ValueError("Username already exists")
        user = User(
            username=data.username,
            password=hash_password(data.password),
            role=role,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        return {"id": user.id, "username": user.username, "role": user.role}
    finally:
        db.close()


def login_user(data):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.username == data.username).first()
        if not user or not verify_password(data.password, user.password):
            return None
        return {
            "access_token": create_token(user.username, user.role),
            "role": user.role,
            "username": user.username,
        }
    finally:
        db.close()
