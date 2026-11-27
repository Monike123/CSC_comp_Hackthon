RehabCoach.AI Vision-Based Physiotherapy

⏰

**DEADLINE: 5:00 PM IST TODAY**

\~5 hours remaining · Deploy MVP on Vercel · YOLOv8-pose + FastAPI + Next.js + Supabase

H1 Setup\
30m

H2 Backend YOLO\
75m

H3 Frontend\
75m

H4 DB+Integration\
45m

H5 Deploy\
30m

H6 Polish\
25m

H1 Environment Setup & Scaffolding 30 min · 12:00–12:30

H1.1 Repo & Structure

- Create mono-repo: `mkdir rehab-coach && cd rehab-coach && git init`
- Scaffold folders: `mkdir -p frontend backend docs tasks`
- Create `CLAUDE.md`, `tasks/todo.md`, `README.md`
- Create `.gitignore` (node_modules, \_\_pycache\_\_, .env, \*.pt model weights)

H1.2 Frontend Scaffold

- `cd frontend && npx create-next-app@14 . --typescript --tailwind --app --src-dir`
- Install deps: `npm install @supabase/supabase-js axios`
- Create `.env.local`: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

H1.3 Backend Scaffold

- `cd backend && python3 -m venv venv && source venv/bin/activate`
- `pip install fastapi uvicorn ultralytics opencv-python-headless numpy supabase python-dotenv pydantic`
- Create `.env`: `SUPABASE_URL`, `SUPABASE_KEY`, `ENV=production`
- Create `requirements.txt` from pip freeze

H1.4 Supabase Init

- Create Supabase project at supabase.com → get URL + anon key + service key
- Run SQL schema (see Tech Stack tab) in Supabase SQL editor
- Seed exercises table with 5 MVP exercises
- Test connection: `python -c "from supabase import create_client; ..."`

H1 Exit Gate

Both servers start. Supabase reachable. Env vars injected.

H2 Backend: YOLOv8-pose + Scoring Engine 75 min · 12:30–13:45

H2.1 YOLO Pose Module `backend/models/yolo_pose.py`

- Download model: `from ultralytics import YOLO; model = YOLO('yolov8n-pose.pt')` (auto-downloads \~6MB)
- Write `extract_keypoints(frame_b64: str) → dict`: decode base64 → cv2 img → model.predict → return 17 keypoints with x,y,conf
- COCO keypoint map: 0=nose, 5=L_shoulder, 6=R_shoulder, 7=L_elbow, 8=R_elbow, 9=L_wrist, 10=R_wrist, 11=L_hip, 12=R_hip, 13=L_knee, 14=R_knee, 15=L_ankle, 16=R_ankle
- Add visibility filter: keypoint returned only if conf > 0.5
- Add mirror flip detection for front-facing camera

H2.2 Angle Calculator `backend/models/angle_calculator.py`

- `calc_angle(a, b, c) → float` using vectors (numpy arccos of dot product)
- Per-exercise angle extractors: squat→knee_angle(hip,knee,ankle), shoulder_abduction→shoulder_angle(elbow,shoulder,hip), bicep_curl→elbow_angle(shoulder,elbow,wrist), knee_raise→hip_angle(shoulder,hip,knee), lateral_bend→trunk_angle(shoulder,hip,vertical)
- Return dict: `{angle_name: float, ...}`

H2.3 Scoring Engine `backend/models/scorer.py`

- Load `exercises/definitions.json`: per-exercise target_min, target_max, weight per angle
- `score_rep(angles, exercise_id) → float 0-100`: for each angle, penalize deviation from \[min,max\] at 2pts/degree, weighted sum
- Rep counter: track angle time-series, detect valley→peak→valley crossing thresholds
- Return `{score, rep_count, angles, quality_flags}`

H2.4 Feedback Generator `backend/models/feedback.py`

- Map score ranges → feedback: 90-100="Excellent form!", 70-90="Good, slight adjustment needed", 50-70="Check \[angle_name\], \[specific instruction\]", \<50="Stop: \[corrective cue\]"
- Per-angle specific messages from definitions.json
- Return single most important feedback string (worst angle first)

H2.5 FastAPI Routes `backend/main.py`

- CORS middleware: allow frontend origin
- `POST /api/v1/analyze` body: `{frame: str, exercise_id: str, session_id: str}` → returns `{keypoints, angles, score, feedback, rep_count, overlay}`
- `POST /api/v1/sessions` → create session in Supabase, return session_id
- `GET /api/v1/sessions/{id}` → session + all exercise records
- `GET /api/v1/exercises` → list of exercises from Supabase
- `GET /health` → 200 OK (for Railway health check)
- Add rate limiting: max 10 req/sec on /analyze (FastAPI middleware)

H2.6 Supabase DB Layer `backend/database/supabase_client.py`

- Singleton Supabase client using service role key (backend only)
- `insert_exercise_record(session_id, exercise_name, rep, score, feedback, keypoints, angles)`
- `create_session(user_id)`, `get_session(id)`, `update_session_end(id)`

