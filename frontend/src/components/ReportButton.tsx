"use client";
import { useState } from "react";
import { errMsg, generateReport } from "@/services/api";

export default function ReportButton({ patientId }: { patientId: number | string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function go() {
    setBusy(true);
    setErr("");
    try {
      const res = await generateReport(patientId);
      const type = res.headers["content-type"] || "";
      const blob: Blob = res.data;
      if (type.includes("json")) {
        const txt = await blob.text();
        const j = JSON.parse(txt);
        const path = j.pdf_path || j.path || j.report_path || j.file;
        if (path) {
          const { fileUrl } = await import("@/services/api");
          window.open(fileUrl(path), "_blank");
        } else {
          setErr(j.error || j.message || "Report generated: " + txt.slice(0, 120));
        }
      } else {
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank");
      }
    } catch (e: any) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <span>
      <button className="btn light" onClick={go} disabled={busy}>{busy ? "Generating…" : "📄 PDF Report"}</button>
      {err && <div className="alert error" style={{ marginTop: 8 }}>{err}</div>}
    </span>
  );
}
