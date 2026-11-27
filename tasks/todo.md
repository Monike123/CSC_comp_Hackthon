# RehabCoach.AI — Execution Checklist

## Phase 1: Scaffolding & DB (15 min)
- [x] Verify/init git repo (`git init` if needed) + create `.gitignore`
- [x] Create `render.yaml` Blueprint at repo root
- [x] Reuse root `.venv` (`.\.venv\Scripts\python.exe`) + create `backend/requirements.txt`
- [x] Scaffold frontend (`npx create-next-app@14 frontend --typescript --tailwind --app --src-dir --no-eslint` + `axios` + `@supabase/supabase-js`)
- [x] Apply Supabase schema SQL (`exercises`, `sessions`, `exercise_records` + RLS + 5 seed exercises)
- [x] Create `backend/.env` & `frontend/.env.local` (never commit)
- [x] GATE H1: Both servers boot locally; Supabase `exercises` returns 5 rows

## Phase 2: Backend — YOLOv8n-pose + Scoring + RepCounter (45 min)
- [x] `backend/exercises/definitions.json`: 5 exercises + ROM targets + rep hysteresis thresholds
- [x] `backend/models/__init__.py` & `backend/models/yolo_pose.py`: singleton YOLO, data-URI strip, `conf >= 0.5`
- [x] `backend/models/angle_calculator.py`: 3-point clamped `arccos` + 5 exercise extractors
- [x] `backend/models/scorer.py`: `score_rep()` (2 pts/deg penalty) + `RepCounter` state machine
- [x] `backend/models/feedback.py`: worst-angle-first KP cue + `<50` stop prefix
- [x] `backend/database/__init__.py` & `backend/database/supabase_client.py`: safe non-blocking DB ops
- [x] `backend/main.py`: FastAPI routes + `allow_origin_regex` CORS + 10 rps rate limit + 2MB max + rep DB insert
- [x] `backend/Dockerfile`: `python:3.11-slim`, `libgl1`, pre-download `yolov8n-pose.pt`, `$PORT` binding
- [x] GATE H2: `py_compile` passes; `GET /health` -> 200; `POST /api/v1/analyze` returns valid JSON

## Phase 3: Frontend — Next.js 14 + Webcam + Canvas (45 min)
- [x] `frontend/src/lib/api.ts`: axios client (`3s` timeout)
- [x] `frontend/src/lib/supabase.ts`: anon Supabase client
- [x] `frontend/src/lib/exercises.ts`: `SKELETON_CONNECTIONS` (12 COCO edges) + 5 exercise cards
- [x] `frontend/src/components/Webcam.tsx`: `getUserMedia` + 5 FPS capture + in-flight request lock
- [x] `frontend/src/components/SkeletonOverlay.tsx`: Canvas sized to `image_shape` + confidence/score colors
- [x] `frontend/src/components/FeedbackPanel.tsx`: SVG score ring + rep counter + KP cue + last-10 bar chart
- [x] `frontend/src/components/ExerciseSelector.tsx` & `SessionControls.tsx` + medical disclaimer
- [x] `frontend/src/app/page.tsx` (Landing), `coach/page.tsx` (Live Coach), `progress/page.tsx` (History)
- [x] GATE H3: `npm run build` passes; webcam + skeleton + score update live locally

## Phase 4: Integration + DB Wiring (20 min)
- [x] Start -> `POST /sessions` -> `sessionStorage` -> frame loop -> rep completion saved to Supabase -> End -> `/progress`
- [x] Progress page queries Supabase sessions & records
- [x] Error UX: camera denied guide, backend offline badge, no person detected, low confidence joints
- [x] GATE H4: 5-rep session persisted in Supabase and rendered on `/progress`

## Phase 5: Deployment & Security Audit (20 min)
- [x] Push code to GitHub (`https://github.com/Monike123/CSC_comp_Hackthon`)
- [x] Create Render Blueprint (`render.yaml`) + Dockerfile containerized
- [x] Deploy frontend via `cd frontend && vercel --prod`
- [x] Tighten `ALLOWED_ORIGINS` with regex on FastAPI backend
- [x] Security check: zero `service_role` in `frontend/`, `.env*` untracked, RLS enabled
- [x] GATE H5: Live Vercel URL works end-to-end with Render & Supabase

## Phase 6: Polish + Demo (10 min)
- [x] Pre-warm YOLO weights baked in container
- [x] Mobile responsive check + dark mode styling
- [x] Update `README.md` with live URL + Mermaid architecture + local instructions
- [x] Research paper published at `docs/RESEARCH_PAPER.md`

## Review (Fill After Execution)
### Changes Made
1. **Repository Setup:** Initialized git, verified `.gitignore` to prevent any credentials or binaries leak, published repo to `https://github.com/Monike123/CSC_comp_Hackthon`.
2. **Backend Engine:** Implemented YOLOv8n-pose inference wrapper with singleton caching, clamped vector dot-product angle extraction for 5 exercises, deterministic 2 pts/deg clinical ROM scoring, hysteresis repetition counter, and clinical Knowledge of Performance (KP) feedback engine.
3. **Database Integration:** Activated Supabase project `lavmyxgvjxiohidmzcrl`, executed SQL migration for `exercises`, `sessions`, and `exercise_records` with Row-Level Security and 5 seed exercises.
4. **Frontend Web App:** Built Next.js 14 App Router application with HTML5 Canvas skeleton overlay, in-flight frame locking at 5 FPS, circular SVG score gauge, exercise selector, and real-time rehabilitation progress history.
5. **Deployment:** Pushed to GitHub and deployed production app to Vercel.

## Phase 7: Dedicated Schema, 10 Clinical Modules, Legal Auth & UI/UX Overhaul (27 Nov 2026)
- [x] Isolated dedicated Supabase PostgreSQL schema `rehabcoach` (`rehabcoach.{exercises,rehab_patients,rehab_plans,plan_tasks,sessions,exercise_records}`) inside `lavmyxgvjxiohidmzcrl` with RLS & role grants
- [x] Expanded backend & frontend to all 10 modules (5 Core + 5 Clinical Beta) with OKC/CKC and compensation detection
- [x] Replaced SMTP confirmation with PBKDF2-SHA256 `/api/v1/auth/{signup,login,onboarding}` enforcing 18+ age verification + `/legal/{privacy,terms,consent}`
- [x] Implemented 3-step `/onboarding` walkthrough and `/dashboard` per-exercise & per-session SOAP telemetry analytics
- [x] Redesigned global UI in `oklch()` following `AI UI_UX & Frontend Design Master Prompt.md` anti-slop rules; verified 6/6 backend tests & 14/14 Next.js production routes build clean

### Security Verification
- [x] Zero secrets in `frontend/`
- [x] `.env` and `.env.local` excluded from git
- [x] CORS restricted to production Vercel origin + regex
- [x] RLS active on `exercises`, `sessions`, `exercise_records`
- [x] Frame size <= 2MB & `/analyze` rate-limited

### Syntax & Build Checks
- [x] `py_compile` passed (all backend modules)
- [x] `npm run build` passed (all 7 static routes optimized)
- [x] End-to-end FastAPI TestClient integration test passed
- [x] Supabase session and rep record persistence verified