H2 Exit Gate

`curl -X POST /api/v1/analyze` with test image returns valid JSON with keypoints + score. All 5 exercises score correctly.

H3 Frontend: Next.js + Webcam + Canvas 75 min · 13:45–15:00

H3.1 Webcam Component `src/components/Webcam.tsx`

- Use `navigator.mediaDevices.getUserMedia({video: {facingMode:'user'}})`
- Render video element (hidden) + canvas overlay
- Capture frames: `setInterval(captureFrame, 200)` (5fps to backend)
- `captureFrame()`: draw video→canvas→toDataURL('image/jpeg', 0.7)→send to API
- Handle camera permission denied gracefully with instructions

H3.2 Skeleton Overlay `src/components/SkeletonOverlay.tsx`

- Canvas absolute-positioned over video feed
- Draw 17 keypoints as circles (color by confidence: green/yellow/red)
- Draw skeleton connections (COCO pose pairs: 15 edges)
- Draw angle arcs for the active exercise's key joints
- Color skeleton by score: green ≥80, yellow 60-79, red \<60
- Use `requestAnimationFrame` for smooth rendering

H3.3 Feedback Panel `src/components/FeedbackPanel.tsx`

- Score ring (SVG): 0-100 animated arc, color gradient
- Rep counter: large number display with animation on increment
- Feedback text: latest message with slide-in animation
- Score history: last 10 reps as mini bar chart (canvas)

H3.4 Pages

- `app/page.tsx`: Landing — hero, 5 exercise cards, Start button → /coach
- `app/coach/page.tsx`: Main coach screen — exercise selector, webcam, skeleton overlay, feedback panel, session controls (Start/Pause/End)
- `app/progress/page.tsx`: Session history — table of sessions from Supabase, avg score per exercise, rep counts

H3.5 API Client `src/lib/api.ts`

- `analyzeFrame(frame, exerciseId, sessionId)` → POST to backend /analyze
- `createSession()`, `getSession(id)`
- Use `axios` with timeout 2000ms, retry once on failure
- Store session_id in sessionStorage during active session

H3 Exit Gate

Webcam visible, skeleton draws on camera feed, exercise selector works, feedback updates live.

H4 Integration + Database Wiring 45 min · 15:00–15:45

H4.1 End-to-End Flow

- Start session → POST /sessions → store session_id → begin frame capture loop
- Each analyzed frame → if score changes or rep detected → save to Supabase via backend
- End session → PATCH session end time → redirect to /progress
- Test full flow: start session → do 5 reps → end → verify records in Supabase dashboard

H4.2 Progress Dashboard

- Fetch sessions from Supabase client-side (anon key, public read policy)
- Display: session cards with date, exercise, avg score, reps
- Mini trend chart: last 5 sessions avg score per exercise (canvas bars)

H4.3 Error States

- No camera → guide card with instructions
- Backend unreachable → show "Offline" badge, disable session
- No person detected by YOLO → "Please step back and ensure full body visible"
- Low confidence keypoints → show "Adjust lighting" message

H4 Exit Gate

Full session recorded in DB. Progress page shows past sessions. Error states handled.

H5 Deployment: Vercel + Railway 30 min · 15:45–16:15

H5.1 Backend → Railway

- Create `backend/Dockerfile`: FROM python:3.11-slim, COPY requirements.txt, RUN pip install, COPY ., CMD uvicorn main:app --host 0.0.0.0 --port $PORT
- Push to GitHub (backend/ subdirectory)
- railway.app → New Project → Deploy from GitHub → select backend/ folder
- Add env vars: SUPABASE_URL, SUPABASE_KEY in Railway dashboard
- Note the Railway URL: `https://rehab-coach-backend.up.railway.app`
- Alternative if Railway slow: use `render.com` free tier with Dockerfile

H5.2 Frontend → Vercel

- Push full repo to GitHub
- vercel.com → New Project → import GitHub repo → set Root Directory to `frontend/`
- Add env vars: `NEXT_PUBLIC_API_URL=https://[railway-url]`, Supabase keys
- `vercel deploy --prod` or auto-deploy via GitHub push
- Note Vercel URL for demo: `https://rehab-coach.vercel.app`

H5.3 CORS + Security

- Update FastAPI CORS: `allow_origins=["https://rehab-coach.vercel.app"]`
- Supabase RLS: enable on exercise_records, sessions (anon can read own session by session_id)
- No API keys in frontend code
- Backend: validate all inputs, max frame size 1MB

H5 Exit Gate

Vercel URL loads. Backend health endpoint returns 200. Full flow works from public URL.

H6 Polish + Demo Prep 25 min · 16:15–16:40

- Mobile responsive check on iPhone/Android (coach screen must work)
- Add loading spinner during YOLO inference
- Demo flow: guided intro → squat demo → show score + feedback
- Record 1-min demo video as backup if live demo fails
- Update README with live URL, stack, what it does
- Buffer: test on 2 different machines, different lighting conditions

