from database.connection import SessionLocal
from database.models import Screening


def save_screening(patient_id, image_path, created_at):
    db = SessionLocal()
    try:
        screening = Screening(
            patient_id=patient_id,
            image_path=image_path,
            created_at=created_at,
        )
        db.add(screening)
        db.commit()
        db.refresh(screening)
        return screening
    finally:
        db.close()


def get_screenings():
    db = SessionLocal()
    try:
        return db.query(Screening).order_by(Screening.id.desc()).all()
    finally:
        db.close()


def update_prediction(screening_id, result):
    db = SessionLocal()
    try:
        screening = db.query(Screening).filter(Screening.id == screening_id).first()
        if screening is None:
            return None
        screening.grade = result["grade"]
        screening.confidence = result["confidence"]
        screening.referral = result["referral"]
        db.commit()
        return screening
    finally:
        db.close()


def get_patient_screenings(patient_id):
    db = SessionLocal()
    try:
        return (
            db.query(Screening)
            .filter(Screening.patient_id == patient_id)
            .order_by(Screening.id.desc())
            .all()
        )
    finally:
        db.close()


def get_screening(screening_id):
    db = SessionLocal()
    try:
        return db.query(Screening).filter(Screening.id == screening_id).first()
    finally:
        db.close()
