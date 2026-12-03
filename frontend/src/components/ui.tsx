"use client";
import { ReactNode, useState } from "react";
import { FieldDef } from "@/types";
import { gradeLabel, gradeNum } from "@/services/api";

export const ErrorBox = ({ msg }: { msg?: string }) => (msg ? <div className="alert error">{msg}</div> : null);

export const Stat = ({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) => (
  <div className={`card stat ${tone || ""}`}>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
  </div>
);

export function GradeBadge({ grade }: { grade: any }) {
  const n = gradeNum(grade);
  const cls = n === null ? "gray" : n >= 2 ? "red" : n === 1 ? "amber" : "green";
  return <span className={`badge ${cls}`}>{gradeLabel(grade)}</span>;
}

/** Form generated from a FieldDef[] list. */
export function DynamicForm({
  fields,
  onSubmit,
  submitLabel = "Save",
}: {
  fields: FieldDef[];
  onSubmit: (values: Record<string, any>) => Promise<void>;
  submitLabel?: string;
}) {
  const [vals, setVals] = useState<Record<string, any>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const out: Record<string, any> = {};
    for (const f of fields) {
      const v = vals[f.name];
      if (v === undefined || v === "") continue;
      out[f.name] = f.type === "number" ? Number(v) : v;
    }
    try {
      await onSubmit(out);
      setVals({});
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="form-grid">
      {fields.map((f) => (
        <label key={f.name} className={f.type === "textarea" ? "span2" : ""}>
          <span>{f.label}</span>
          {f.type === "select" ? (
            <select className="input" required={f.required} value={vals[f.name] ?? ""} onChange={(e) => setVals({ ...vals, [f.name]: e.target.value })}>
              <option value="">Select…</option>
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea className="input" rows={3} required={f.required} value={vals[f.name] ?? ""} onChange={(e) => setVals({ ...vals, [f.name]: e.target.value })} />
          ) : (
            <input
              className="input"
              type={f.type === "number" ? "number" : "text"}
              step="any"
              required={f.required}
              value={vals[f.name] ?? ""}
              onChange={(e) => setVals({ ...vals, [f.name]: e.target.value })}
            />
          )}
        </label>
      ))}
      <div className="span2">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