Buffer: 16:40–17:00

Bug fixes only. If still broken: show demo video + explain architecture.

⚠ Critical Risk Items

- Railway cold start: 30-60sec first request delay → pre-warm by opening /health in browser before demo
- YOLO model download at first run: 6MB, happens automatically, needs internet on Railway
- Browser webcam: HTTPS required for getUserMedia → Vercel provides this automatically
- No person detected: add fallback demo mode with recorded video + pre-computed keypoints

# Enhanced Master Plan

12 Phases (P0–P11) · 48 weeks · Vision-Based Physio Rehab Coach · Enhanced with YOLO + Vercel + Supabase + Research Paper

Enhancement Summary vs Original Plan

Pose estimator: **YOLOv8n-pose** replaces MediaPipe (better occlusion, CLI-trainable, GPU-ready) · DB: **Supabase** (Postgres, free tier, CLI) · Deploy: **Vercel + Railway** · Added: Hackathon MVP phase H0 · Research paper structure integrated into P10 · CLAUDE.md spec added to P0

### Master Gate Checklist

G0Env, governance, CLAUDE.md ready

G1Scope frozen, novelty confirmed

G2Ethics approved, protocol frozen

G3Baselines reproduced on YOLO pipeline

G4Dataset complete, test set frozen

G5Noise model + YOLO estimator decision

G6Unified model validated (val set only)

G7Uncertainty + fairness audit complete

G8Prototype meets latency/privacy/safety

G9Pre-registered evaluation + pilot done

G10Paper submitted + data/code released

G11Project formally closed

P0 Foundations & Governance W1–2

P0.1 CLAUDE.md Setup (NEW)

- Write `CLAUDE.md` at repo root with: project goal, tech stack, file structure, key decisions, run commands, DB schema summary, API contracts
- Write `tasks/todo.md`: phase checklist mirroring this plan
- Write `docs/PROGRESS.md`: updated each phase with what was built
- Write `docs/ENHANCEMENTS.md`: improvements discovered during development

P0.2 Team & Infrastructure

- Assign: ML lead, frontend lead, clinical advisor, ethics lead
- Git repo (GitHub): branch protection, issue tracker mapped to phase IDs
- Python env: pin to 3.11, lockfile via pip-tools
- Experiment tracking: Weights & Biases or MLflow
- GPU: confirm access (Colab Pro / RunPod / local)
- Supabase project: create, schema applied, service key secured
- Vercel project: linked to GitHub, frontend auto-deploy on push
- Railway: backend service created with Dockerfile

P0.3 Research Hygiene

- Zotero or Mendeley reference manager, existing papers imported
- OSF pre-registration template selected
- Lab notebook: Notion or markdown in /docs/lab-notes/
- Naming standards: snake_case files, ISO dates, semantic git commits

G0

New team member reproduces hello-world YOLO inference from repo in \<1 day.

P1 Scope Lock & Literature Consolidation W2–4

P1.1 Scope Decisions

- Exercise set: 8 exercises (Squat, Shoulder Abduction, Bicep Curl, Knee Raise, Lateral Bend, Hip Extension, Lunge, Ankle Dorsiflexion)
- Pose estimator: YOLOv8n-pose (primary) vs YOLOv8m-pose (accuracy comparison) vs MediaPipe (legacy comparison baseline)
- Population: healthy adults phase 1 → impaired movement phase 2
- Platform: web first (Next.js on Vercel), native mobile later
- Reference measurement: Kinovea + clinical goniometer for validation subset
- DB: Supabase Postgres with RLS; keypoints stored as JSONB

P1.2 Literature Consolidation (Gap G1–G8)

- Extend search: Google Scholar, PubMed, IEEE Xplore, arXiv (see Research Paper tab for queries)
- PRISMA flow: screen, include/exclude, extract per-paper table
- Extract: dataset, model, input modality, metric, population, subgroup reporting
- Identify YOLO-pose papers in rehab context (likely few — this IS the gap)
- Update gap list G1–G8: confirm no paper closed them since original review
- Store: `docs/literature/evidence_table.csv` with all extracted fields

P1.3 Hypotheses

- **H1**: YOLOv8n-pose achieves \<8° MAE on joint angles vs goniometer for 6/8 exercises
- **H2**: Exercise quality model on YOLO keypoints agrees with physiotherapists (ICC > 0.75)
- **H3**: Real-time feedback (5fps, \<300ms latency) achieves non-inferior form quality vs no feedback
- **H4**: Performance gap across skin-tone/age subgroups \<10% after mitigation
- Analysis plan: primary outcome ICC, Bland-Altman, mixed-effects ANOVA; Bonferroni correction for multiple exercises

G1

Supervisor/clinical advisor signs off scope. No paper closes G1–G8.

P2 Ethics, Protocol & Recruitment W3–8

#### P2.1 Ethics & Legal

