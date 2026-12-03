from sqlalchemy import Column
from sqlalchemy import Integer
from sqlalchemy import String
from sqlalchemy import ForeignKey
from sqlalchemy.orm import relationship
from database.base import Base
from sqlalchemy import Float
from sqlalchemy import DateTime
from datetime import datetime

class Patient(Base):

    __tablename__ = "patients"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    name = Column(
        String,
        nullable=False
    )

    age = Column(
        Integer,
        nullable=False
    )

    gender = Column(
        String,
        nullable=False
    )

    phone = Column(
        String,
        nullable=False
    )

class MedicalHistory(Base):

    __tablename__ = "medical_history"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    patient_id = Column(
        Integer,
        ForeignKey("patients.id")
    )

    diabetes_duration = Column(
        Integer
    )

    blood_sugar_level = Column(
        String
    )

    hypertension = Column(
        String
    )

    smoking_status = Column(
        String
    )

    notes = Column(
        String
    )
class Screening(Base):

    __tablename__ = "screenings"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    patient_id = Column(
        Integer
    )

    image_path = Column(
        String
    )

    grade = Column(
        String
    )

    confidence = Column(
        Float
    )

    referral = Column(
        String
    )

    created_at = Column(
        String
    )

class DoctorReview(Base):

    __tablename__ = "doctor_reviews"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    screening_id = Column(
        Integer
    )

    doctor_name = Column(
        String
    )

    ai_grade = Column(
        String
    )

    final_grade = Column(
        String
    )

    notes = Column(
        String
    )

    status = Column(
        String
    )  
class Heatmap(Base):

    __tablename__ = "heatmaps"

    id = Column(
        Integer,
        primary_key=True
    )

    screening_id = Column(
        Integer
    )

    image_path = Column(
        String
    )
class User(Base):

    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    username = Column(
        String,
        unique=True
    )

    password = Column(
        String
    )

    role = Column(
        String
    )
