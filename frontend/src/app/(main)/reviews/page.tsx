"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { errMsg, fmtDate, getReviews, getScreenings, isUrgent, pct } from "@/services/api";
import { ErrorBox, GradeBadge } from "@/components/ui";
import { Screening } from "@/types";

export default function ReviewQueue() {
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    getScreenings().then(setScreenings).catch((e) => setErr(errMsg(e)));
    getReviews().then(setReviews).catch(() => {});
  }, []);

  const done = new Set(reviews.map((r) => r.screening_id));
  const pending = screenings
    .filter((s) => s.grade && !done.has(s.id))
    .sort((a, b) => Number(isUrgent(b)) - Number(isUrgent(a)) || b.id - a.id);

  return (
    <>
      <h1>Review Queue</h1>
      <p className="sub">AI-screened cases waiting for a doctor's decision – urgent cases first</p>
      <ErrorBox msg={err} />

      <div className="card">
        <h2>Awaiting review ({pending.length})</h2>
        {pending.length === 0 ? <div className="empty">All caught up 🎉</div> : (
          <table>
            <thead><tr><th>Priority</th><th>Screening</th><th>Patient</th><th>AI grade</th><th>Confidence</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {pending.map((s) => (
                <tr key={s.id}>
                  <td><span className={`badge ${isUrgent(s) ? "red" : "green"}`}>{isUrgent(s) ? "URGENT" : "Routine"}</span></td>
                  <td>#{s.id}</td>
                  <td><Link href={`/patients/${s.patient_id}`}>P{s.patient_id}</Link></td>
                  <td><GradeBadge grade={s.grade} /></td>
                  <td>{pct(s.confidence)}</td>
                  <td>{fmtDate(s.created_at)}</td>
                  <td><Link className="btn-link" href={`/screenings/${s.id}`}>Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h2>Completed reviews ({reviews.length})</h2>
        {reviews.length === 0 ? <div className="empty">No reviews yet.</div> : (
          <table>
            <thead><tr><th>Screening</th><th>Doctor</th><th>AI grade</th><th>Final grade</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>
              {[...reviews].reverse().map((r, i) => (
                <tr key={i}>
                  <td><Link href={`/screenings/${r.screening_id}`}>#{r.screening_id}</Link></td>
                  <td>{r.doctor_name}</td><td>{r.ai_grade}</td><td>{r.final_grade}</td><td>{r.status}</td><td>{r.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
