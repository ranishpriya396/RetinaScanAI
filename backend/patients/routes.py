from fastapi import APIRouter
from fastapi import HTTPException

from patients.schemas import (
    PatientCreate,
    PatientResponse
)

from patients.services import (
    create_patient,
    get_patients,
    get_patient_by_id
)

router = APIRouter()


@router.post(
    "/",
    response_model=PatientResponse
)
def add_patient(
    patient: PatientCreate
):

    return create_patient(
        patient
    )


@router.get(
    "/",
    response_model=list[PatientResponse]
)
def read_patients():

    return get_patients()


@router.get(
    "/{patient_id}",
    response_model=PatientResponse
)
def read_patient(
    patient_id: int
):

    patient = get_patient_by_id(
        patient_id
    )

    if not patient:

        raise HTTPException(
            status_code=404,
            detail="Patient not found"
        )

    return patient