# RehabCoach.AI — Execution Checklist

## Phase 1: Scaffolding & DB (15 min)
- [ ] Verify/init git repo (`git init` if needed) + create `.gitignore`
- [ ] Create `render.yaml` Blueprint at repo root
- [ ] Reuse root `.venv` (`.\.venv\Scripts\python.exe`) + create `backend/requirements.txt`
- [ ] Scaffold frontend (`npx create-next-app@14 frontend --typescript --tailwind --app --src-dir --no-eslint` + `axios` + `@supabase/supabase-js`)
- [ ] Apply Supabase schema SQL (`exercises`, `sessions`, `exercise_records` + RLS + 5 seed exercises)
- [ ] Create `backend/.env` & `frontend/.env.local` (never commit)
- [ ] GATE H1: Both servers boot locally; Supabase `exercises` returns 5 rows

## Phase 2: Backend — YOLOv8n-pose + Scoring + RepCounter (45 min)
- [ ] `backend/exercises/definitions.json`: 5 exercises + ROM targets + rep hysteresis thresholds
- [ ] `backend/models/__init__.py` & `backend/models/yolo_pose.py`: singleton YOLO, data-URI strip, `conf >= 0.5`
- [ ] `backend/models/angle_calculator.py`: 3-point clamped `arccos` + 5 exercise extractors
- [ ] `backend/models/scorer.py`: `score_rep()` (2 pts/deg penalty) + `RepCounter` state machine
- [ ] `backend/models/feedback.py`: worst-angle-first KP cue + `<50` stop prefix
- [ ] `backend/database/__init__.py` & `backend/database/supabase_client.py`: safe non-blocking DB ops
- [ ] `backend/main.py`: FastAPI routes + `allow_origin_regex` CORS + 10 rps rate limit + 2MB max + rep DB insert
- [ ] `backend/Dockerfile`: `python:3.11-slim`, `libgl1`, pre-download `yolov8n-pose.pt`, `$PORT` binding
- [ ] GATE H2: `py_compile` passes; `GET /health` -> 200; `POST /api/v1/analyze` returns valid JSON

## Phase 3: Frontend — Next.js 14 + Webcam + Canvas (45 min)
- [ ] `frontend/src/lib/api.ts`: axios client (`3s` timeout)
- [ ] `frontend/src/lib/supabase.ts`: anon Supabase client
- [ ] `frontend/src/lib/exercises.ts`: `SKELETON_CONNECTIONS` (12 COCO edges) + 5 exercise cards
- [ ] `frontend/src/components/Webcam.tsx`: `getUserMedia` + 5 FPS capture + in-flight request lock
- [ ] `frontend/src/components/SkeletonOverlay.tsx`: Canvas sized to `image_shape` + confidence/score colors
- [ ] `frontend/src/components/FeedbackPanel.tsx`: SVG score ring + rep counter + KP cue + last-10 bar chart
- [ ] `frontend/src/components/ExerciseSelector.tsx` & `SessionControls.tsx` + medical disclaimer
- [ ] `frontend/src/app/page.tsx` (Landing), `coach/page.tsx` (Live Coach), `progress/page.tsx` (History)
- [ ] GATE H3: `npm run build` passes; webcam + skeleton + score update live locally

## Phase 4: Integration + DB Wiring (20 min)
- [ ] Start -> `POST /sessions` -> `sessionStorage` -> frame loop -> rep completion saved to Supabase -> End -> `/progress`
- [ ] Progress page queries Supabase sessions & records
- [ ] Error UX: camera denied guide, backend offline badge, no person detected, low confidence joints
- [ ] GATE H4: 5-rep session persisted in Supabase and rendered on `/progress`

## Phase 5: Deployment & Security Audit (20 min)
- [ ] Push code to GitHub (`CSC_comp_Hackthon`)
- [ ] Connect Render Blueprint (`render.yaml`) + set `SUPABASE_URL`, `SUPABASE_KEY`, `ALLOWED_ORIGINS`
- [ ] Deploy frontend via `cd frontend && vercel --prod` + set `NEXT_PUBLIC_*` env vars
- [ ] Tighten `ALLOWED_ORIGINS` on Render to exact Vercel URL
- [ ] Security check: zero `service_role` in `frontend/`, `.env*` untracked, RLS enabled
- [ ] GATE H5: Live Vercel URL works end-to-end with Render & Supabase

## Phase 6: Polish + Demo (10 min)
- [ ] Pre-warm Render `/health` (`curl https://<render-url>/health`)
- [ ] Mobile responsive check + loading spinner for YOLO cold start
- [ ] Update `README.md` with live URL + Mermaid architecture + local instructions
- [ ] Record 1-min backup demo video

## Review (Fill After Execution)
### Changes Made
_To be completed by executing agent_

### Security Verification
- [ ] Zero secrets in `frontend/`
- [ ] `.env` and `.env.local` excluded from git
- [ ] CORS restricted to production Vercel origin + regex
- [ ] RLS active on `exercises`, `sessions`, `exercise_records`
- [ ] Frame size <= 2MB & `/analyze` rate-limited

### Syntax & Build Checks
- [ ] `py_compile` passed
- [ ] `npm run build` passed
