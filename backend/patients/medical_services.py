from database.connection import (
    SessionLocal
)

from database.models import (
    MedicalHistory
)


def add_medical_history(
    data
):

    db = SessionLocal()

    history = MedicalHistory(

        patient_id=data.patient_id,

        diabetes_duration=data.diabetes_duration,

        blood_sugar_level=data.blood_sugar_level,

        hypertension=data.hypertension,

        smoking_status=data.smoking_status,

        notes=data.notes
    )

    db.add(history)

    db.commit()

    db.refresh(history)

    db.close()

    return history
def get_medical_histories():

    db = SessionLocal()

    records = db.query(
        MedicalHistory
    ).all()

    db.close()

    return records

def get_history_by_patient(
    patient_id
):

    db = SessionLocal()

    history = db.query(
        MedicalHistory
    ).filter(

        MedicalHistory.patient_id
        == patient_id

    ).all()

    db.close()

    return history