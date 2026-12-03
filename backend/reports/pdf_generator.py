import os

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    Image as RLImage,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

TEAL = colors.HexColor("#0f766e")


def _val(obj, name, default="-"):
    if obj is None:
        return default
    v = getattr(obj, name, None)
    return default if v is None or v == "" else v


def _image(path, max_w=8 * cm, max_h=8 * cm):
    """Return a reportlab Image scaled to fit, or None if the file is missing."""
    if not path or not os.path.exists(path):
        return None
    try:
        from PIL import Image as PILImage

        with PILImage.open(path) as im:
            w, h = im.size
        scale = min(max_w / w, max_h / h)
        return RLImage(path, width=w * scale, height=h * scale)
    except Exception:
        return None


def generate_pdf(patient, history, screening, review, output_path, heatmap_path=None):
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("h1", parent=styles["Title"], textColor=TEAL, fontSize=22)
    h2 = ParagraphStyle("h2", parent=styles["Heading2"], textColor=TEAL, spaceBefore=12)
    body = styles["BodyText"]
    small = ParagraphStyle("small", parent=body, fontSize=8, textColor=colors.grey)

    def kv_table(rows):
        t = Table(rows, colWidths=[5 * cm, 11 * cm])
        t.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 10),
                    ("GRID", (0, 0), (-1, -1), 0.25, colors.lightgrey),
                    ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ]
            )
        )
        return t

    doc = SimpleDocTemplate(
        output_path, pagesize=A4, leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=1.8 * cm, bottomMargin=1.8 * cm,
    )
    story = [Paragraph("RetinaScan AI - Retinal Screening Report", h1)]

    story += [
        Paragraph("Patient details", h2),
        kv_table(
            [
                ["Patient ID", f"P{_val(patient, 'id')}"],
                ["Name", _val(patient, "name")],
                ["Age", _val(patient, "age")],
                ["Gender", _val(patient, "gender")],
                ["Phone", _val(patient, "phone")],
            ]
        ),
        Paragraph("Medical history", h2),
    ]
    if history is None:
        story.append(Paragraph("No medical history recorded.", body))
    else:
        story.append(
            kv_table(
                [
                    ["Diabetes duration", f"{_val(history, 'diabetes_duration')} years"],
                    ["Blood sugar", _val(history, "blood_sugar_level")],
                    ["Hypertension", _val(history, "hypertension")],
                    ["Smoking", _val(history, "smoking_status")],
                    ["Notes", Paragraph(str(_val(history, "notes")), body)],
                ]
            )
        )

    grade = _val(screening, "grade")
    conf = _val(screening, "confidence", None)
    referral = str(_val(screening, "referral"))
    urgent = "urgent" in referral.lower()
    story += [
        Paragraph("AI screening result", h2),
        kv_table(
            [
                ["Screening ID", f"#{_val(screening, 'id')}"],
                ["Date", _val(screening, "created_at")],
                ["DR grade", grade],
                ["Confidence", f"{conf}%" if conf is not None else "-"],
            ]
        ),
        Spacer(1, 8),
    ]
    banner = Table([[referral]], colWidths=[16 * cm])
    banner.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#dc2626" if urgent else "#16a34a")),
                ("TEXTCOLOR", (0, 0), (-1, -1), colors.white),
                ("FONTNAME", (0, 0), (-1, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 12),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 8),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story += [banner, Spacer(1, 10)]

    retina = _image(_val(screening, "image_path", None))
    heat = _image(heatmap_path)
    if retina or heat:
        cells = [[retina or "", heat or ""], ["Retina image", "Grad-CAM heatmap"]]
        t = Table(cells, colWidths=[8.5 * cm, 8.5 * cm])
        t.setStyle(
            TableStyle(
                [
                    ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                    ("FONTSIZE", (0, 1), (-1, 1), 9),
                    ("TEXTCOLOR", (0, 1), (-1, 1), colors.grey),
                ]
            )
        )
        story.append(t)

    story.append(Paragraph("Doctor review", h2))
    if review is None:
        story.append(Paragraph("Pending - not yet reviewed by a doctor.", body))
    else:
        story.append(
            kv_table(
                [
                    ["Doctor", _val(review, "doctor_name")],
                    ["AI grade", _val(review, "ai_grade")],
                    ["Final grade", _val(review, "final_grade")],
                    ["Status", _val(review, "status")],
                    ["Notes", Paragraph(str(_val(review, "notes")), body)],
                ]
            )
        )

    story += [
        Spacer(1, 18),
        Paragraph(
            "This report is generated by an AI-assisted screening tool and does not replace "
            "a clinical diagnosis. Please consult an ophthalmologist for confirmation.",
            small,
        ),
    ]
    doc.build(story)
    return output_path
