import os

from reports.pdf_generator import (
    generate_pdf
)

def build_report(

    patient,

    history,

    screening,

    review
):

    filename = (
        f"report_{patient.id}.pdf"
    )

    output_path = os.path.join(

        "generated_reports",

        filename
    )

    generate_pdf(

        patient,

        history,

        screening,

        review,

        output_path
    )

    return output_path

