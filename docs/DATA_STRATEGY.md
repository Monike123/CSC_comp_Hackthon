# Data Strategy — RehabCoach.AI

`SUMMARY`: Two-stage data design. **Hackathon MVP (Today)** requires **0 training data** (COCO-pretrained YOLOv8n-pose + clinical ROM rules). **Research Phase (W1–W20)** combines 7 public benchmarks for pretraining/LOSO audits with a new **paired phone-RGB + goniometer + demographic** dataset (`n >= 60`) to close Gaps `G1–G7`.

---

## 1. Data Needed Per Component

| Component | Phase | Data Needed | Source |
|---|---|---|---|
| **YOLOv8n-pose** | MVP (Today) | None (COCO pretrained, 200k+ labeled skeletons) | `ultralytics` hub (~6 MB) |
| **Angle Calculator + Rule Scorer** | MVP (Today) | None (AAOS/CDC normative ROM & clinical goniometry) | `backend/exercises/definitions.json` |
| **RepCounter** | MVP (Today) | None (angle hysteresis state machine) | `backend/models/scorer.py` |
| **Unified ST-GCN + BiLSTM** | Research (P3–P6) | Public 3D/RGB skeletons (pretrain) + Own phone-RGB YOLO keypoints (fine-tune) | `KIMORE`, `UI-PRMD`, `IRDS`, `REHAB24-6`, `EC3D`, `FineRehab`, `Rehab-Pile` + Own |
| **Empirical Noise Model** | Research (P5) | Paired simultaneous Phone-RGB + Goniometer/MoCap recordings | Own validation subset (`n >= 20`) |
| **Fairness & Calibration** | Research (P7) | Self-reported consented demographics (Monk skin tone, age, habitus, impairment) | Own stratified cohort (`n >= 60`) |
| **Optional YOLO Fine-Tune** | Research (P5/P6) | 500–1,000 exercise frames with 17 COCO keypoints (`yolo pose train`) | Bootstrapped from own frames (supine/wheelchair/walker cases) |

---

## 2. Public Benchmark Datasets (Pretraining & LOSO Baselines)

> [!CAUTION]
> 2026 leakage audits show random 8:1:1 or 70:30 repetition splits inflate accuracy via subject anthropometry memorization, and 77.8% of single-domain OOD transfers collapse. **Rule**: Always enforce strict **Leave-One-Subject-Out (LOSO)** and multi-repository pooling (`Rehab-Pile` protocol).