- Submit IRB/ethics protocol
- Informed consent: video, demographic, data sharing (separate)
- GDPR/DPDP compliance: pseudonymization, retention schedule
- Safety plan: stopping rules, adverse event reporting
- Written non-medical-device statement

#### P2.2 Collection Protocol

- Exercise scripts: correct + 3 incorrect variants per exercise
- Setup: front cam, 2m distance, 3 lighting conditions (bright/dim/backlit)
- Devices: iPhone 13+, Android mid-range, webcam (browser)
- Metadata schema: age, skin tone (ITA scale), BMI category, clothing type, impairment
- Supabase table: participant_metadata (pseudonymized)

#### P2.3 Annotation Design

- Clinician rubric: 5-point scale per form aspect per exercise
- 2 independent raters, blinded, adjudication at \<ICC 0.70
- Tool: custom annotation UI or Label Studio

#### P2.4 Recruitment

- Min n=15 per subgroup (skin tone × 4, age band × 3, impaired × 1)
- Partner clinic(s) secured in writing
- Community outreach for underrepresented groups

G2

Ethics approved. Protocol frozen. Supabase schema for data collection live.

P3 Baseline Reproduction on Public Benchmarks W4–8 (parallel P2)

P3.1 Public Datasets

- UI-PRMD: 10 exercises, 10 subjects, depth+RGB+skeleton
- KIMORE: 5 exercises, 78 subjects, Kinect skeleton
- IRDS (InfraRed Depth Skeleton): supplement
- Convert all to YOLO-pose keypoint format (COCO 17-point) using skeleton converters
- Store processed data: `data/benchmarks/{ui_prmd, kimore, irds}/`

P3.2 YOLO Baseline (Enhancement vs Original Plan)

- Run YOLOv8n-pose on UI-PRMD RGB frames → extract 17 keypoints
- Compare YOLO keypoints vs ground-truth skeleton: MAE, RMSE per joint
- Heuristic angle threshold baseline (no ML, rule-based)
- ST-GCN regression baseline trained on YOLO keypoints
- Re-implement 2 published methods, verify within tolerance
- Cross-validation by subject (leave-one-out)

P3.3 Evaluation Harness

- Single script: `python evaluate.py --model [name] --dataset [name]`
- Outputs: MAE, RMSE, Spearman, AUROC, calibration, per-subgroup table
- Results logged to W&B + CSV, seed fixed
- Leakage audit: subject-level splits enforced

G3

YOLO baselines on UI-PRMD reported. Harness frozen, used unchanged for all phases.

P4 Data Collection & Annotation W8–20

- P4.1 Pilot: 3-5 volunteers, test recording protocol, fix issues, freeze protocol version
- P4.2 Main collection: recruit per strata, record all exercises + variants, weekly quality audit
- P4.3 Annotation: 2 clinicians per video, ICC threshold, adjudication, version lock
- P4.4 Dataset engineering: pseudonymize, Supabase storage for keypoints+labels (JSONB), create participant-level splits (train/val/test/held-out-device/held-out-exercise), freeze test set hash, write datasheet
- Test set: FROZEN before any model tuning. Hash recorded in `docs/data/test_set_hash.txt`
- Upload to Supabase storage bucket: raw videos (gated) + extracted keypoints (open)

G4

n targets met per stratum. ICC acceptable. Test set frozen in Supabase.

P5 Pose Pipeline Validation & Noise Characterization W10–16

- P5.1 Run YOLOv8n-pose, YOLOv8m-pose, MediaPipe on all videos; store keypoints + confidence
- P5.2 Validity: joint angle MAE vs goniometer reference, ICC, Bland-Altman, broken down by exercise/joint/angle range/device/lighting/clothing
- P5.3 Failure analysis: catalogue occlusion, keypoint swaps, foot loss, loose clothing; plausibility checks (bone length variance, angle limits, temporal jumps)
- P5.4 Fit empirical noise model for data augmentation (per-joint Gaussian with heteroskedastic variance)
- P5.5 Estimator decision: compare YOLO vs MediaPipe on accuracy + subgroup behavior + latency + on-device feasibility
- Expected finding: YOLOv8n-pose better on occlusion + GPU, MediaPipe better on mobile CPU

G5

Noise model validated on held-out recordings. Estimator selected with documented rationale.

P6 Model Development W14–26

P6.1–6.3 Architecture & Training

- Feature engineering: root-centering, torso scaling, angle/velocity/segment-length features
- Architectures: (a) Per-exercise ST-GCN on YOLO keypoints, (b) Unified ST-GCN with exercise embedding, (c) Contrastive pretraining variant, (d) Transformer-over-joints
- Pretrain on public benchmark skeletons → fine-tune on own YOLO keypoints
- Noise-aware augmentation from P5 noise model
- YOLO-specific: augment with keypoint dropout (simulate occlusion), confidence weighting
- Loss: smooth L1 for regression, ordinal cross-entropy for quality classification

P6.4 Gap Closure Experiment (G1 → Close)

