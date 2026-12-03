// ====== EDIT HERE if your backend field names differ ======
// The forms are generated from these lists, so renaming a field name here
// is all you need to do to match your backend schemas.

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "textarea";
  options?: string[];
  required?: boolean;
};

// POST /patients
export const PATIENT_FIELDS: FieldDef[] = [
  { name: "name", label: "Full name", required: true },
  { name: "age", label: "Age", type: "number", required: true },
  { name: "gender", label: "Gender", type: "select", options: ["Female", "Male", "Other"], required: true },
  { name: "phone", label: "Phone", required: true },
];

// POST /medical-history  (patient_id is added automatically)
export const HISTORY_FIELDS: FieldDef[] = [
  { name: "diabetes_duration", label: "Diabetes duration (years)", type: "number", required: true },
  { name: "blood_sugar_level", label: "Blood sugar (e.g. 180 mg/dL)", required: true },
  { name: "hypertension", label: "Hypertension", type: "select", options: ["Yes", "No"], required: true },
  { name: "smoking_status", label: "Smoking", type: "select", options: ["No", "Yes", "Former"], required: true },
  { name: "notes", label: "Notes", type: "textarea", required: true },
];

export const GRADE_NAMES = ["No DR", "Mild", "Moderate", "Severe", "Proliferative"];

export type Patient = { id: number; [k: string]: any };
export type Screening = {
  id: number;
  patient_id?: number;
  image_path?: string;
  grade?: string | number | null;
  confidence?: number | null;
  referral?: string | null;
  created_at?: string;
  [k: string]: any;
};
