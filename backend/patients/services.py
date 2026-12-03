from database.connection import (
    SessionLocal
)

from database.models import (
    Patient
)


def create_patient(
    patient_data
):

    db = SessionLocal()

    patient = Patient(

        name=patient_data.name,

        age=patient_data.age,

        gender=patient_data.gender,

        phone=patient_data.phone
    )

    db.add(patient)

    db.commit()

    db.refresh(patient)

    db.close()

    return patient


def get_patients():

    db = SessionLocal()

    patients = db.query(
        Patient
    ).all()

    db.close()

    return patients


def get_patient_by_id(
    patient_id
):

    db = SessionLocal()

    patient = db.query(
        Patient
    ).filter(
        Patient.id == patient_id
    ).first()

    db.close()

    return patient
