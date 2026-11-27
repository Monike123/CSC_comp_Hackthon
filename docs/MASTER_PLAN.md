# Master Plan — RehabCoach.AI (Agent Execution Spec)

`SCOPE`: Dual-track plan. **Track A (MVP)**: Ship live web app by 17:00 IST today (`Next.js14/Vercel` + `FastAPI/YOLOv8n-pose/Render` + `Supabase`). **Track B (Research)**: 48w validation + `BioKin-YOLO/ST-GCN` closing Gaps `G1–G8`.
`PRINCIPLE`: `/ponytail` enforced — stdlib/native first, zero bloat, security at trust boundaries.

---

## Architecture & Stack Diagrams

```mermaid
graph TB
    subgraph Client["Vercel · Next.js 14 (HTTPS)"]
        A[Webcam.tsx · 5fps JPEG 0.7] -->|POST /api/v1/analyze| API
        B[SkeletonOverlay.tsx · Canvas 17kps]
        C[FeedbackPanel.tsx · Ring+Reps+KP]
        D[Progress Page · Anon RLS] -->|SELECT| DB
    end
    subgraph API["Render Docker · FastAPI"]
        E[RateLimit 10rps + 2MB Guard] --> F[yolo_pose.py · YOLOv8n-pose]
        F --> G[angle_calculator.py · 3-pt arccos]
        G --> H[scorer.py · Penalty + RepCounter]
        H --> I[feedback.py · Worst-Angle-First]
        H -->|on rep_completed| J[supabase_client.py · Service Key]
    end
    subgraph DB["Supabase · PostgreSQL 15"]
        K[(exercises)]
        L[(sessions)]
        M[(exercise_records · JSONB)]
    end
    I --> B
    I --> C
    J --> DB
```

```mermaid
graph LR
    RGB[Phone/Webcam RGB] --> Y[YOLOv8n-pose 17kps]
    Y --> CG[Conf Gate >=0.5]
    CG --> K[Angles + Velocities]
    K -->|MVP Today| R[Rule Scorer + RepCounter]
    K -->|Research P6| S[1-Euro + Comp-Aware ST-GCN+BiLSTM]
    R --> FB[Joint-Level KP Feedback]
    S --> FB
```

---

## PART A: HACKATHON MVP EXECUTION (TODAY -> 17:00 IST)

