# RetinaScan AI – Frontend (Next.js 14 + TypeScript)

## Setup (Windows PowerShell)
1. Back up your current `D:\DRishti-AI\frontend` (or just its `src` folder).
2. Copy everything from this zip into `D:\DRishti-AI\frontend` (replace `src`, `package.json`, `tsconfig.json`, `next.config.js`, `.env.local`).
3. Delete the stray empty `frontend\page.tsx` and the old empty `frontend\context` folder (the new context lives in `src\context`).
4. Run:
   ```
   cd D:\DRishti-AI\frontend
   npm install
   npm run dev
   ```
5. Open http://localhost:3000

Backend must be running: `cd D:\DRishti-AI\backend` then `uvicorn main:app --reload`

## Required backend changes (from reading your phase files)
1. **Serve images** – in `backend/main.py`, after `app = FastAPI(...)`:
```python
import os
from fastapi.staticfiles import StaticFiles
for d in ("uploads", "generated_heatmaps", "generated_reports"):
    os.makedirs(d, exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/generated_heatmaps", StaticFiles(directory="generated_heatmaps"), name="heatmaps")
```
2. **Login** – `auth/services.py` needs `from auth.security import hash_password, verify_password, create_token` (the phase file never imports them).
3. **Reports** – `reports/report_routes.py` is only a stub (comments for "fetch patient/history/screening/review"). It must query the DB and import `build_report`, otherwise `/reports/generate/{id}` errors.
4. **Grad-CAM** always writes `generated_heatmaps/heatmap.png`, so every screening overwrites the last heatmap. Better: save as `heatmap_{screening_id}.png`.
5. **Doctor review** needs a predicted screening (ai_grade comes from it) – the UI enforces this.
6. `save_screening` must set `created_at` (phase 5 renamed `upload_date`); the UI accepts either name.
7. `analytics.grade_statistics` raises KeyError if a grade string isn't one of the 5 names – keep `DR_CLASSES` names consistent.
