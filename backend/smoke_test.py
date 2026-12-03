"""
End-to-end check of the RetinaScan AI backend (standard library only).

1. Start the backend:   uvicorn main:app --reload
2. In another window:   python smoke_test.py --image path\to\any_fundus.png
"""
import argparse
import json
import sys
import time
import urllib.error
import urllib.request
import uuid

ap = argparse.ArgumentParser()
ap.add_argument("--image", required=True, help="a JPG/PNG fundus image")
ap.add_argument("--base", default="http://127.0.0.1:8000")
ap.add_argument("--origin", default="http://localhost:3000")
args = ap.parse_args()
BASE = args.base.rstrip("/")

results = []


def call(method, path, body=None, files=None, form=None, headers=None, raw=False):
    url = path if path.startswith("http") else BASE + path
    h = dict(headers or {})
    data = None
    if files is not None:
        boundary = uuid.uuid4().hex
        parts = []
        for k, v in (form or {}).items():
            parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
        for k, (fname, content, ctype) in files.items():
            parts.append(
                f'--{boundary}\r\nContent-Disposition: form-data; name="{k}"; filename="{fname}"\r\nContent-Type: {ctype}\r\n\r\n'.encode()
                + content + b"\r\n"
            )
        parts.append(f"--{boundary}--\r\n".encode())
        data = b"".join(parts)
        h["Content-Type"] = f"multipart/form-data; boundary={boundary}"
    elif body is not None:
        data = json.dumps(body).encode()
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            payload = r.read()
            status, hdrs = r.status, dict(r.headers)
    except urllib.error.HTTPError as e:
        payload, status, hdrs = e.read(), e.code, dict(e.headers)
    except Exception as e:  # connection refused etc.
        return 0, str(e), {}
    if raw:
        return status, payload, hdrs
    try:
        return status, json.loads(payload), hdrs
    except Exception:
        return status, payload.decode(errors="replace")[:300], hdrs


def check(name, ok, detail=""):
    ok = bool(ok)
    results.append(ok)
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  -> {detail}" if detail and not ok else ""))
    return ok


def short(x):
    return json.dumps(x)[:250] if not isinstance(x, str) else x[:250]


print(f"Testing {BASE}\n")
s, d, _ = call("GET", "/health")
if not check("Backend reachable (/health)", s == 200, short(d)):
    print("\nBackend is not running or crashed. Check the uvicorn window.")
    sys.exit(1)

# ---- CORS (a missing header shows up as 'Cannot reach backend' in the browser)
s, d, h = call("OPTIONS", "/patients/", headers={
    "Origin": args.origin, "Access-Control-Request-Method": "POST",
    "Access-Control-Request-Headers": "content-type,authorization"})
allow = {k.lower(): v for k, v in h.items()}.get("access-control-allow-origin")
check(f"CORS allows {args.origin}", allow in (args.origin, "*"), f"status {s}, allow-origin={allow}")

# ---- auth
user = f"smoke{int(time.time())}"
pw = "Test@1234"
s, d, _ = call("POST", "/auth/register", {"username": user, "password": pw, "role": "doctor"})
check("Register user", s == 200, f"{s} {short(d)}")
s, d, _ = call("POST", "/auth/login", {"username": user, "password": pw})
token = d.get("access_token") if isinstance(d, dict) else None
check("Login returns access_token + role", s == 200 and bool(token) and "role" in d, f"{s} {short(d)}")
s, d, _ = call("POST", "/auth/login", {"username": user, "password": "wrong"})
check("Wrong password is rejected (401)", s == 401, f"{s} {short(d)}")

# ---- patient + history
s, d, _ = call("POST", "/patients/", {"name": "Smoke Test", "age": 45, "gender": "Female", "phone": "9999999999"})
pid = d.get("id") if isinstance(d, dict) else None
check("Create patient", s == 200 and pid, f"{s} {short(d)}")
s, d, _ = call("GET", "/patients/")
check("List patients", s == 200 and isinstance(d, list) and any(p.get("id") == pid for p in d), f"{s} {short(d)}")
if pid:
    s, d, _ = call("GET", f"/patients/{pid}")
    check("Get patient by id", s == 200 and d.get("id") == pid, f"{s} {short(d)}")
    s, d, _ = call("POST", "/medical-history/", {
        "patient_id": pid, "diabetes_duration": 6, "blood_sugar_level": "180 mg/dL",
        "hypertension": "Yes", "smoking_status": "No", "notes": "smoke test"})
    check("Add medical history", s == 200, f"{s} {short(d)}")
    s, d, _ = call("GET", f"/medical-history/patient/{pid}")
    check("Get history for patient", s == 200 and isinstance(d, list) and len(d) >= 1, f"{s} {short(d)}")

