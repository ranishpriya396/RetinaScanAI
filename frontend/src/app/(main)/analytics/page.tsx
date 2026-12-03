"use client";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import { analyticsGrades, analyticsReferrals, errMsg, toChart } from "@/services/api";
import { ErrorBox } from "@/components/ui";

const COLORS = ["#16a34a", "#84cc16", "#d97706", "#ea580c", "#dc2626", "#0f766e", "#64748b"];

export default function Analytics() {
  const [grades, setGrades] = useState<{ name: string; value: number }[]>([]);
  const [refs, setRefs] = useState<{ name: string; value: number }[]>([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    analyticsGrades().then((d) => setGrades(toChart(d))).catch((e) => setErr(errMsg(e)));
    analyticsReferrals().then((d) => setRefs(toChart(d))).catch((e) => setErr(errMsg(e)));
  }, []);

  return (
    <>
      <h1>Analytics</h1>
      <p className="sub">Screening outcomes across all patients</p>
      <ErrorBox msg={err} />
      <div className="two">
        <div className="card">
          <h2>DR grade distribution</h2>
          {grades.length === 0 ? <div className="empty">No data yet.</div> : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={grades}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="value" name="Screenings" radius={[6, 6, 0, 0]}>
                  {grades.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="card">
          <h2>Referral outcomes</h2>
          {refs.length === 0 ? <div className="empty">No data yet.</div> : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={refs} dataKey="value" nameKey="name" outerRadius={105} label>
                  {refs.map((r, i) => <Cell key={i} fill={/urgent/i.test(r.name) ? "#dc2626" : "#16a34a"} />)}
                </Pie>
                <Tooltip /><Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </>
  );
}