### H1. Scaffolding & DB (15m)
- **H1.1 Git & Ignore**: Check `git status`. If uninitialized: `git init`. Create `.gitignore` (`node_modules/`,`__pycache__/`,`*.pyc`,`.env`,`.env.local`,`*.pt`,`*.onnx`,`venv/`,`.venv/`,`.next/`,`dist/`,`.vercel/`).
- **H1.2 Python Env**: Reuse root `.venv` (`C:\Users\Manas\Desktop\CSC_comp_Hackthon\.venv\Scripts\python.exe`, Python 3.12.8). Do NOT create duplicate `backend/venv`.
- **H1.3 Frontend Init**: `npx create-next-app@14 frontend --typescript --tailwind --app --src-dir --no-eslint && cd frontend && npm install axios @supabase/supabase-js`.
- **H1.4 Render Blueprint**: Create `/render.yaml` (`runtime: docker`, `rootDir: backend`, `healthCheckPath: /health`, `plan: free`).
- **H1.5 Supabase Schema**: Apply SQL (`exercises`, `sessions`, `exercise_records` + RLS policies + 5 seed exercises). Store `SUPABASE_URL`, `SUPABASE_KEY` (service role) in `backend/.env`; `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `frontend/.env.local`.
- **GATE H1**: `uvicorn` + `next dev` boot; Supabase `exercises` query returns 5 rows.

### H2. Backend: YOLOv8n-pose + Kinematics + Scorer + RepCounter (45m)
Exact files & specs:
1. `backend/requirements.txt`: `fastapi==0.115.6`, `uvicorn[standard]==0.34.0`, `ultralytics==8.3.52`, `opencv-python-headless==4.10.0.84`, `numpy==2.1.3`, `supabase==2.11.0`, `python-dotenv==1.0.1`, `pydantic==2.10.3`.
2. `backend/exercises/definitions.json`:
   - `squat`: `left_knee`,`right_knee` `[70,100]` | `rep_joint`: `"left_knee"`, `mode`: `"valley"`, `active_thresh`: `115`, `rest_thresh`: `150`
   - `shoulder_abduction`: `left_shoulder`,`right_shoulder` `[80,100]` | `rep_joint`: `"left_shoulder"`, `mode`: `"peak"`, `active_thresh`: `75`, `rest_thresh`: `35`
   - `bicep_curl`: `left_elbow`,`right_elbow` `[30,50]` | `rep_joint`: `"left_elbow"`, `mode`: `"valley"`, `active_thresh`: `65`, `rest_thresh`: `135`
   - `knee_raise`: `left_hip`,`right_hip` `[70,100]` | `rep_joint`: `"left_hip"`, `mode`: `"valley"`, `active_thresh`: `105`, `rest_thresh`: `150`
   - `lateral_bend`: `trunk_lean` `[20,45]` | `rep_joint`: `"trunk_lean"`, `mode`: `"peak"`, `active_thresh`: `18`, `rest_thresh`: `8`
3. `backend/models/yolo_pose.py`:
   - Singleton `YOLO("yolov8n-pose.pt")`.
   - `extract_keypoints(frame_b64: str, conf_threshold: float = 0.5)`: strip `if "," in frame_b64: frame_b64 = frame_b64.split(",", 1)[1]`, decode `cv2.imdecode`, extract person `[0]` keypoints `(17,3)`, filter `c >= conf_threshold`.
4. `backend/models/angle_calculator.py`:
   - `calc_angle(a,b,c)` via clamped `np.arccos` dot product (`+ 1e-8` eps).
   - Map `EXERCISE_EXTRACTORS` for all 5 exercises (`lateral_bend` uses `mid_shoulder`, `mid_hip`, `vertical(mh.x, mh.y-100)`). Return `None` if any required keypoint missing.
5. `backend/models/scorer.py`:
   - `score_rep(angles, exercise_id)` -> `max(0, 100 - sum_penalty/sum_weight)` (`2 * dev * weight`), quality tiers `>=90 excellent`, `>=70 good`, `>=50 fair`, `<50 poor`.
   - `RepCounter`: in-memory dict keyed by `(session_id or "default", exercise_id)` storing `{"state": "rest"|"active", "count": int, "best_score": float}`. Transition `rest->active` when joint crosses `active_thresh`; transition `active->rest` increments `count` and returns `rep_completed=True` with `best_score` of that rep.
6. `backend/models/feedback.py`:
   - `generate_feedback(angles, exercise_id, score)` -> worst-deviating angle `low_msg`/`high_msg`. Prefix `"Stop and correct: "` if `<50`.
7. `backend/database/supabase_client.py`:
   - Singleton `create_client(SUPABASE_URL, SUPABASE_KEY)`. Wrap `insert_record` in `try/except` logging error without breaking `/analyze`.
8. `backend/main.py`:
   - CORS: `allow_origins=os.getenv("ALLOWED_ORIGINS","http://localhost:3000").split(",")`, `allow_origin_regex=r"https://.*\.vercel\.app"`. (CRITICAL: FastAPI does NOT match `*` inside `allow_origins`; must use `allow_origin_regex`).
   - Rate limit middleware: `10 req/s` per IP on `/analyze`.
   - `AnalyzeReq(frame: str = Field(..., max_length=2_000_000), exercise_id: str, session_id: str | None = None)`.
   - `POST /api/v1/analyze`: extract -> angles -> score -> `RepCounter.update` -> feedback -> if `rep_completed` and `session_id`: `insert_record(...)` -> return `{success, keypoints, angles, score, quality, feedback, rep_count, rep_completed, image_shape}`.
   - Routes: `POST /api/v1/sessions`, `GET /api/v1/sessions/{sid}`, `POST /api/v1/sessions/{sid}/end`, `GET /api/v1/exercises`, `GET /health`.
9. `backend/Dockerfile`:
   - `FROM python:3.11-slim`, `apt-get install -y --no-install-recommends libgl1 libglib2.0-0`, `pip install -r requirements.txt`, pre-download `YOLO('yolov8n-pose.pt')` at build time, `CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]`.
- **GATE H2**: `py_compile` passes; `GET /health` -> 200; `POST /api/v1/analyze` on synthetic/real JPEG returns valid JSON.

### H3. Frontend: Next.js 14 + Webcam + Canvas Overlay (45m)
1. `src/lib/api.ts`: axios (`baseURL = NEXT_PUBLIC_API_URL || http://localhost:8000`, `timeout: 3000`).
2. `src/lib/supabase.ts`: `@supabase/supabase-js` anon client.
3. `src/lib/exercises.ts`: `SKELETON_CONNECTIONS` (12 COCO bone pairs) + 5 exercise metadata items.
4. `src/components/Webcam.tsx`: `getUserMedia({video:{facingMode:'user',width:640,height:480}})`, `<video>` + 200ms capture loop with `inFlightRef` lock (never queue overlapping requests if Render takes >200ms). Keep `<video>` and `<canvas>` transforms identical so keypoints align.
5. `src/components/SkeletonOverlay.tsx`: `<canvas>` sized dynamically to `image_shape` (`w`, `h`) scaled over video; draws circles (conf colors) + lines (score colors: `>=80` green, `>=60` yellow, `<60` red).
6. `src/components/FeedbackPanel.tsx`: SVG ring (`0-100`), rep count, single KP cue text, last 10 scores mini bar chart, optional Web Speech API toggle.
7. `src/components/ExerciseSelector.tsx` & `SessionControls.tsx`: Exercise cards + Start/Pause/End buttons + non-medical-device disclaimer.
8. Pages: `/` (Landing), `/coach` (Live Coach), `/progress` (Supabase session history + chart).
- **GATE H3**: `npm run build` succeeds with 0 TS/lint errors; webcam + skeleton + score work locally.

