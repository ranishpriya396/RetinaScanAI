"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  addReview, errMsg, fileUrl, fmtDate, getReviews, getScreening, gradcam, gradeLabel, isUrgent, pct, pctNum, predictScreening,
} from "@/services/api";
import { ErrorBox, GradeBadge } from "@/components/ui";
import { GRADE_NAMES, Screening } from "@/types";
import ReportButton from "@/components/ReportButton";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/context/roles";

export default function ScreeningDetail() {
  const { user } = useAuth();
  const role = user?.role;
  const { id } = useParams<{ id: string }>();
  const [s, setS] = useState<Screening | null>(null);
  const [heat, setHeat] = useState("");
  const [reviews, setReviews] = useState<any[]>([]);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [rv, setRv] = useState({ doctor_name: "", final_grade: "", notes: "", status: "Confirmed" });

  const load = useCallback(async () => {
    try {
      const d = await getScreening(id);
      if (!d || d.error) throw new Error(d?.error || "Screening not found");
      setS(d);
    } catch (e) { setErr(errMsg(e)); }
    getReviews().then((r) => setReviews(r.filter((x) => String(x.screening_id) === String(id)))).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  async function rerun() {
    setBusy("predict"); setErr("");
    try { await predictScreening(id); await load(); } catch (e) { setErr(errMsg(e)); } finally { setBusy(""); }
  }
  async function makeHeat() {
    setBusy("heat"); setErr("");
    try {
      const r = await gradcam(id);
      if (r.error) throw new Error(r.error);
      setHeat(fileUrl(r.heatmap_path) + "?t=" + Date.now());
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(""); }
  }
  async function submitReview(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    try {
      await addReview({
        screening_id: Number(id),
        doctor_name: rv.doctor_name,
        final_grade: rv.final_grade || gradeLabel(s?.grade),
        notes: rv.notes || "No additional notes",
      });
      setRv({ ...rv, notes: "" });
      await load();
    } catch (e) { setErr(errMsg(e)); }
  }

  if (!s) return <><h1>Screening #{id}</h1><ErrorBox msg={err} />{!err && <div className="empty">Loading…</div>}</>;

  const predicted = s.grade !== null && s.grade !== undefined && s.grade !== "";
  const urgent = isUrgent(s);

  return (
    <>
      <h1>Screening #{s.id}</h1>
      <p className="sub">Patient <Link href={`/patients/${s.patient_id}`}>P{s.patient_id}</Link> · {fmtDate(s.created_at || s.date || s.screening_date)}</p>
      <ErrorBox msg={err} />

      {predicted ? (
        <div className={`banner ${urgent ? "red" : "green"}`}>
          {urgent ? "URGENT MEDICAL REFERRAL REQUIRED" : "ROUTINE RE-SCREEN RECOMMENDED"}
          <small>
            {urgent
              ? "Refer the patient to an ophthalmologist at the district hospital as soon as possible."
              : "No sight-threatening signs detected. Repeat screening in 12 months and keep blood sugar controlled."}
          </small>
        </div>
      ) : (
        <div className="banner gray">
          Not analysed yet
          <small>Run the AI model to get the DR grade and referral advice.</small>
        </div>
      )}

      <div className="two">
        <div className="card">
          <h2>Original fundus image</h2>
          <div className="imgbox">{s.image_path ? <img src={fileUrl(s.image_path)} alt="Fundus" /> : "No image"}</div>
        </div>
        {can(role, "heatmap") && <div className="card">
          <h2>Grad-CAM explanation</h2>
          <div className="imgbox">
            {heat ? <img src={heat} alt="Grad-CAM heatmap" /> : "Heatmap not generated yet"}
          </div>
          <div style={{ marginTop: 12 }}>
            <button className="btn" onClick={makeHeat} disabled={busy === "heat" || !predicted}>
              {busy === "heat" ? "Generating…" : heat ? "Regenerate heatmap" : "Generate heatmap"}
            </button>
          </div>
          <p className="sub" style={{ marginTop: 10, marginBottom: 0, fontSize: ".8rem" }}>
            Warm regions show the retinal areas that influenced the AI's decision most.
          </p>
        </div>}
      </div>

      <div className="two">
        <div className="card">
          <h2>AI result</h2>
          <dl className="kv">
            <dt>DR grade</dt><dd><GradeBadge grade={s.grade} /></dd>
            <dt>Confidence</dt>
            <dd>{pct(s.confidence)}<div className="bar"><i style={{ width: pctNum(s.confidence) + "%" }} /></div></dd>
            <dt>Referral</dt><dd>{s.referral ?? "–"}</dd>
          </dl>
          <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap" }}>
            {can(role, "screening:analyse") && <button className="btn light" onClick={rerun} disabled={busy === "predict"}>{busy === "predict" ? "Analysing…" : predicted ? "Re-run AI" : "Run AI analysis"}</button>}
            {can(role, "reports") && <ReportButton patientId={s.patient_id ?? ""} />}
            {!can(role, "review") && <span className="sub" style={{ margin: 0 }}>{reviews.length ? "Reviewed by a doctor" : "Awaiting doctor review"}</span>}
          </div>
        </div>

        {can(role, "review") && <div className="card">
          <h2>Doctor review</h2>
          {!predicted && <div className="alert error">Run the AI analysis first – the review compares the doctor's grade with the AI grade.</div>}
          <form onSubmit={submitReview} className="form-grid" style={predicted ? undefined : { opacity: 0.5, pointerEvents: "none" }}>
            <label><span>Doctor name</span><input className="input" required value={rv.doctor_name} onChange={(e) => setRv({ ...rv, doctor_name: e.target.value })} /></label>
            <label><span>Final grade</span>
              <select className="input" value={rv.final_grade} onChange={(e) => setRv({ ...rv, final_grade: e.target.value })}>
                <option value="">Same as AI</option>
                {GRADE_NAMES.map((g) => <option key={g}>{g}</option>)}
              </select>
            </label>
            <label className="span2"><span>Notes</span><textarea className="input" rows={3} value={rv.notes} onChange={(e) => setRv({ ...rv, notes: e.target.value })} /></label>
            <div className="span2"><button className="btn">Submit review</button></div>
          </form>
          {reviews.length > 0 && (
            <table style={{ marginTop: 14 }}>
              <thead><tr><th>Doctor</th><th>AI grade</th><th>Final</th><th>Status</th><th>Notes</th></tr></thead>
              <tbody>{reviews.map((r, i) => <tr key={i}><td>{r.doctor_name}</td><td>{r.ai_grade}</td><td>{r.final_grade}</td><td>{r.status}</td><td>{r.notes}</td></tr>)}</tbody>
            </table>
          )}
        </div>}
      </div>
    </>
  );
}
