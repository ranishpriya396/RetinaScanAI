def get_referral(
    grade_id
):

    if grade_id >= 2:

        return (
            "Urgent Referral Required"
        )

    return (
        "Routine Screening"
    )