# ---- screening
sid = path = None
if pid:
    with open(args.image, "rb") as f:
        content = f.read()
    ext = args.image.lower().rsplit(".", 1)[-1]
    ctype = "image/png" if ext == "png" else "image/jpeg"
    s, d, _ = call("POST", "/screenings/upload", files={"file": ("smoke." + ext, content, ctype)}, form={"patient_id": pid})
    sid, path = (d.get("screening_id"), d.get("path")) if isinstance(d, dict) else (None, None)
    check("Upload retina image", s == 200 and sid, f"{s} {short(d)}")

if path:
    s, d, h = call("GET", "/" + path.replace("\\", "/"), raw=True)
    ct = {k.lower(): v for k, v in h.items()}.get("content-type", "")
    check("Uploaded image is served to the browser (/uploads mount)", s == 200 and ct.startswith("image"), f"{s} {ct}")

if sid:
    s, d, _ = call("POST", f"/screenings/predict/{sid}")
    ok = s == 200 and isinstance(d, dict) and "grade" in d and "confidence" in d and "referral" in d
    check("AI prediction", ok, f"{s} {short(d)}")
    if ok:
        print(f"        grade={d['grade']}  confidence={d['confidence']}  referral={d['referral']}")
    s, d, _ = call("GET", f"/screenings/detail/{sid}")
    check("Prediction saved in database", s == 200 and isinstance(d, dict) and d.get("grade"), f"{s} {short(d)}")
    s, d, _ = call("GET", "/screenings/history")
    check("Screening history", s == 200 and isinstance(d, list) and any(x.get("id") == sid for x in d), f"{s} {short(d)}")
    s, d, _ = call("GET", f"/screenings/patient/{pid}")
    check("Patient screening history", s == 200 and isinstance(d, list) and len(d) >= 1, f"{s} {short(d)}")

    s, d, _ = call("GET", f"/screenings/gradcam/{sid}")
    hp = d.get("heatmap_path") if isinstance(d, dict) else None
    check("Grad-CAM heatmap generated", s == 200 and bool(hp), f"{s} {short(d)}")
    if hp:
        s, d, h = call("GET", "/" + hp.replace("\\", "/"), raw=True)
        ct = {k.lower(): v for k, v in h.items()}.get("content-type", "")
        check("Heatmap is served to the browser (/generated_heatmaps mount)", s == 200 and ct.startswith("image"), f"{s} {ct}")

    s, d, _ = call("POST", "/doctors/review", {"screening_id": sid, "doctor_name": "Dr Smoke", "final_grade": "Moderate", "notes": "smoke"})
    check("Doctor review saved", s == 200 and isinstance(d, dict) and d.get("ai_grade"), f"{s} {short(d)}")
    s, d, _ = call("GET", "/doctors/reviews")
    check("List doctor reviews", s == 200 and isinstance(d, list) and len(d) >= 1, f"{s} {short(d)}")

s, d, _ = call("GET", "/screenings/analytics/grades")
check("Analytics: grades", s == 200 and isinstance(d, dict), f"{s} {short(d)}")
s, d, _ = call("GET", "/screenings/analytics/referrals")
check("Analytics: referrals", s == 200 and isinstance(d, dict), f"{s} {short(d)}")

if pid and sid:
    s, d, h = call("GET", f"/reports/generate/{pid}", raw=True)
    check("PDF report generated", s == 200 and isinstance(d, bytes) and d[:4] == b"%PDF", f"{s} {d[:200] if isinstance(d, bytes) else d}")

print(f"\n{sum(results)}/{len(results)} checks passed")
if not all(results):
    print("Copy the FAIL lines (and the red text from the uvicorn window) and send them to Claude.")
sys.exit(0 if all(results) else 1)
