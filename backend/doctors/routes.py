from fastapi import APIRouter

from doctors.schemas import (

    DoctorReviewCreate,

    DoctorReviewResponse
)

from doctors.services import (

    save_review,

    get_reviews
)

router = APIRouter()

@router.post(
    "/review",
    response_model=
    DoctorReviewResponse
)
def review_screening(
    review:
    DoctorReviewCreate
):

    return save_review(
        review
    )
@router.get(
    "/reviews",
    response_model=list[
        DoctorReviewResponse
    ]
)
def read_reviews():

    return get_reviews()

