"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { errMsg, getPatients, predictScreening, uploadScreening } from "@/services/api";
import { ErrorBox } from "@/components/ui";

export default function UploadPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<any[]>([]);
  const [pid, setPid] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [step, setStep] = useState(0); // 0 idle, 1 uploading, 2 analysing
  const [err, setErr] = useState("");

  useEffect(() => {
    getPatients().then(setPatients).catch((e) => setErr(errMsg(e)));
    const p = new URLSearchParams(window.location.search).get("patient");
    if (p) setPid(p);
  }, []);

  function pick(f: File | null) {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : "");
  }

  async function run() {
    if (!pid || !file) return;
    setErr("");
    try {
      setStep(1);
      const up = await uploadScreening(pid, file);
      const sid = up.screening_id ?? up.id;
      if (!sid) throw new Error("Upload did not return a screening id");
      setStep(2);
      const res = await predictScreening(sid);
      if (res?.error) throw new Error(res.error);
      router.push(`/screenings/${sid}`);
    } catch (e) {
      setErr(errMsg(e));
      setStep(0);
    }
  }

  return (
    <>
      <h1>New Screening</h1>
      <p className="sub">Upload a retinal fundus image to get the DR grade, heatmap and referral advice</p>
      <ErrorBox msg={err} />

      <div className="two">
        <div className="card">
          <h2>1. Patient & image</h2>
          <label>
            <span className="sub" style={{ display: "block", margin: "0 0 4px" }}>Patient</span>
            <select className="input" value={pid} onChange={(e) => setPid(e.target.value)}>
              <option value="">Select patient…</option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>P{p.id} – {p.name ?? p.full_name ?? p.patient_name ?? ""}</option>
              ))}
            </select>
          </label>
          <br /><br />
          <label>
            <span className="sub" style={{ display: "block", margin: "0 0 4px" }}>Fundus image (JPG / PNG)</span>
            <input className="input" type="file" accept="image/png,image/jpeg" onChange={(e) => pick(e.target.files?.[0] || null)} />
          </label>
          <div className="steps">
            <span className={step === 1 ? "on" : ""}>Upload</span>
            <span className={step === 2 ? "on" : ""}>AI analysis</span>
            <span>Result</span>
          </div>
          <button className="btn" disabled={!pid || !file || step > 0} onClick={run}>
            {step === 1 ? "Uploading…" : step === 2 ? "Analysing…" : "Upload & Analyse"}
          </button>
        </div>

        <div className="card">
          <h2>Preview</h2>
          <div className="imgbox">{preview ? <img src={preview} alt="Fundus preview" /> : "No image selected"}</div>
        </div>
      </div>
    </>
  );
}