- Paired experiment: clean depth skeleton vs YOLO phone keypoints vs YOLO + noise mitigation
- Report gap closure ratio with 95% CIs: (score_yolo_mitigated - score_yolo_raw) / (score_depth - score_yolo_raw)
- Target: >60% gap closure on primary exercises
- Held-out device + held-out exercise reported separately

G6

Validation targets met on val set. No test set touched. W&B experiments logged.

P7 Uncertainty, Personalization & Fairness W20–30

- P7.1 Input quality gate: Ready/Adjust/Unsure states based on YOLO confidence scores
- P7.1 Calibration: reliability diagrams, ECE, conformal prediction intervals
- P7.2 Personalization: reference repetition onboarding → personal baseline template; prescription-aware limits
- P7.3 Fairness audit: subgroup metrics at participant level, mixed-effects analysis (participant random effects + device/lighting covariates)
- Mitigations: colour/illumination augmentation, test-time normalization, estimator choice per subgroup
- P7.4 Safety: red-flag rules (pain/dizziness/unsafe movement) → halt + human referral
- Clinician review of all auto-generated feedback wording

G7

Miss-rate and subgroup gap documented vs targets. Mitigations decision recorded.

P8 Feedback Engine & On-Device Prototype W22–34

- P8.1 Export: ONNX (backend YOLO) + TFLite (mobile); INT8 quantization; verify numerical parity
- P8.1 Latency targets: \<200ms/frame backend, \<100ms mobile, >10 FPS camera pipeline
- P8.2 App features: webcam + framing guide, exercise selection, rep counter, single-correction feedback, session summary, clinician export
- P8.2 Accessibility: large text, audio-only mode, colour-blind skeleton, seated-exercise mode
- P8.3 Privacy: YOLO inference server-side only by default; opt-in keypoint upload; camera-active indicator; delete-my-data via Supabase RLS
- P8.4 Vercel deploy (frontend) + Railway deploy (FastAPI + YOLO model); Supabase DB hosted
- P8.5 Usability: 5-8 user tests including older adults; SUS baseline score >70

G8

Latency/FPS/size met. No video leaves device by default. Zero critical safety defects. Live on Vercel.

P9 Evaluation Studies & Pilot W30–40

- P9.1 Pre-register analysis plan on OSF before unlocking test set
- P9.1 Run each system once on frozen test set; no tuning after
- P9.2 Clinical agreement: ICC, weighted kappa, Bland-Altman vs inter-clinician ceiling
- P9.3 Pilot feedback effect: randomized/crossover design, 20+ participants, 4-week adherence
- P9.4 Stress tests: lighting, clothing, angle, distance, occlusion, multiple people, low-end device
- P9.5 Negative results: document everything that failed, with reasons (included in paper)

G9

All pre-registered analyses executed. Deviations documented. Paper-ready results locked.

P10 Research Paper, Dataset & Code Release W36–46

- P10.1 Manuscript: full structure as per Research Paper tab; target venues: JNER, NPJ Digital Medicine, CVPR Workshop on Health
- Figures: YOLO pipeline diagram, gap-closure chart, risk-coverage curve, subgroup forest plot, failure gallery
- Limitations: single site, YOLOv8n accuracy limits, short pilot, simulated impairments
- P10.2 Release: de-identified YOLO keypoints + labels + datasheet (CC BY 4.0); raw video if consented; model weights; one-command reproduction
- P10.2 Model card: intended use (research/physio coaching), limits (not medical device), subgroup results, failure modes
- P10.3 Preprint (arXiv), journal/conference submission, plain-language summary for clinicians

G10

Submitted. GitHub release + Supabase dataset published. Model card live.

P11 Closeout & Next Steps W46–48

- Final checklist reconciliation. Unchecked items documented.
- Archive data per retention plan. Delete what must be deleted.
- Retrospective: schedule variance, what worked, lessons.
- Future backlog: multi-site trial, 3D lifting (YOLO3D), clinician dashboard, multilingual, regulatory pathway (SaMD/FDA)
- YOLO version migration plan: pin current version, create regression test suite for version bumps

G11

All gaps G1–G8 have documented results. Project formally closed.

# System Architecture

## System Overview

```mermaid
graph TB
    subgraph Client["🌐 Browser · Vercel CDN"]
        A[Next.js 14 App] --> B[Webcam Component]
        B --> C[Frame Capture · 5fps]
        C --> D[Canvas Skeleton Overlay]
        A --> E[Progress Dashboard]
    end

    subgraph API["⚡ FastAPI · Railway"]
        F["/api/v1/analyze"] --> G["YOLOv8n-pose\n17 Keypoints"]
        G --> H["Angle Calculator\nper-exercise"]
        H --> I["Scoring Engine\n0–100 rule-based"]
        I --> J["Feedback Generator\ncorrective cues"]
    end

    subgraph DB["🗄 Supabase · Postgres"]
        K[(sessions)]
        L[(exercise_records)]
        M[(exercises)]
        N[(participant_metadata)]
    end

    C -->|"base64 JPEG · HTTPS"| F
    J -->|"keypoints + score + feedback"| D
    API -->|"insert records"| L
    API -->|"read config"| M
    E -->|"anon key · RLS"| DB

    style Client fill:#0f1629,stroke:#1e2d4a,color:#c8d4ee
    style API fill:#0f1629,stroke:#1e2d4a,color:#c8d4ee
    style DB fill:#0f1629,stroke:#1e2d4a,color:#c8d4ee
    
```

