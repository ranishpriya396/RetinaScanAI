from passlib.context import (CryptContext)
from jose import jwt
from datetime import datetime
from datetime import timedelta
pwd_context = CryptContext(

    schemes=["bcrypt"],

    deprecated="auto"
)

def hash_password(
    password
):

    return pwd_context.hash(
        password
    )
def verify_password(

    plain_password,

    hashed_password
):

    return pwd_context.verify(

        plain_password,

        hashed_password
    )

SECRET_KEY = (
    "drishti-ai-secret"
)

ALGORITHM = "HS256"

def create_token(

    username,

    role
):

    expire = (

        datetime.utcnow()

        + timedelta(hours=24)
    )

    payload = {

        "sub": username,

        "role": role,

        "exp": expire
    }

    return jwt.encode(

        payload,

        SECRET_KEY,

        algorithm=ALGORITHM
    )
