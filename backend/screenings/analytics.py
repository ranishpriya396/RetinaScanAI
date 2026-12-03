from database.connection import (
    SessionLocal
)

from database.models import (
    Screening
)

def grade_statistics():

    db = SessionLocal()

    records = db.query(
        Screening
    ).all()

    stats = {

        "No DR": 0,

        "Mild": 0,

        "Moderate": 0,

        "Severe": 0,

        "Proliferative": 0
    }

    for item in records:

        if item.grade:

            stats[item.grade] += 1

    db.close()

    return stats

def referral_statistics():

    db = SessionLocal()

    records = db.query(
        Screening
    ).all()

    urgent = 0

    routine = 0

    for item in records:

        if item.referral:

            if "Urgent" in item.referral:

                urgent += 1

            else:

                routine += 1

    db.close()

    return {

        "urgent": urgent,

        "routine": routine
    }