## Data Flow (Single Frame Analysis)

```mermaid
sequenceDiagram
    participant B as Browser
    participant F as FastAPI
    participant Y as YOLOv8-pose
    participant S as Supabase

    B->>+F: POST /analyze {frame_b64, exercise_id, session_id}
    F->>F: decode base64 → cv2 image
    F->>+Y: model.predict(image, conf=0.5)
    Y-->>-F: keypoints[17] with (x,y,conf)
    F->>F: calc_angles(keypoints, exercise_id)
    F->>F: score_rep(angles, exercise_id)
    F->>F: detect_rep(angle_history)
    F->>S: insert exercise_record if rep detected
    F-->>-B: {keypoints, angles, score, feedback, rep_count, overlay_data}
    B->>B: draw skeleton on canvas
    B->>B: update score ring + feedback text
    
```

## Project File Structure

```
rehab-coach/
├── frontend/                    Next.js 14 → Vercel
│   ├── src/app/
│   │   ├── page.tsx             Landing page + exercise cards
│   │   ├── coach/page.tsx      Main coach: webcam + feedback
│   │   └── progress/page.tsx  Session history dashboard
│   ├── src/components/
│   │   ├── Webcam.tsx           getUserMedia, frame capture
│   │   ├── SkeletonOverlay.tsx  Canvas, 17 keypoints, connections
│   │   ├── FeedbackPanel.tsx    Score ring, rep counter, cue text
│   │   ├── ExerciseSelector.tsx 5 MVP exercises, descriptions
│   │   └── SessionControls.tsx  Start/Pause/End session
│   ├── src/lib/
│   │   ├── api.ts               axios client, analyzeFrame()
│   │   ├── supabase.ts          client with anon key
│   │   └── exercises.ts         exercise definitions + COCO joint map
│   └── .env.local               NEXT_PUBLIC_API_URL, SUPABASE keys
│
├── backend/                     FastAPI → Railway (Docker)
│   ├── main.py                  FastAPI app, CORS, all routes
│   ├── models/
│   │   ├── yolo_pose.py         YOLOv8n-pose inference wrapper
│   │   ├── angle_calculator.py  3-point angle, per-exercise extractors
│   │   ├── scorer.py            score_rep(), detect_rep() angle tracking
│   │   └── feedback.py          score→message, worst-angle-first
│   ├── database/
│   │   └── supabase_client.py   service key, insert_record(), sessions
│   ├── exercises/
│   │   └── definitions.json     per-exercise: joints, angle targets, messages
│   ├── Dockerfile               python:3.11-slim, YOLO auto-downloads
│   └── requirements.txt
│
├── docs/
│   ├── MASTER_PLAN.md           this document (source)
│   ├── ENHANCEMENTS.md          improvements discovered during dev
│   ├── PROGRESS.md              updated each phase: what was built
│   └── RESEARCH_PAPER.md        full paper draft
│
├── CLAUDE.md                    AI agent context: stack, commands, schema
├── tasks/todo.md                phase checklist
└── README.md
    
```

## ML Model Architecture

```mermaid
graph LR
    A["📱 Phone RGB Frame\n480×640px"] --> B["YOLOv8n-pose\npre-trained COCO"]
    B --> C["17 Keypoints\n(x,y,conf)"]
    C --> D["Angle Calculator\n8 per-exercise\nangle sets"]
    D --> E["Feature Vector\nangles + velocities\n+ segment lengths"]
    E --> F{Training Phase}
    F -->|"Research P6"| G["ST-GCN Regressor\nfine-tuned on\nown dataset"]
    F -->|"MVP Hackathon"| H["Rule-based Scorer\nthreshold deviation\npenalty"]
    G --> I["Quality Score\n0–100 + per-aspect"]
    H --> I
    I --> J["Feedback Generator\ncorrective cue text"]
    
```

# Tech Stack

Chosen for hackathon speed, CLI accessibility, free tiers, and long-term research viability.

FE Frontend

| **Framework** | Next.js 14 (App Router) |
| --- | --- |
| **Language** | TypeScript |
| **Styling** | Tailwind CSS |
| **Camera** | Web API: getUserMedia |
| **Rendering** | Canvas API (skeleton) |
| **HTTP** | axios |
| **Deploy** | Vercel (auto from GitHub) |

BE Backend

