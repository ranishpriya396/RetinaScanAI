import os

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from database.connection import SessionLocal
from database.models import DoctorReview, MedicalHistory, Patient, Screening
from reports.pdf_generator import generate_pdf

router = APIRouter()

REPORT_DIR = "generated_reports"
os.makedirs(REPORT_DIR, exist_ok=True)


@router.get("/generate/{patient_id}")
def generate_report(patient_id: int):
    db = SessionLocal()
    try:
        patient = db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Patient not found")

        history = (
            db.query(MedicalHistory)
            .filter(MedicalHistory.patient_id == patient_id)
            .order_by(MedicalHistory.id.desc())
            .first()
        )

        # latest screening that the AI has already analysed
        screening = (
            db.query(Screening)
            .filter(Screening.patient_id == patient_id, Screening.grade.isnot(None))
            .order_by(Screening.id.desc())
            .first()
        )
        if not screening:
            raise HTTPException(
                status_code=404,
                detail="No analysed screening for this patient yet. Upload an image and run the AI first.",
            )

        review = (
            db.query(DoctorReview)
            .filter(DoctorReview.screening_id == screening.id)
            .order_by(DoctorReview.id.desc())
            .first()
        )

        heatmap = os.path.join("generated_heatmaps", f"heatmap_{screening.id}.png")
        out = os.path.join(REPORT_DIR, f"report_P{patient_id}.pdf")

        generate_pdf(
            patient, history, screening, review, out,
            heatmap_path=heatmap if os.path.exists(heatmap) else None,
        )
    finally:
        db.close()

    return FileResponse(
        out,
        media_type="application/pdf",
        filename=f"RetinaScan_report_P{patient_id}.pdf",
    )
