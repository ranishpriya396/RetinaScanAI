from pydantic import BaseModel


class DoctorReviewCreate(
    BaseModel
):

    screening_id: int

    doctor_name: str

    final_grade: str

    notes: str


class DoctorReviewResponse(
    BaseModel
):

    id: int

    screening_id: int

    doctor_name: str

    ai_grade: str

    final_grade: str

    notes: str

    status: str

    class Config:

        from_attributes = True
