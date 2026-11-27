# Enhancements Log — RehabCoach.AI

Improvements synthesized from clinical physiotherapy protocols, 2026 ML audits, and MVP engineering constraints.

## MVP Enhancements (Today if time permits)

| # | Enhancement | Impact | Effort | Status |
|---|---|---|---|---|
| E1 | **RepCounter hysteresis state machine + DB insert on completion** | Core feature (now included in H2) | 15m | Promoted to Core MVP |
| E2 | **In-flight request lock in `Webcam.tsx`** | Prevents frame queue lag on Render free tier | 5m | Promoted to Core MVP |
| E3 | **Voice feedback via native Web Speech API (`speechSynthesis`)** | Hands-free Knowledge of Performance (KP) | 15m | Planned |
| E4 | **Half-profile 30°–45° positioning prompt** (REHAB24-6 finding) | Cuts monocular elbow/trunk MAE sharply | 5m | Planned |
| E5 | **Demo mode with pre-recorded sample video/frames** | Fail-safe if live webcam unavailable | 20m | Planned |
| E6 | **Non-medical-device & red-flag stop notice** ("Stop if pain/dizziness") | Clinical safety alignment | 5m | Promoted to Core MVP |

## Post-Hackathon Research & Clinical Upgrades (From Literature Synthesis)

| # | Enhancement | Category | Evidence / Rationale |
|---|---|---|---|
| R1 | **1€ (One-Euro) adaptive low-pass filter** | Signal Processing | -42% static jitter with <0.5 ms cost, zero dynamic phase lag (Casiez 2012) |
| R2 | **Compensation-aware ST-GCN + BiLSTM (`BioKin-YOLO/ST-GCN`)** | ML Model | Sparse residual adjacency captures cross-region trunk/shoulder compensation (CTCG-Net 2026) |
| R3 | **Causal TCN / Uni-LSTM live alert head + Rep-triggered ST-GCN** | Architecture | Decouples 30 Hz UI from heavy graph scoring; achieves <=100 ms MTP latency |
| R4 | **Strict participant-disjoint LOSO + `Rehab-Pile` multi-repo pooling** | Validation | Prevents biometric leakage & 77.8% single-domain OOD collapse |
| R5 | **Paired phone-RGB + goniometer noise model & augmentation** | Domain Gap (G1) | Quantifies and closes >60% depth-to-phone transfer loss |
| R6 | **3–5 reference-repetition personal calibration + 90% contralateral norm** | Personalization (G2) | Essential for impaired/post-stroke/post-op patients vs textbook norms |
| R7 | **Conformal abstention (`Ready / Adjust / Unsure`) + risk-coverage (`AURC`)** | Uncertainty (G4) | Confidence gate `>=0.3-0.5` prevents ICC collapse (0.773 vs 0.428) |
| R8 | **Monk skin-tone / age / habitus fairness audit (`n >= 15`/stratum)** | Equity (G3) | Closes unreported demographic fairness gap in rehab AI |
| R9 | **Clinical safety & red-flag gating** (pain NPRS, dizziness, post-op ROM caps) | Clinical Safety | Enforces THA <90° flexion / lumbar "No BLT" / ACSM stop criteria |
| R10 | **Ghost reference skeleton overlay** | HCI / Coaching | Top patient request in home trials (ExerciseCheck, Gu 2019) |
| R11 | **Client-side ONNX Runtime Web / WebGPU inference** | Privacy & Latency | Zero video leaves browser; eliminates Render cold-start latency |
| R12 | **Fine-tune YOLOv8n-pose on supine/wheelchair/walker frames** | Pose Robustness | Eliminates "ghost limb" detections on assistive devices |
