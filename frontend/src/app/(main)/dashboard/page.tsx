"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getPatients, getReviews, getScreenings, isUrgent, fmtDate, pct } from "@/services/api";
import { GradeBadge, Stat } from "@/components/ui";
import { Screening } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABEL, can, normRole } from "@/context/roles";

export default function Dashboard() {
  const { user } = useAuth();
  const role = normRole(user?.role);
  const [patients, setPatients] = useState<any[]>([]);
  const [screenings, setScreenings] = useState<Screening[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    Promise.allSettled([getPatients(), getScreenings(), getReviews()]).then(([p, s, r]) => {
      if (p.status === "fulfilled") setPatients(p.value);
      if (s.status === "fulfilled") setScreenings(s.value);
      if (r.status === "fulfilled") setReviews(r.value);
      if (p.status === "rejected" && s.status === "rejected") setOffline(true);
    });
  }, []);

  const reviewed = new Set(reviews.map((r) => r.screening_id));
  const analysed = screenings.filter((s) => s.grade);
  const pending = analysed.filter((s) => !reviewed.has(s.id));
  const urgent = analysed.filter(isUrgent);
  const urgentPending = pending.filter(isUrgent);
  const recent = [...screenings].sort((a, b) => b.id - a.id).slice(0, 8);

  return (
    <>
      <h1>{ROLE_LABEL[role]} Dashboard</h1>
      <p className="sub">Welcome, {user?.username}</p>
      {offline && <div className="alert error">Backend not reachable. Start it with <code>uvicorn main:app --reload</code>.</div>}

      {role === "technician" && (
        <>
          <div className="grid">
            <Stat label="Patients registered" value={patients.length} />
            <Stat label="Images uploaded" value={screenings.length} />
            <Stat label="Waiting for AI analysis" value={screenings.length - analysed.length} />
            <Stat label="Urgent referrals" value={urgent.length} tone="danger" />
          </div>
          <div className="card">
            <h2>Quick actions</h2>
            <div className="actions">
              <Link className="btn-link" href="/patients">+ Register patient</Link>
              <Link className="btn-link light" href="/screenings/upload">Upload retina image</Link>
            </div>
          </div>
        </>
      )}

      {role === "doctor" && (
        <>
          <div className="grid">
            <Stat label="Cases awaiting review" value={pending.length} />
            <Stat label="Urgent & unreviewed" value={urgentPending.length} tone="danger" />
            <Stat label="Reviewed by doctors" value={reviews.length} />
            <Stat label="Total patients" value={patients.length} />
          </div>
          <div className="card">
            <h2>Quick actions</h2>
            <div className="actions">
              <Link className="btn-link" href="/reviews">Open review queue ({pending.length})</Link>
              <Link className="btn-link light" href="/analytics">View analytics</Link>
            </div>
          </div>
        </>
      )}

      {role === "admin" && (
        <>
          <div className="grid">
            <Stat label="Total Patients" value={patients.length} />
            <Stat label="Total Screenings" value={screenings.length} />
            <Stat label="Urgent Cases" value={urgent.length} tone="danger" />
            <Stat label="Awaiting Review" value={pending.length} />
            <Stat label="Doctor Reviews" value={reviews.length} />
          </div>
          <div className="card">
            <h2>Quick actions</h2>
            <div className="actions">
              <Link className="btn-link" href="/patients">Patients</Link>
              <Link className="btn-link light" href="/screenings/upload">New screening</Link>
              <Link className="btn-link light" href="/reviews">Review queue</Link>
              <Link className="btn-link light" href="/analytics">Analytics</Link>
            </div>
          </div>
        </>
      )}

      <div className="card">
        <h2>Recent screenings</h2>
        {recent.length === 0 ? (
          <div className="empty">No screenings yet.</div>
        ) : (
          <table>
            <thead><tr><th>ID</th><th>Patient</th><th>Result</th><th>Confidence</th><th>Referral</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {recent.map((s) => (
                <tr key={s.id}>
                  <td>#{s.id}</td>
                  <td>P{s.patient_id}</td>
                  <td><GradeBadge grade={s.grade} /></td>
                  <td>{pct(s.confidence)}</td>
                  <td>{s.referral ? <span className={`badge ${isUrgent(s) ? "red" : "green"}`}>{s.referral}</span> : "–"}</td>
                  <td>{fmtDate(s.created_at)}</td>
                  <td><Link href={`/screenings/${s.id}`}>{can(user?.role, "review") && s.grade && !reviewed.has(s.id) ? "Review" : "View"}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