| **Framework** | FastAPI + Uvicorn |
| --- | --- |
| **Language** | Python 3.11 |
| **Pose ML** | **YOLOv8n-pose** (ultralytics) |
| **Image** | OpenCV (headless) |
| **Math** | NumPy |
| **Validation** | Pydantic v2 |
| **Deploy** | Railway (Docker) |

## Database: Supabase (Postgres)

Why Supabase

Free tier · Hosted Postgres · REST + realtime + storage · CLI: `npx supabase` · Python SDK + JS SDK · RLS built-in · Easy to use from CLI and code

### Schema SQL

```
-- Run in Supabase SQL Editor

CREATE TABLE exercises (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  target_joints TEXT[],
  scoring_config JSONB,     -- {joint: {min,max,weight}, ...}
  instructions TEXT[]
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT,             -- pseudonymized or anon
  exercise_set TEXT[],
  started_at TIMESTAMPTZ DEFAULT now(),
  ended_at TIMESTAMPTZ,
  status TEXT DEFAULT 'active'
);

CREATE TABLE exercise_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID REFERENCES sessions(id) ON DELETE CASCADE,
  exercise_name TEXT NOT NULL,
  rep_number INT,
  score FLOAT,              -- 0–100
  feedback TEXT,
  keypoints JSONB,          -- [{x,y,conf}, ...] × 17
  angles JSONB,             -- {knee_angle: 92.3, ...}
  recorded_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exercise_records ENABLE ROW LEVEL SECURITY;

-- Anon can read own session by session_id
CREATE POLICY "read_own_session" ON sessions
  FOR SELECT USING (true);  -- tighten in production
```

## YOLO vs MediaPipe Decision

| Criterion | YOLOv8n-pose ✓ | MediaPipe Pose |
| --- | --- | --- |
| CLI trainable | Yes `yolo train` | No (fine-tune only) |
| Occlusion handling | Better | Weaker |
| GPU inference | Native CUDA | Limited |
| Mobile CPU | Heavy (nano ok) | Optimized |
| Keypoints | 17 (COCO) | 33 (BlazePose) |
| Setup | `pip install ultralytics` | `pip install mediapipe` |
| Model size | 6MB (nano) | \~25MB |
| Research extensibility | Custom training | Black box |

Decision: YOLOv8n-pose for backend server inference

Use MediaPipe only as comparison baseline in P3. YOLO is trainable on our custom dataset in P6, closing G7 (custom-trained model gap).

## Key Commands Cheatsheet

```
# Backend dev
cd backend && source venv/bin/activate
uvicorn main:app --reload --port 8000

# Test YOLO inference
python -c "from ultralytics import YOLO; m=YOLO('yolov8n-pose.pt'); print(m.info())"

# Frontend dev
cd frontend && npm run dev

# Supabase CLI
npx supabase login
npx supabase db push

# Deploy
vercel --prod                     # frontend
railway up                        # backend via CLI

# Research: train custom YOLO pose model (P6)
yolo pose train data=rehab_pose.yaml model=yolov8n-pose.pt epochs=100 imgsz=640

# Evaluate
python evaluate.py --model yolo_nano --dataset ui_prmd --seed 42
```

# Research Paper Structure

Single paper combining all prior research + new contributions. What we found · Where the gap is · What we implemented.

What Makes This Paper Unique / Novel Contribution

**First study** to: (1) validate YOLOv8-pose specifically for physiotherapy exercise quality scoring on phone RGB; (2) characterize the depth-to-phone keypoint transfer gap with explicit closure metrics; (3) report fairness subgroup results (skin tone × age × impairment) in a rehab coaching context; (4) release a labeled phone-RGB rehab dataset with YOLO keypoints + clinical scores.

## Paper Structure (Full)

§0 Abstract (250 words) Write last

- **Background**: Vision-based rehab coaching gap — models trained on depth cameras fail on phone RGB
- **Objective**: Develop and validate YOLOv8-pose pipeline for exercise quality scoring from phone camera
- **Methods**: n= participants, 8 exercises, YOLOv8n-pose keypoints, ST-GCN scoring, clinical agreement study
- **Results**: MAE X°, ICC Y (CI), gap closure Z%, subgroup gap \<10% after mitigation
- **Conclusions**: Phone-RGB viable for rehab coaching with YOLO + noise mitigation; fairness gaps exist
- Keywords: physiotherapy AI, pose estimation, exercise quality, YOLOv8, mobile health

§1 Problem Statement \~300 words

- Musculoskeletal conditions: 1.71B affected globally (WHO 2021); physiotherapy access gap especially in LMICs
- Digital coaching potential: Kaia Health, Hinge Health market evidence
- Critical gap: existing AI models require depth cameras or lab-grade sensors — not available on consumer phones
- Consequence: patients exercising incorrectly without real-time correction → poor outcomes, re-injury
- Research questions RQ1–RQ5: (1) YOLO accuracy vs goniometer; (2) quality model agreement with clinicians; (3) transfer gap magnitude; (4) fairness across subgroups; (5) feedback effect on form quality

§2 Introduction: Territory → Niche → Purpose \~800 words

