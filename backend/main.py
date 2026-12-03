import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Database
from database.base import Base
from database.connection import engine

import database.models  # noqa: F401  (registers all tables)

# Routers
from patients.routes import router as patient_router
from patients.medical_routes import router as medical_router
from screenings.routes import router as screening_router
from doctors.routes import router as doctor_router
from reports.report_routes import router as report_router
from auth.routes import router as auth_router

# Folders that must exist before mounting
for folder in ("uploads", "generated_heatmaps", "generated_reports"):
    os.makedirs(folder, exist_ok=True)

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="RetinaScan AI",
    description="AI Powered Diabetic Retinopathy Screening System",
    version="1.0.0",
)

# CORS - frontend runs on port 3000
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve retina images and Grad-CAM heatmaps to the frontend
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount(
    "/generated_heatmaps",
    StaticFiles(directory="generated_heatmaps"),
    name="heatmaps",
)


@app.get("/")
def root():
    return {"project": "RetinaScan AI", "version": "1.0.0", "status": "Running"}


@app.get("/health")
def health():
    return {"status": "Healthy"}


app.include_router(auth_router, prefix="/auth", tags=["Authentication"])
app.include_router(patient_router, prefix="/patients", tags=["Patients"])
app.include_router(medical_router, prefix="/medical-history", tags=["Medical History"])
app.include_router(screening_router, prefix="/screenings", tags=["Screenings"])
app.include_router(doctor_router, prefix="/doctors", tags=["Doctors"])
app.include_router(report_router, prefix="/reports", tags=["Reports"])
