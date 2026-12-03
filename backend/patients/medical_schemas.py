from pydantic import BaseModel


class MedicalHistoryCreate(
    BaseModel
):

    patient_id: int

    diabetes_duration: int

    blood_sugar_level: str

    hypertension: str

    smoking_status: str

    notes: str


class MedicalHistoryResponse(
    BaseModel
):

    id: int

    patient_id: int

    diabetes_duration: int

    blood_sugar_level: str

    hypertension: str

    smoking_status: str

    notes: str

    class Config:

        from_attributes = True