- **Territory (past)**: Graph-convolutional models (ST-GCN, DGNN) on UI-PRMD and KIMORE benchmarks; depth-camera rehab coaching (Kaia, Hinge); MediaPipe in fitness apps
- **Gap (niche)**: No study tests YOLO-pose for rehabilitation exercise scoring; no study reports RGB-only phone performance vs clinical ground truth; fairness not tested in rehab AI
- **Purpose**: This study closes the niche by: validating YOLOv8n-pose for 8 rehab exercises, measuring the depth-to-phone keypoint transfer gap, applying noise-aware training to close the gap, and reporting fairness results across 4 skin-tone bands
- Novelty statement: "To our knowledge, this is the first study to..."

§3 Literature Review \~2000 words

- **§3.1 Datasets**: UI-PRMD (Vakanski 2018), KIMORE (Capecci 2019), IRDS, IntelliRehab; discuss lab vs real-world gap
- **§3.2 Pose Estimation**: OpenPose (Cao 2017), MediaPipe BlazePose (Bazarevsky 2020), YOLOv8-pose (Jocher 2023), ViTPose (Xu 2022); compare on rehab-relevant metrics
- **§3.3 Exercise Quality Models**: ST-GCN (Yan 2018), DGNN, contrastive learning approaches; performance on KIMORE/UI-PRMD
- **§3.4 Clinical Evidence**: Kaia app (ICC 0.828) — only 6 exercises; Hinge Health; Sword Health (vendor claims)
- **§3.5 Impaired Movement**: post-stroke model failure at chance (∼50%); no impaired-specific training
- **§3.6 Fairness**: pose estimators barely tested across skin tone, age, body type; no rehab study reports subgroup results
- **§3.7 Gap Table**: G1–G8 mapped to literature, each with citation evidence of absence

§4 Methodology \~2500 words

- **§4.1 Study Design**: mixed-methods (validity study + clinical agreement + pilot RCT); pre-registered on OSF
- **§4.2 Pose Pipeline**: YOLOv8n-pose, input resolution, preprocessing, keypoint confidence threshold, temporal smoothing
- **§4.3 Data Collection**: participant demographics, devices, environments, protocol, reference measurements
- **§4.4 Annotation**: clinician rubric, 2-rater design, ICC, adjudication
- **§4.5 Model Training**: ST-GCN with exercise embedding, noise-aware augmentation from P5 noise model, pretrain→finetune strategy
- **§4.6 Evaluation**: MAE, RMSE, ICC, Bland-Altman, gap closure ratio, risk-coverage, subgroup analysis
- **§4.7 Web Scraping / Web Search Method**: literature search queries (Google Scholar, PubMed, IEEE Xplore, arXiv), PRISMA flow, inclusion criteria

§5 Results \~1500 words

- §5.1 Pose validity: MAE per joint, ICC vs goniometer, Bland-Altman limits by exercise
- §5.2 Transfer gap: clean depth vs phone YOLO vs phone YOLO + mitigation (gap closure ratio with 95% CI)
- §5.3 Quality model: ICC vs clinicians, comparison to inter-clinician ceiling
- §5.4 Fairness: subgroup table (skin tone × age × impairment), forest plot of ICC differences
- §5.5 Pilot: form quality improvement, adherence rate, SUS score
- §5.6 System performance: latency by device tier, FPS, battery
- Failure gallery: representative failure cases with root causes

§6 Discussion + Conclusion \~1200 words

- §6.1 Principal findings: "The findings clearly show that \[1\] YOLOv8n-pose achieves clinically acceptable accuracy... \[2\] noise-aware training closes X% of the depth-to-phone gap..."
- §6.2 Explanation: why YOLO outperforms MediaPipe on occlusion, training extensibility
- §6.3 Comparison to prior work: vs Kaia ICC 0.828, vs UI-PRMD baseline results
- §6.4 Limitations: single site, YOLOv8n accuracy ceiling, short pilot (4 weeks), simulated impairments in phase 1, not a certified medical device
- §6.5 Conclusion: phone-RGB + YOLOv8-pose + noise mitigation achieves clinician-level agreement; fairness gaps require ongoing monitoring
- §6.6 Future: multi-site, 3D lifting, YOLOv9/10 upgrades, FDA SaMD pathway assessment
- Acknowledgements: clinical partners, ethics board, participants
- References: APA 7th, 40–60 citations, all verified against full text

## Search Queries for Literature

```
# Google Scholar / PubMed / IEEE Xplore / arXiv
"exercise quality assessment" "pose estimation" "physiotherapy"
"YOLO pose" "rehabilitation" OR "physical therapy"
"MediaPipe" "exercise" "clinical" "agreement"
"ST-GCN" "skeleton" "exercise quality"
"UI-PRMD" OR "KIMORE" exercise dataset
"pose estimation" "fairness" "skin tone" OR "subgroup"
"phone camera" "joint angle" "goniometer" validation
"vision based physiotherapy" mobile "deep learning"
```