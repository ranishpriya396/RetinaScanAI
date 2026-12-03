from typing import Optional

from pydantic import BaseModel


class ScreeningResponse(BaseModel):
    id: int
    patient_id: Optional[int] = None
    image_path: Optional[str] = None
    grade: Optional[str] = None
    confidence: Optional[float] = None
    referral: Optional[str] = None
    created_at: Optional[str] = None

    model_config = {"from_attributes": True}
