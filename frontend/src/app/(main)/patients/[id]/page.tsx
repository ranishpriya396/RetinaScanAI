"use client";
import { Fragment, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { addHistory, errMsg, fmtDate, getHistoryByPatient, getPatient, getPatientScreenings, pct } from "@/services/api";
import { DynamicForm, ErrorBox, GradeBadge } from "@/components/ui";
import { HISTORY_FIELDS, PATIENT_FIELDS } from "@/types";
import ReportButton from "@/components/ReportButton";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/context/roles";

export default function PatientDetail() {
  const { user } = useAuth();
  const role = user?.role;
  const { id } = useParams<{ id: string }>();
  const [patient, setPatient] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [scr, setScr] = useState<any[]>([]);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      setPatient(await getPatient(id));
    } catch (e) { setErr(errMsg(e)); }
    getHistoryByPatient(id).then(setHistory).catch(() => {});
    getPatientScreenings(id).then(setScr).catch(() => {});
  }, [id]);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <h1>Patient P{id}</h1>
      <p className="sub"><Link href="/patients">← All patients</Link></p>
      <ErrorBox msg={err} />

      <div className="two">
        <div className="card">
          <h2>Details</h2>
          {patient ? (
            <dl className="kv">
              {PATIENT_FIELDS.map((f) => (<Fragment key={f.name}><dt>{f.label}</dt><dd>{patient[f.name] ?? "–"}</dd></Fragment>))}
            </dl>
          ) : <div className="empty">Loading…</div>}
          <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
            {can(role, "screening:upload") && <Link className="btn" href={`/screenings/upload?patient=${id}`}>New screening</Link>}
            {can(role, "reports") && <ReportButton patientId={id} />}
          </div>
        </div>

        <div className="card">
          <h2>Medical history</h2>
          {history.length === 0 ? <div className="empty">No history recorded.</div> : (
            <table>
              <thead><tr>{HISTORY_FIELDS.map((f) => <th key={f.name}>{f.label}</th>)}</tr></thead>
              <tbody>{history.map((h, i) => <tr key={i}>{HISTORY_FIELDS.map((f) => <td key={f.name}>{h[f.name] ?? "–"}</td>)}</tr>)}</tbody>
            </table>
          )}
          {can(role, "history:add") && <h2 style={{ marginTop: 18 }}>Add history</h2>}
          {can(role, "history:add") && <DynamicForm
            fields={HISTORY_FIELDS}
            submitLabel="Save history"
            onSubmit={async (v) => {
              setErr("");
              try { await addHistory({ patient_id: Number(id), ...v }); await load(); } catch (e) { setErr(errMsg(e)); }
            }}
          />}
        </div>
      </div>

      <div className="card">
        <h2>Screenings</h2>
        {scr.length === 0 ? <div className="empty">No screenings yet.</div> : (
          <table>
            <thead><tr><th>ID</th><th>Result</th><th>Confidence</th><th>Referral</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {scr.map((s) => (
                <tr key={s.id}>
                  <td>#{s.id}</td><td><GradeBadge grade={s.grade} /></td><td>{pct(s.confidence)}</td>
                  <td>{s.referral ?? "–"}</td><td>{fmtDate(s.created_at || s.date || s.screening_date)}</td>
                  <td><Link href={`/screenings/${s.id}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