| Dataset | Subjects (Pat/Ctrl) | Exercises | Modality | Labels | Role in Our Pipeline |
|---|---|---|---|---|---|
| **KIMORE** (2019) | 78 (34 / 44) | 5 LBP tasks | Kinect v2 RGB-D (25 jts) | Clinician 0–50 (PO + CF) | Pretrain continuous regression + MAD benchmark |
| **UI-PRMD** (2018) | 10 (0 / 10) | 10 standing | Vicon (39 jts) + Kinect v2 | Binary + [0,1] GMM | Pretrain (note: saturated, don't use alone) |
| **IntelliRehabDS / IRDS** (2021) | 29 (15 / 14) | 9 ROM (seated/stand) | Kinect v1/v2 (25 jts) | Binary by 2 raters | Real patient seated/wheelchair baseline |
| **REHAB24-6** (2024) | 10 (0 / 10) | 6 exercises (1,057 reps) | 2 RGB cams + 16-cam MoCap | Binary + multi-view + dark | **Critical**: RGB-to-MoCap angle error & dark-room test |
| **EC3D** (2022) | 4 (0 / 4) | Squat, lunge, plank | 4 GoPro RGB (1080p) | 11 fine-grained error cues | Joint-level Knowledge of Performance (KP) error labels |
| **FineRehab** (2024) | 50 (30 stroke / 20) | 16 tasks (incl. supine) | 2 Azure Kinects + 17 IMUs | Multi-task + SideID | Impaired/stroke compensation & supine robustness |
| **KERAAL** (2022/24) | 21 (12 LBP / 9) | 3 LBP tasks | Kinect + Vicon + RGB (OpenPose/BlazePose) | Error type + joint + timestamps (`κ=0.63`) | Inter-clinician ceiling & temporal error localization |
| **Rehab-Pile** (2025/26) | Pooled (9 repos) | 60 standardized tasks | Unified 3D skeletons | Normalized `[0,1]` + LOSO | Leakage-free cross-dataset OOD stress test |

**Canonical Skeleton Mapping**: Map all external skeletons (`22/25/33/39` joints) into canonical **17 COCO keypoints** (`yolo_pose.py`) with documented dropped-joint tables in `docs/data/skeleton_mapping.md`.

---

## 3. Our Novel Phone-RGB Dataset Design (Post-Hackathon Contribution)

No existing public dataset pairs **monocular phone-RGB + YOLOv8-pose keypoints + goniometer/multi-view reference + clinician 0–5 rubric + demographic strata (skin tone, age, habitus, impairment)**.

### Collection Protocol (`n >= 60`, Stratified)
- **Demographics (consented, self-reported, pseudonymized)**:
  - Skin Tone: Monk Skin Tone bands (`1–3`, `4–6`, `7–10`), minimum `n >= 15` per band.
  - Age Band: `18–30`, `31–50`, `50+`, minimum `n >= 15` per band.
  - Body Habitus: Slim / Average / Large (`n >= 10` each).
  - Movement Status: Healthy + clinical/impaired (`n >= 15`; simulated impairments strictly tagged `is_simulated=true`).
- **Capture Matrix**:
  - Exercises (8): Squat, Shoulder Abduction, Bicep Curl, Knee Raise, Lateral Bend, Hip Extension, Lunge, Ankle Dorsiflexion.
  - Variants: 5 clinician-approved reps + 3 deliberately faulty reps per common error (e.g., knee valgus, shoulder shrug sign, lumbar hyperextension, insufficient ROM).
  - Conditions: Devices (iPhone, mid-range Android, laptop webcam), Lighting (bright, dim, backlit), Views (`0°` frontal, `30°–45°` half-profile, `90°` sagittal), Clothing (fitted vs loose).
- **Reference & Annotation**:
  - Validation subset (`n >= 20`): Simultaneous phone RGB + universal goniometer / calibrated dual-view angle reference.
  - Annotation: 2 independent blinded physiotherapists scoring `0–5` overall + per-aspect checklist + timestamps (`ICC >= 0.75` or third-rater adjudication).

---

## 4. Noise Characterization & Gap-Closure Protocol (Closing G1)

1. **Paired Error Extraction**: Compute `e_j(t) = angle_yolo_phone(t) - angle_reference(t)` across joints, angle bins, views, lighting, skin tones.
2. **Empirical Noise Model**: Fit heteroskedastic per-joint error `N(bias(cond, conf), sigma^2(cond, conf))` + measured keypoint dropout/swap rates.
3. **Noise-Aware Augmentation**: Inject empirical jitter, joint dropout, frame drops, and perspective perturbations during ST-GCN pretraining on `KIMORE`/`UI-PRMD`.
4. **Gap Closure Ratio**:
   $$\text{Closure} = \frac{\text{Error}_{\text{YOLO\_raw}} - \text{Error}_{\text{YOLO\_mitigated}}}{\text{Error}_{\text{YOLO\_raw}} - \text{Error}_{\text{clean\_depth}}}$$
   Target: **>60% gap closure** under strict participant-disjoint **LOSO**, reported with participant-level bootstrap 95% CIs.

---

## 5. Privacy & Release Splits
- **Splits**: Strict participant-level `train / val / frozen_test / held_out_device / held_out_exercise`. Record SHA-256 hash of `frozen_test` before tuning.
- **Release**: De-identified COCO keypoints (`JSONB`/Parquet) + clinical scores + datasheet under `CC BY 4.0`. Zero raw video stored or published without explicit opt-in consent. Small-cell suppression (`n < 5`) in public demographic tables.
