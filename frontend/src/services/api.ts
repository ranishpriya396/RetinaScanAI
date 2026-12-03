import axios from "axios";
import { GRADE_NAMES, Screening } from "@/types";

export const BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export const api = axios.create({ baseURL: BASE });

api.interceptors.request.use((cfg) => {
  if (typeof window !== "undefined") {
    const t = localStorage.getItem("drishti_token");
    if (t) cfg.headers.Authorization = `Bearer ${t}`;
  }
  return cfg;
});

/** Turn any axios/FastAPI error into a readable string. */
export function errMsg(e: any): string {
  const d = e?.response?.data;
  if (d?.detail) {
    if (typeof d.detail === "string") return d.detail;
    if (Array.isArray(d.detail))
      return d.detail.map((x: any) => `${(x.loc || []).slice(1).join(".")}: ${x.msg}`).join("; ");
  }
  if (d?.error) return String(d.error);
  if (e?.code === "ERR_NETWORK") return "Cannot reach backend. Is uvicorn running on " + BASE + " ?";
  return e?.message || "Something went wrong";
}

/** Convert a server file path (maybe Windows/absolute) into a URL served by FastAPI. */
export function fileUrl(p?: string | null): string {
  if (!p) return "";
  if (p.startsWith("http")) return p;
  let s = p.replace(/\\/g, "/");
  const i = s.toLowerCase().indexOf("uploads/");
  if (i >= 0) s = s.slice(i);
  s = s.replace(/^\.?\//, "");
  return `${BASE}/${s}`;
}

export function gradeNum(g: any): number | null {
  if (g === null || g === undefined || g === "") return null;
  if (typeof g === "number") return g;
  const s = String(g).trim().toLowerCase();
  if (/^\d$/.test(s)) return Number(s);
  if (s.includes("no dr") || s === "normal") return 0;
  if (s.includes("mild")) return 1;
  if (s.includes("moderate")) return 2;
  if (s.includes("severe")) return 3;
  if (s.includes("prolif")) return 4;
  return null;
}

export function gradeLabel(g: any): string {
  const n = gradeNum(g);
  if (n !== null && GRADE_NAMES[n]) return GRADE_NAMES[n];
  return g ? String(g) : "Pending";
}

export function pct(c: any): string {
  if (c === null || c === undefined || isNaN(Number(c))) return "–";
  const n = Number(c);
  return (n <= 1 ? n * 100 : n).toFixed(1) + "%";
}

export function pctNum(c: any): number {
  const n = Number(c);
  if (isNaN(n)) return 0;
  return n <= 1 ? n * 100 : n;
}

export function isUrgent(s: Screening): boolean {
  if (s.referral && /urgent/i.test(String(s.referral))) return true;
  const n = gradeNum(s.grade);
  return n !== null && n >= 2;
}

export function fmtDate(d?: string) {
  if (!d) return "–";
  const x = new Date(d.replace(" ", "T"));
  return isNaN(x.getTime()) ? d : x.toLocaleString();
}

export const list = (d: any): any[] => (Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : Array.isArray(d?.data) ? d.data : []);

/* ---------- API calls ---------- */
export async function loginApi(username: string, password: string) {
  try {
    const d = (await api.post("/auth/login", { username, password })).data;
    // backend returns null (HTTP 200) for wrong credentials
    if (!d || !d.access_token) throw new Error("Invalid username or password");
    return d;
  } catch (e: any) {
    if (e?.response?.status === 422) {
      const f = new URLSearchParams({ username, password });
      const d = (await api.post("/auth/login", f, { headers: { "Content-Type": "application/x-www-form-urlencoded" } })).data;
      if (!d || !d.access_token) throw new Error("Invalid username or password");
      return d;
    }
    throw e;
  }
}
export const registerApi = (username: string, password: string, role: string) =>
  api.post("/auth/register", { username, password, role }).then((r) => r.data);

export const getPatients = () => api.get("/patients/").then((r) => list(r.data));
export const getPatient = (id: number | string) => api.get(`/patients/${id}`).then((r) => r.data);
export const addPatient = (b: any) => api.post("/patients/", b).then((r) => r.data);

export const getHistoryByPatient = (id: number | string) => api.get(`/medical-history/patient/${id}`).then((r) => list(r.data));
export const addHistory = (b: any) => api.post("/medical-history/", b).then((r) => r.data);

const normS = (s: any) => (s && typeof s === "object" ? { ...s, created_at: s.created_at || s.upload_date || s.date } : s);
export const getScreenings = () => api.get("/screenings/history").then((r) => list(r.data).map(normS));
export const getPatientScreenings = (id: number | string) => api.get(`/screenings/patient/${id}`).then((r) => list(r.data).map(normS));
export const getScreening = (id: number | string) => api.get(`/screenings/detail/${id}`).then((r) => normS(r.data));
export const uploadScreening = (patientId: number | string, file: File) => {
  const f = new FormData();
  f.append("patient_id", String(patientId));
  f.append("file", file);
  return api.post("/screenings/upload", f).then((r) => r.data);
};
export const predictScreening = (id: number | string) => api.post(`/screenings/predict/${id}`).then((r) => r.data);
export const gradcam = (id: number | string) => api.get(`/screenings/gradcam/${id}`).then((r) => r.data);

export const getReviews = () => api.get("/doctors/reviews").then((r) => list(r.data));
export const addReview = (b: any) => api.post("/doctors/review", b).then((r) => r.data);

export const analyticsGrades = () => api.get("/screenings/analytics/grades").then((r) => r.data);
export const analyticsReferrals = () => api.get("/screenings/analytics/referrals").then((r) => r.data);

export const generateReport = (patientId: number | string) =>
  api.get(`/reports/generate/${patientId}`, { responseType: "blob" });

/** Normalise analytics payloads ({a:1,b:2} or [{name,value}]) into chart rows. */
export function toChart(d: any): { name: string; value: number }[] {
  if (!d) return [];
  if (Array.isArray(d))
    return d.map((x: any) => ({
      name: gradeLabelMaybe(x.name ?? x.grade ?? x.referral ?? x.label ?? x.key ?? "?"),
      value: Number(x.value ?? x.count ?? x.total ?? 0),
    }));
  return Object.entries(d)
    .filter(([, v]) => typeof v === "number")
    .map(([k, v]) => ({ name: gradeLabelMaybe(k), value: v as number }));
}
const gradeLabelMaybe = (k: any) => (/^\d$/.test(String(k)) ? gradeLabel(k) : String(k));
