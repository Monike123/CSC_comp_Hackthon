# Agent Coordination - RehabCoach.AI

**Purpose**: Zero-collision parallel workflow between **Antigravity (Full Web App)** and **OpenCode / Big Pickle (Research, `D:\RehabCoachData` ML Pipeline & `docs/RESEARCH_PAPER.md`)**.

---

## Locked Environment & Architectural Facts (27 Nov 2026)
- **Supabase Active Project:** Name `ResQ Route`, Project Ref `lavmyxgvjxiohidmzcrl`, Region `ap-south-1`, URL `https://lavmyxgvjxiohidmzcrl.supabase.co` (PostgreSQL `17.6.1.063`). **Dedicated isolated schema `rehabcoach`** (`rehabcoach.exercises`, `rehabcoach.rehab_patients`, `rehabcoach.rehab_plans`, `rehabcoach.plan_tasks`, `rehabcoach.sessions`, `rehabcoach.exercise_records`) so `ResQ Route`'s `public.*` tables are untouched; RLS + role grants enabled. Note: Supabase Dashboard -> Settings -> Data API -> Exposed schemas must include `rehabcoach` for PostgREST access.
- **D: Drive Dataset Folder:** `D:\RehabCoachData` already exists on disk (`D:\` has `8.91 GB` free; keep downloaded datasets <= `3.0 GB` using skeleton/CSV subsets rather than multi-GB raw videos).
- **10 Exercise Modules (5 Core + 5 Clinical Beta):**
  - Core: `squat`, `bicep_curl`, `shoulder_press`, `lateral_raise`, `lunge`
  - Clinical Beta (from `Research/Physiotherapy Terminology and Clinical Practices.pdf`): `knee_extension` (OKC), `hip_abduction` (OKC Frontal), `calf_raise` (CKC), `trunk_flexion` (CKC Lumbar Hinge), `sit_to_stand` (CKC Functional)
- **Python Environment:** Root `.venv\Scripts\python.exe` (`Python 3.12.8`, `PyTorch 2.15.0+cpu`, `ultralytics`, `scipy`, `numpy`).
- **Local Test Ports Rule:** Do NOT leave local servers running. When local Wi-Fi testing is explicitly requested, bind ONLY to unused ports `4200` (Next.js) and `8200` (FastAPI).

---

## Antigravity Lane (EXCLUSIVE — Web App + Auth + Analytics + Live Deploy)
- Status: `[in-progress]` Expanding backend/frontend to 10 modules, adding PBKDF2-SHA256 `/api/v1/auth/*` (instant signup, 18+ age check, Privacy/Terms/Consent persistence, zero SMTP error), 3-step `/onboarding` walkthrough, `/legal/{privacy,terms,consent}`, `/dashboard` per-session & per-exercise SOAP analytics, strict anti-slop `oklch()` UI polish per `AI UI_UX & Frontend Design Master Prompt.md`, and pushing live to GitHub/Vercel/Render.
- Claimed Files (DO NOT EDIT by OpenCode): `backend/**`, `frontend/**`, `render.yaml`, `README.md`.

---

## OpenCode (Big Pickle) Lane (EXCLUSIVE — Research Paper + `D:\RehabCoachData` Pipeline + Hypothesis Testing)
- Status: `[ready-for-pickup]` Execute everything below independently without touching `backend/` or `frontend/`:

### Task 1: `docs/DATASET_DOWNLOAD_D_DRIVE.md` [NEW]
Write an exact user guide for `D:\RehabCoachData` (`8.91 GB` free cap -> `<= 3.0 GB` target):
- Exact subdirectories: `D:\RehabCoachData\rehab24_6`, `D:\RehabCoachData\kimore`, `D:\RehabCoachData\ec3d`, `D:\RehabCoachData\ui_prmd`
- Exact official download sources & PowerShell verification scripts (`Test-Path`, disk usage check)
- Canonical 17-COCO joint mapping rules converting KIMORE (25 joints) / UI-PRMD (22/39 joints) / REHAB24-6 (26 joints).

### Task 2: `ml/` Competition Model & Hypothesis Testing Pipeline [NEW]
Build clean, self-contained CPU-runnable Python scripts under `ml/`:
1. `ml/one_euro_filter.py`: Implement Casiez et al. (2012) speed-adaptive 1€ filter (`min_cutoff=1.0`, `beta=0.05`, `d_cutoff=1.0`) + assertion self-check verifying jitter drop without lag.
2. `ml/dataset_loader.py`: Load canonical `(T, 17, 3)` COCO sequences + biomechanical `(angles, angular_velocities)` from `D:\RehabCoachData` when present, AND provide a physically realistic **synthetic rehab kinematics generator fallback** (squat/curl/hinge with injected compensation modes + pose jitter) so `ml/` runs end-to-end immediately before manual dataset downloads finish. Enforce strict **Leave-One-Subject-Out (LOSO)** split functions (`make_loso_splits`).
3. `ml/train_biokin_stgcn.py`: Lightweight PyTorch dual-head spatial-temporal model (`BioKinSTGCN`: spatial graph conv with learnable sparse compensation residual $\Delta A_{\text{comp}}$ + BiLSTM temporal encoder -> scalar quality score `0..100` Smooth L1 + 5-class compensation logits BCE). Train cleanly on CPU and export `ml/artifacts/biokin_stgcn.onnx` + `ml/artifacts/biokin_stgcn.pt`.
4. `ml/evaluate_hypotheses.py`: Run automated ablation & hypothesis checks, printing & saving `ml/artifacts/hypothesis_report.json` with exact observed values (strictly tagged `data_source: "synthetic_smoke"` vs `"D_drive_real"` so zero synthetic metric is ever mislabeled as real human patient data):
   - **H1:** 1€ filter reduces static keypoint jitter MAE (`>= 30%`) while preserving dynamic turning-point fidelity.
   - **H2:** Subject-disjoint LOSO reveals realistic generalization gap vs. leaked random split, and adding explicit joint-angle + velocity streams reduces LOSO error degradation compared to raw XYZ coordinates alone.
   - **H3:** Injecting monocular RGB keypoint dropout + Gaussian angle noise augmentation improves OOD noise robustness under corrupted test sequences.

### Task 3: `docs/RESEARCH_PAPER.md` [ENHANCE EXHAUSTIVELY]
Read `Research/Vision Physiotherapy Rehabilitation Coach Research.pdf`, `Research/Physiotherapy Terminology and Clinical Practices.pdf`, `Research/Vision-Based Physiotherapy..._Claude.md`, and `Research/deep-research-report_chatgpt.md`. Expand `docs/RESEARCH_PAPER.md` into an exhaustive, publication-grade manuscript following IMRaD + Systems Engineering structure:
- Include **6 pure Mermaid diagrams** (`flowchart`, `stateDiagram-v2`, `sequenceDiagram`, `xychart-beta` — zero unsupported syntax).
- Include **10 full evidence/analytical tables** (Gaps G1–G8, AAOS/AMA/CDC Soucie ROM norms, 11 pose backbones, REHAB24-6 concurrent MAE, 13-model KIMORE meta-analysis + DerSimonian-Laird moderation, 5 LOSO/OOD audits, RepCounting benchmarks, 12-hardware MTP latency budget, 11 public datasets, 9 clinical trials VERITAS/Rise-uP/ReHub/UINCARE/Kemtai/Exer AI).
- Include full step-by-step **first-principles mathematical derivations** (normalization, 1€ filter, clamped arccos goniometry, phase-aware `RepCounter` automaton proving why naive frame averaging fails `62.5 -> 100.0`, $\Delta A_{\text{comp}}$ ST-GCN + Huber loss).
- Include exact documentation of **RehabCoach.AI's 10 clinical modules**, legal/safety/18+ triage (Silbernagel NPRS, APTA/SOAP, ACSM/THA/BLT precautions).
- Cite observed outputs from `ml/evaluate_hypotheses.py` transparently labeled `[SYNTHETIC_SMOKE]` vs `[PENDING_PILOT]` + 65+ verified references.
