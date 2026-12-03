import os
import shutil
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from ai_engine.classification.predict import predict_retina
from ai_engine.gradcam.gradcam import generate_gradcam
from screenings.analytics import grade_statistics, referral_statistics
from screenings.schemas import ScreeningResponse
from screenings.services import (
    get_patient_screenings,
    get_screening,
    get_screenings,
    save_screening,
    update_prediction,
)

router = APIRouter()

UPLOAD_DIR = "uploads"
HEATMAP_DIR = "generated_heatmaps"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(HEATMAP_DIR, exist_ok=True)

ALLOWED_EXT = {".jpg", ".jpeg", ".png"}


@router.post("/upload")
async def upload_retina(patient_id: int = Form(...), file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(status_code=400, detail="Only JPG and PNG images are allowed")

    patient_folder = os.path.join(UPLOAD_DIR, f"P{patient_id}")
    os.makedirs(patient_folder, exist_ok=True)

    # unique, safe filename (no path tricks, no overwriting older visits)
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    safe_name = f"{stamp}_{os.path.basename(file.filename)}"
    file_path = os.path.join(patient_folder, safe_name)

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # store with forward slashes so the browser URL works on Windows too
    db_path = file_path.replace("\\", "/")

    screening = save_screening(
        patient_id, db_path, datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    )

    return {
        "message": "Retina image uploaded",
        "screening_id": screening.id,
        "path": db_path,
    }


@router.get("/history", response_model=list[ScreeningResponse])
def history():
    return get_screenings()


@router.post("/predict/{screening_id}")
def predict_screening(screening_id: int):
    record = get_screening(screening_id)
    if not record:
        raise HTTPException(status_code=404, detail="Screening not found")

    try:
        result = predict_retina(record.image_path)
    except Exception as e:  # model/image problems -> readable error in the UI
        raise HTTPException(status_code=500, detail=f"Prediction failed: {e}")

    update_prediction(screening_id, result)
    return result


@router.get("/patient/{patient_id}", response_model=list[ScreeningResponse])
def patient_history(patient_id: int):
    return get_patient_screenings(patient_id)


@router.get("/detail/{screening_id}", response_model=ScreeningResponse)
def screening_detail(screening_id: int):
    record = get_screening(screening_id)
    if not record:
        raise HTTPException(status_code=404, detail="Screening not found")
    return record


@router.get("/analytics/grades")
def analytics_grades():
    return grade_statistics()


@router.get("/analytics/referrals")
def analytics_referrals():
    return referral_statistics()


@router.get("/gradcam/{screening_id}")
def create_heatmap(screening_id: int):
    screening = get_screening(screening_id)
    if not screening:
        raise HTTPException(status_code=404, detail="Screening not found")

    try:
        output = generate_gradcam(screening.image_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Grad-CAM failed: {e}")

    # gradcam.py always writes heatmap.png -> keep one file per screening
    per_screening = os.path.join(HEATMAP_DIR, f"heatmap_{screening_id}.png")
    try:
        shutil.copyfile(output, per_screening)
        output = per_screening
    except OSError:
        pass

    return {"heatmap_path": output.replace("\\", "/")}