### H4. Integration & Error Handling (20m)
- Start -> `POST /api/v1/sessions` -> store `session_id` in `sessionStorage` -> frame loop -> rep completion writes to Supabase -> End -> `POST /sessions/{id}/end` -> redirect `/progress`.
- Error states: Camera denied guide | Backend offline badge (health poll) | `"No person detected"` | `"Required joints not visible"`.
- **GATE H4**: Complete 5-rep session saved in Supabase and visible on `/progress`.

### H5. Deployment & Security Audit (20m)
1. Push to GitHub `CSC_comp_Hackthon`.
2. Render Dashboard -> `New +` -> `Blueprint` -> select repo (`render.yaml`) -> add `SUPABASE_URL`, `SUPABASE_KEY`, `ALLOWED_ORIGINS`.
3. `cd frontend && vercel --prod` + `vercel env add` (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
4. Update `ALLOWED_ORIGINS` on Render to exact Vercel prod URL.
5. Security scan: verify zero `service_role` or `SUPABASE_KEY` in `frontend/`, `.env` untracked, RLS enabled.
- **GATE H5**: Live Vercel URL passes full webcam->Render->Supabase loop.

### H6. Polish & Demo (10m)
- Pre-warm Render `/health` (`curl https://<render-url>/health`) 2 min before demo.
- Mobile viewport check, loading spinner during YOLO cold start, update `README.md`, record 1-min backup demo.

---

## PART B: POST-HACKATHON RESEARCH ROADMAP (P0–P11, G1–G8)

Closes the 8 literature gaps identified across `Research/` and `Plan/Solution Blueprint`:
- **G1 Domain Gap**: Depth/Vicon skeletons vs noisy phone-RGB keypoints -> paired capture + empirical noise model + gap-closure metric.
- **G2 Impaired Movement**: Between-person collapse (`~50%` in stroke) -> 3–5 ref-rep onboarding calibration + dual absolute/relative scoring + prescription ROM limits.
- **G3 Equity/Fairness**: Subgroup reporting (Monk/Fitzpatrick skin tone, age, body habitus, impairment) with `n >= 15` rule & participant-level bootstrap CIs (never frame-level).
- **G4 Uncertainty**: Confidence gate (`Ready / Adjust / Unsure`) + One-Euro adaptive filter + conformal risk-coverage (`AURC`) + asymmetric missed-error cost.
- **G5 Adherence/Outcomes**: Pre-registered crossover/RCT pilot (`n >= 20`, SUS, adherence, clinician-blinded form).
- **G6 Clinical Anchoring**: 2-clinician blinded rating (`ICC`, `weighted kappa`, `Bland-Altman`) vs `MCID (5-10 deg)`.
- **G7 Cross-Exercise**: Unified compensation-aware `ST-GCN + BiLSTM` (`BioKin-YOLO/ST-GCN`, supervised contrastive + sparse residual adjacency) evaluated under strict **LOSO** and held-out exercise/device/site OOD splits (avoiding the `77.8%` OOD collapse found in 2026 audits).
- **G8 Edge Deployment**: On-device ONNX/WebRTC (`<=100 ms MTP`, `>=24 FPS`, zero cloud video).

| Phase | Weeks | Core Output | Exit Gate |
|---|---|---|---|
| **P0** Foundations | W1–2 | `CLAUDE.md`, W&B/MLflow, OSF pre-reg | G0: Repro hello-world <1d |
| **P1** Scope & PRISMA | W2–4 | 8 exercises, hypotheses H1–H4, clinical ROM/red-flag rules | G1: Clinical sign-off |
| **P2** Ethics & Protocol | W3–8 | IRB, separate video/demo consent, 2-rater rubric | G2: IRB approved |
| **P3** Benchmarks (LOSO) | W4–8 | `KIMORE`, `UI-PRMD`, `IRDS`, `REHAB24-6`, `EC3D`, `Rehab-Pile` loaders + LOSO baselines | G3: Harness frozen |
| **P4** Data Collection | W8–20 | `n >= 60` phone-RGB + goniometer subset + 2-clinician labels | G4: Test hash frozen |
| **P5** Noise Model | W10–16 | YOLOv8n vs YOLOv8m vs MediaPipe vs RTMPose angle error + empirical noise model | G5: Estimator locked |
| **P6** Unified Model | W14–26 | Compensation-aware ST-GCN + BiLSTM + One-Euro + noise aug | G6: >60% gap closure (val) |
| **P7** Uncertainty & Fairness | W20–30 | Conformal gating, personalization, mixed-effects subgroup audit | G7: Subgroup gaps bounded |
| **P8** Edge Prototype | W22–34 | ONNX client inference, red-flag clinical halt rules, SUS >70 | G8: <100ms, 0 video upload |
| **P9** Evaluation & Pilot | W30–40 | One-shot frozen test eval + clinical non-inferiority + pilot RCT | G9: Pre-reg analyses done |
| **P10–P11** Release | W36–48 | Paper submission (`docs/RESEARCH_PAPER.md`), CC-BY-4.0 keypoints, model card | G10–G11: Published & closed |
