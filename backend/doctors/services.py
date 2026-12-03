from database.connection import (
    SessionLocal
)

from database.models import (

    DoctorReview,

    Screening
)
def save_review(
    data
):

    db = SessionLocal()

    screening = db.query(
        Screening
    ).filter(
        Screening.id
        == data.screening_id
    ).first()

    review = DoctorReview(

        screening_id=
        data.screening_id,

        doctor_name=
        data.doctor_name,

        ai_grade=
        screening.grade,

        final_grade=
        data.final_grade,

        notes=
        data.notes,

        status=
        "Approved"
    )

    db.add(review)

    db.commit()

    db.refresh(review)

    db.close()

    return review

def get_reviews():

    db = SessionLocal()

    records = db.query(
        DoctorReview
    ).all()

    db.close()

    return records

