"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { errMsg, getPatients } from "@/services/api";
import { ErrorBox } from "@/components/ui";
import ReportButton from "@/components/ReportButton";

export default function Reports() {
  const [rows, setRows] = useState<any[]>([]);
  const [err, setErr] = useState("");
  useEffect(() => { getPatients().then(setRows).catch((e) => setErr(errMsg(e))); }, []);

  return (
    <>
      <h1>Reports</h1>
      <p className="sub">Generate a PDF screening report for any patient</p>
      <ErrorBox msg={err} />
      <div className="card">
        {rows.length === 0 ? <div className="empty">No patients yet.</div> : (
          <table>
            <thead><tr><th>ID</th><th>Name</th><th></th><th></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td>P{p.id}</td>
                  <td>{p.name ?? p.full_name ?? p.patient_name ?? "–"}</td>
                  <td><Link href={`/patients/${p.id}`}>Open record</Link></td>
                  <td><ReportButton patientId={p.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
