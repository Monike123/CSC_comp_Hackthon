# RehabCoach.AI 🦾
> **Real-Time Vision-Based Physiotherapy & Rehabilitation Coach**  
> *Track Form. Prevent Injury. Recover Faster.*

Built for the **CSC Hackathon 2026**.

---

## 🌟 Overview

**RehabCoach.AI** transforms any device webcam into a clinical-grade physiotherapy assistant. Powered by **YOLOv8n-pose** running at 5 FPS, it extracts 17 COCO skeletal keypoints, computes 3-point joint angles with mathematical precision, evaluates repetitions using a peak-valley hysteresis state machine, and provides instant audio-visual **Knowledge of Performance (KP)** feedback.

- **Zero Wearables Required:** Works with commodity RGB webcams (`getUserMedia`).
- **Clinical ROM Targets:** Biomechanically anchored angular thresholds for Squat, Bicep Curl, Shoulder Press, Lateral Raise, and Lunge.
- **Form Alert System:** Real-time red/amber/green skeletal overlays and corrective prompts when score drops below 50.
- **Cloud Telemetry:** Persists repetition telemetry, joint angles, and clinical scores to **Supabase PostgreSQL** with Row-Level Security.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Browser ["Client: Next.js 14 App"]
        Cam["Webcam (getUserMedia)"] -->|5 FPS JPEG| Canvas["HTML5 Canvas Overlay"]
        Canvas -->|Keypoints & Angle| UI["Real-time KP Feedback & Score Ring"]
    end

    subgraph Backend ["Inference API: FastAPI + YOLOv8n-pose"]
        API["/api/v1/analyze"] --> Yolo["YOLOv8n-pose (6.5MB)"]
        Yolo --> Angles["3-Point Clamped Arccos Vector Math"]
        Angles --> Scorer["Clinical ROM Scorer (2 pts/deg penalty)"]
        Scorer --> Reps["Hysteresis Repetition Counter"]
        Reps --> Feedback["Clinical KP Rule Engine"]
    end

    subgraph Database ["Cloud Persistence: Supabase"]
        PG["PostgreSQL 15 (RLS Enabled)"]
        Table1["exercises"]
        Table2["sessions"]
        Table3["exercise_records"]
    end

    Cam -.->|Base64 POST| API
    Feedback -.->|JSON Response| UI
    Reps -.->|On Rep Completed| PG
    UI -.->|Review History| Table2
```

---

## 🛠️ Tech Stack

| Layer | Technology | Key Capabilities |
| :--- | :--- | :--- |
| **Frontend** | **Next.js 14 (App Router)**, React 18, Tailwind CSS | 60 FPS HTML5 Canvas skeleton overlay, in-flight frame locking, dark mode |
| **Vision Inference** | **FastAPI**, **YOLOv8n-pose** (`ultralytics`), OpenCV | 17 COCO keypoints, confidence gating ($\ge 0.5$), clamped arccos dot-product |
| **Biomechanics** | Deterministic Hysteresis State Machine | Peak/valley inflection detection, 2 pts/deg ROM penalty, worst-angle KP prioritization |
| **Database** | **Supabase (PostgreSQL 15)** | Real-time session analytics, rep-by-rep records, Row-Level Security |
| **Deployment** | **Render.com** (Docker) + **Vercel** | Automated CI/CD, containerized CPU PyTorch, pre-baked model weights |

---

## 🚀 Quickstart Local Setup

### 1. Prerequisites
- **Python 3.10–3.12**
- **Node.js 18+ & npm**

### 2. Backend Setup
```bash
# Clone the repository
git clone https://github.com/monike123/CSC_comp_Hackthon.git
cd CSC_comp_Hackthon

# Create and activate virtual environment
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install backend dependencies
pip install -r backend/requirements.txt

# Run backend API server
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
Backend healthcheck will be available at: `http://localhost:8000/health`

### 3. Frontend Setup
```bash
# In a new terminal:
cd frontend

# Install frontend dependencies
npm install

# Run Next.js development server
npm run dev
```
Open your browser at: `http://localhost:3000`

---

## 🛡️ Security & Privacy
- **Client-Side Camera Privacy:** Video streams remain in memory; only compressed base64 frames are analyzed and never stored to disk.
- **Row-Level Security (RLS):** Supabase tables enforce public read/write boundaries with sanitized schemas.
- **Rate-Limited API:** Backend limits bursts to 20 req/s and enforces a strict 2MB request payload cap.

---

## 📄 Research & Evidence Base
Comprehensive research synthesis and clinical benchmarks are documented in:
- [`docs/RESEARCH_PAPER.md`](docs/RESEARCH_PAPER.md) — 54-reference unified research paper on vision-based rehabilitation.
- [`docs/DATA_STRATEGY.md`](docs/DATA_STRATEGY.md) — Multi-dataset benchmarking protocol across KIMORE, UI-PRMD, and REHAB24-6.
- [`docs/MASTER_PLAN.md`](docs/MASTER_PLAN.md) — Complete 48-week production roadmap.

---

## 👥 Authors
- **Monike & Antigravity AI** — Hackathon Team (2026)
