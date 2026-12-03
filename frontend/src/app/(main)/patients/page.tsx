"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { addPatient, errMsg, getPatients } from "@/services/api";
import { DynamicForm, ErrorBox } from "@/components/ui";
import { PATIENT_FIELDS } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { can } from "@/context/roles";

export default function PatientsPage() {
  const { user } = useAuth();
  const canAdd = can(user?.role, "patient:add");
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");

  const load = () => getPatients().then(setRows).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, []);

  const filtered = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  const cols = PATIENT_FIELDS.map((f) => f.name);

  return (
    <>
      <h1>Patients</h1>
      <p className="sub">Register patients and open their records</p>
      <ErrorBox msg={err} />

      <div className="card" style={{ display: "flex", gap: 12 }}>
        <input className="input" placeholder="Search patients…" value={q} onChange={(e) => setQ(e.target.value)} />
        {canAdd && <button className="btn" onClick={() => setShow(!show)}>{show ? "Close" : "+ Add Patient"}</button>}
      </div>

      {show && canAdd && (
        <div className="card">
          <h2>New patient</h2>
          <DynamicForm
            fields={PATIENT_FIELDS}
            submitLabel="Add patient"
            onSubmit={async (v) => {
              setErr("");
              try { await addPatient(v); setShow(false); await load(); } catch (e) { setErr(errMsg(e)); }
            }}
          />
        </div>
      )}

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty">No patients found.</div>
        ) : (
          <table>
            <thead><tr><th>ID</th>{PATIENT_FIELDS.map((f) => <th key={f.name}>{f.label}</th>)}<th></th></tr></thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td>P{p.id}</td>
                  {cols.map((c) => <td key={c}>{p[c] ?? "–"}</td>)}
                  <td><Link href={`/patients/${p.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
