from fastapi import APIRouter

from patients.medical_schemas import (

    MedicalHistoryCreate,

    MedicalHistoryResponse
)

from patients.medical_services import (

    add_medical_history,

    get_medical_histories,

    get_history_by_patient
)

router = APIRouter()

@router.post(
    "/",
    response_model=MedicalHistoryResponse
)
def create_history(
    history: MedicalHistoryCreate
):

    return add_medical_history(
        history
    )

@router.get(
    "/",
    response_model=list[
        MedicalHistoryResponse
    ]
)
def read_histories():

    return get_medical_histories()

@router.get(
    "/patient/{patient_id}",
    response_model=list[
        MedicalHistoryResponse
    ]
)
def read_patient_history(
    patient_id: int
):

    return get_history_by_patient(
        patient_id
    )
