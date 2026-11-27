# CLAUDE.md — RehabCoach.AI

`SCOPE`: Agent context for RehabCoach.AI. Follow `/ponytail` (simplest working code, stdlib/platform first, strict security at trust boundaries).

## Tech Stack (Locked)
| Layer | Choice | Notes |
|---|---|---|
| Frontend | Next.js 14 (App Router), TypeScript, Tailwind CSS | Vercel (`vercel --prod`, CLI v65.16.0) |
| Client Vision/UI | `getUserMedia` + HTML5 Canvas + `axios` | 5 FPS JPEG `0.7`, in-flight lock |
| Backend | FastAPI + Uvicorn + Pydantic v2 | Render Docker (`render.yaml`, free tier) |
| Pose Model | YOLOv8n-pose (`ultralytics`, 6 MB) | 17 COCO keypoints, `conf >= 0.5` |
| Math / Image | NumPy + OpenCV-headless | 3-point vector `arccos` angles |
| Database | Supabase (PostgreSQL 15 + RLS + JSONB) | CLI (`npx supabase` v3.4.0) + Python/JS SDKs |
| Local Runtime | Root `.venv` (Python 3.12.8) + Node v24.16.0 | Reuse `.venv`; do NOT create `backend/venv` |

## Directory Structure
```text
CSC_comp_Hackthon/
├── .venv/                       # Existing local Python venv (reuse this!)
├── frontend/                    # Next.js 14 -> Vercel
│   ├── src/app/{page.tsx, coach/page.tsx, progress/page.tsx}
│   ├── src/components/{Webcam.tsx, SkeletonOverlay.tsx, FeedbackPanel.tsx, ExerciseSelector.tsx, SessionControls.tsx}
│   └── src/lib/{api.ts, supabase.ts, exercises.ts}
├── backend/                     # FastAPI -> Render Docker
│   ├── main.py                  # Routes, CORS regex, rate limit
│   ├── models/{yolo_pose.py, angle_calculator.py, scorer.py, feedback.py}
│   ├── database/supabase_client.py
│   ├── exercises/definitions.json
│   ├── Dockerfile               # python:3.11-slim + libgl1 + $PORT
│   └── requirements.txt
├── docs/{MASTER_PLAN.md, DATA_STRATEGY.md, ENHANCEMENTS.md, PROGRESS.md, RESEARCH_PAPER.md}
├── tasks/todo.md
├── render.yaml                  # Render Blueprint (backend Docker)
└── CLAUDE.md
```

## Run Commands
```powershell
# Backend (Windows using existing root .venv)
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend; ..\.venv\Scripts\python.exe -m uvicorn main:app --reload --port 8000

# Frontend
cd frontend; npm install; npm run dev

# Deploy
git push origin main            # triggers Render backend auto-deploy
cd frontend; vercel --prod      # deploys frontend to Vercel
```

## API Contracts & Gotchas
- `POST /api/v1/analyze` `{frame, exercise_id, session_id?}` -> `{success, keypoints, angles, score, quality, feedback, rep_count, rep_completed, image_shape}`
- `POST /api/v1/sessions`, `GET /api/v1/sessions/{id}`, `POST /api/v1/sessions/{id}/end`, `GET /api/v1/exercises`, `GET /health`
- **CORS Gotcha**: FastAPI `allow_origins` ignores `https://*.vercel.app` wildcards! Always use `allow_origin_regex=r"https://.*\.vercel\.app"` + explicit `ALLOWED_ORIGINS`.
- **Render Gotcha**: Render sets `$PORT` dynamically. Dockerfile must run `sh -c "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"` and install `libgl1` (not `libgl1-mesa-glx`).
- **Base64 Gotcha**: Strip `data:image/...;base64,` prefix in `extract_keypoints()` before `b64decode`.

## DB Schema (Supabase)
- `exercises`: `id TEXT PK, name, description, target_joints TEXT[], scoring_config JSONB, instructions TEXT[]`
- `sessions`: `id UUID PK, user_id TEXT, exercise_set TEXT[], started_at, ended_at, status`
- `exercise_records`: `id UUID PK, session_id FK, exercise_name, rep_number, score, feedback, keypoints JSONB, angles JSONB, recorded_at`

## Security Rules
- Zero service keys in `frontend/` (only `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- `.env` and `.env.local` in `.gitignore`.
- RLS enabled on all Supabase tables; max frame 2MB; rate limit 10 rps on `/analyze`; zero raw video stored.

## Key Documents
| File | Purpose |
|---|---|
| `docs/MASTER_PLAN.md` | Agent-compact execution plan (MVP H1–H6 + Research P0–P11) |
| `docs/DATA_STRATEGY.md` | Zero-data MVP + 7 public benchmarks + paired phone-RGB dataset |
| `docs/RESEARCH_PAPER.md` | Unified publishable paper combining all `Research/` docs |
| `docs/ENHANCEMENTS.md` | MVP & post-hackathon enhancements + clinical safety upgrades |
| `docs/PROGRESS.md` | Phase & file completion tracker |
| `tasks/todo.md` | Granular execution checklist + review template |
