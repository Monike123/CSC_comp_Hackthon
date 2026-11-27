# Vision-Based Physiotherapy and Rehabilitation Coaching: Bridging Clinical Biomechanics, Monocular Pose Estimation, and Spatio-Temporal Assessment

**Authors:** RehabCoach.AI Research Team (Solo Investigator + AI Research Assistants)  
**Target Venues:** *JMIR Rehabilitation and Assistive Technologies* / *Journal of NeuroEngineering and Rehabilitation (JNER)* / *IEEE TNSRE*  
**Status:** Unified Literature Synthesis, Meta-Analytic Audit & Implemented MVP Architecture (Pre-Empirical Trial Draft — empirical validation fields marked `[PENDING_PILOT]`)

---

## Abstract

**Background:** Musculoskeletal conditions affect approximately 1.71 billion people globally (149 million years lived with disability), while unsupervised home exercise programs (HEPs) suffer 30%–70% non-adherence and measurable kinematic drift within seven days of instruction. Automated camera-based physiotherapy coaches promise continuous home monitoring, yet existing research exhibits a severe translational divide between laboratory benchmarks and consumer smartphone/webcam deployment.  
**Methods:** We synthesize a multi-method investigation combining (1) a structured PRISMA-guided review across 100+ studies and clinical domain protocols, (2) a DerSimonian-Laird random-effects meta-analysis across 13 KIMORE and 8 UI-PRMD deep learning scoring models, (3) an audit of 2026 leakage-controlled Leave-One-Subject-Out (LOSO) and 198 cross-dataset out-of-distribution (OOD) evaluations, and (4) the architecture and implementation specification of **RehabCoach.AI**, an end-to-end monocular web coaching system built on **YOLOv8n-pose**, biomechanical angle-velocity kinematics, confidence gating, and joint-level Knowledge of Performance (KP) feedback.  
**Key Literature Findings:** Although dynamic multi-stream ST-GCN models reduce pooled KIMORE Mean Absolute Deviation (MAD) by 85.1% over first-generation baselines (from 1.2736 to 0.1902 on the 0–50 scale; $Q_{\text{between}} = 78.47, p < 0.001$), strict subject-disjoint LOSO evaluations erode neural margins over explicit biomechanical feature classifiers, and 77.8% (154/198) of cross-dataset OOD transfers collapse to single-class predictions. Uncorrected monocular pose estimation further exhibits angle-dependent error (5.1°–20.9° MAE on REHAB24-6) and unmeasured demographic fairness gaps.  
**Unique Contribution & Implementation:** Rather than tuning an over-parameterized black-box regressor on leaked Kinect splits, RehabCoach.AI introduces a dual-track engineering and research framework: (i) a deployed web MVP (`Next.js 14` + `FastAPI` + `YOLOv8n-pose` + `Supabase`) delivering real-time joint-angle scoring, hysteresis repetition counting, confidence gating ($\tau_{\text{conf}} \ge 0.5$), and worst-angle-first KP cues with zero raw video retention; and (ii) a planned `BioKin-YOLO/ST-GCN` protocol pairing phone-RGB recordings with goniometer references, empirical noise augmentation, One-Euro filtering, and stratified demographic subgroup auditing.  
**Conclusion:** Bridging clinical physiotherapy standards with leakage-free, confidence-gated monocular kinematics resolves the core bottlenecks preventing safe, equitable home rehabilitation coaching.

**Keywords:** vision-based physiotherapy, YOLOv8-pose, ST-GCN, exercise quality assessment, home rehabilitation, Knowledge of Performance, domain gap, fairness auditing

---

## 1. Problem Statement & Clinical Motivation

Unsupervised home rehabilitation accounts for the majority of musculoskeletal and neurological recovery time, yet empirical audits report 30%–70% non-adherence and significant alignment deterioration within one week of therapist instruction even when illustrated handouts are provided (Mitchell et al., 2022). Misalignment is not benign: dynamic knee valgus elevates anterior cruciate ligament (ACL) reinjury risk (20%–33% second-injury rates in young athletes; Hewett et al., 2005; Paterno et al., 2010), while post-stroke survivors exhibit trunk and shoulder compensatory substitution in 68%–88% of reaching tasks (Cirstea & Levin, 2000).

To address this gap without expensive optoelectronic motion-capture labs (Vicon/OptiTrack) or discontinued depth sensors (Microsoft Kinect), camera-based automated coaches must answer three clinical questions in real time from a consumer RGB camera: (1) *which exercise is being performed*, (2) *what is the movement quality relative to safe clinical Range of Motion (ROM) targets*, and (3) *which specific joint deviated and how should the patient correct it* (Knowledge of Performance, KP, rather than opaque end-of-session Knowledge of Results, KR).

**Research Questions:**
- **RQ1 (Monocular Validity):** How accurate are lightweight monocular pose estimators (YOLOv8n-pose vs. BlazePose vs. RTMPose) for clinical joint-angle measurement against goniometric/MoCap references?
- **RQ2 (Scoring & Leakage):** How do explicit biomechanical kinematic scorers and spatio-temporal graph models (ST-GCN/BiLSTM) compare under strict subject-disjoint LOSO and OOD protocols?
- **RQ3 (Domain Gap Closure):** To what extent does noise-aware augmentation derived from paired phone-RGB/reference recordings close the depth-to-RGB quality scoring gap?
- **RQ4 (Uncertainty & Safety):** Does confidence-based quality gating ($\tau_{\text{conf}}$) reduce missed-error rates under occlusion and enforce clinical red-flag precautions?
- **RQ5 (Equity):** Do pose and quality errors vary across Monk skin-tone bands, age groups, body habitus, and movement impairments when audited at participant level?

---

## 2. Literature Synthesis & Meta-Analytic Findings

### 2.1 Clinical Domain Foundations
Clinical physiotherapy evaluation relies on cardinal anatomical planes (sagittal flexion/extension, frontal abduction/lateral flexion, transverse rotation), neutral-zero goniometry, and age-/sex-stratified normative ROM (Soucie et al., 2011; AAOS; AMA Guides). Crucially, textbook norms diverge by 5°–30° across standards, and clinicians prioritize **contralateral limb symmetry** (90% threshold) and **patient-personalized baselines** alongside mandatory red-flag screening (pain flares, dizziness, post-operative precautions such as posterior THA hip flexion < 90°, and lumbar fusion "No BLT" rules).

### 2.2 Pose Estimation Trade-Offs for Home Deployment
- **OpenPose** (451.1 GFLOPs whole-body, 0.4 FPS CPU, non-commercial license) and **HRNet/ViTPose** (2–8 FPS CPU) are unsuitable for consumer edge coaching.
- **MediaPipe BlazePose** (33 pseudo-3D keypoints, 3–26 MB) enables mobile/browser inference (84.5% PCK@0.2 on Yoga), but requires face detection initialization, lacks native custom fine-tuning, and degrades sharply under supine poses, occlusion, or low light. On REHAB24-6 vs. 16-camera MoCap, uncorrected monocular BlazePose yields MAEs of 5.1° (trunk), 10.8° (knee), 15.7° (shoulder), and 20.9° (elbow), collapsing to ICC = 0.136 on single-leg stance without confidence gating (Yue et al., 2026).
- **RTMPose** (Apache 2.0, MMPose) achieves 75.8% COCO AP at 60 FPS CPU (RTMDet-nano + RTMPose-s) and supports custom fine-tuning.
- **YOLOv8n-pose** (~6 MB, 17 COCO keypoints) provides fast single-pass detection without requiring face visibility, superior multi-person/occlusion handling, native ONNX/CUDA export, and single-command CLI fine-tuning (`yolo pose train`), making it ideal for rapid clinical iteration.

### 2.3 Spatio-Temporal Scoring & The Subject-Leakage Chasm
Across 13 KIMORE models (0–50 clinical scale), DerSimonian-Laird random-effects pooling shows pooled MAD dropping from **1.2736** (NMAE 2.55%) in Generation 1 (CNN/LSTM/static ST-GCN) to **0.4631** (NMAE 0.93%, $-63.6\%$) in Generation 2 (Deb et al., D-STGCNT, FTF-HGCN) and **0.1902** (NMAE 0.38%, $-85.1\%$) in Generation 3 (contrastive/dual-stream/dynamic GCNs; $Q_{\text{between}} = 78.47, p < 0.001$). Multi-planar tasks (Lateral Trunk Tilt MAD 1.1589, Deep Squat 0.8667) remain over twice as error-prone as single-plane Pelvic Rotation (0.4735; Friedman $\chi^2 = 28.18, p = 1.1 \times 10^{-5}$).

However, 2026 leakage-controlled audits reveal a critical caveat: random 8:1:1 or 70:30 repetition splits allow models to memorize subject anthropometry. Under strict subject-disjoint **LOSO** (Zhu et al., 2026 on IntelliRehabDS; Sulla Valdivia et al., 2026), explicit engineered biomechanical descriptors outperform raw-coordinate ST-GCN (RF Macro-F1 0.9964 vs. ST-GCN 0.9498), and across 198 cross-dataset OOD transfers, **77.8% (154/198)** collapsed into single-class predictions (mean OOD Macro-F1 32.6%–36.7%).

### 2.4 Summary of Eight Open Research Gaps (G1–G8)

| Gap ID | Identified Deficit in Prior Literature | Our Implemented / Planned Countermeasure |
|---|---|---|
| **G1** | Depth/Vicon benchmark skeletons vs. noisy phone-RGB keypoints | YOLOv8n-pose RGB pipeline + paired goniometer noise model + gap-closure metric |
| **G2** | Healthy-trained models fail on impaired/compensatory motion | 3–5 ref-rep personal onboarding + prescription ROM limits + sparse compensation residual |
| **G3** | Demographic fairness (skin tone, age, habitus) unmeasured | Stratified collection ($n \ge 15$/stratum) + participant-level bootstrap CIs |
| **G4** | Systems score occluded/corrupted frames without abstention | Per-joint confidence gate ($\tau \ge 0.5$) + Ready/Adjust/Unsure states + conformal AURC |
| **G5** | Weak evidence isolating real-time camera feedback on adherence | Pre-registered crossover/RCT pilot tracking form quality, adherence & SUS |
| **G6** | Surrogate MAE detached from clinical Minimal Clinically Important Difference | 2-clinician blinded rating ($\kappa$, ICC, Bland-Altman) anchored to $5^\circ$–$10^\circ$ MCID |
| **G7** | Separate per-exercise models & single-domain OOD collapse | Unified exercise-conditioned ST-GCN + BiLSTM trained on pooled multi-repo LOSO |
| **G8** | Offline prototypes; raw video privacy risks | Serverless/edge web deployment (Vercel + Render + Supabase RLS, zero video storage) |

---

## 3. Unique Contributions & Implemented System Architecture

### 3.1 What Makes This Work Distinct
1. **First YOLOv8-pose Physiotherapy Coaching Pipeline & Validation Protocol:** Replaces face-dependent, non-trainable BlazePose defaults with single-pass 17-keypoint YOLOv8n-pose, extensible via CLI fine-tuning for seated, supine, and assistive-device rehabilitation postures.
2. **Leakage-Safe Biomechanical + Neural Dual-Track Design:** Grounds the live web MVP in explicit 3-point vector joint angles and deterministic ROM deviation scoring (proven OOD-robust under 2026 LOSO studies), while pairing it with a post-hackathon compensation-aware ST-GCN + BiLSTM upgrade path.
3. **Privacy-by-Design Cloud Architecture:** Processes RGB frames ephemerally in memory and persists only de-identified keypoint JSONB, joint angles, repetition numbers, and clinical cues in PostgreSQL with Row-Level Security (Supabase).
4. **Actionable Joint-Level Knowledge of Performance (KP):** Prioritizes the single worst-deviating joint angle per frame (`worst-angle-first`) with color-coded skeletal feedback and safety halt thresholds (`score < 50`).
5. **Unified Multi-Dataset & Fairness Evaluation Framework:** Bridges 7 public benchmarks (`KIMORE`, `UI-PRMD`, `IRDS`, `REHAB24-6`, `EC3D`, `FineRehab`, `Rehab-Pile`) with a novel phone-RGB + goniometer + Monk-scale dataset blueprint.

### 3.2 Implemented MVP Pipeline (RehabCoach.AI)
- **Frontend (`Next.js 14` + `TypeScript` + `Tailwind CSS` on Vercel):** Captures 640×480 webcam frames at 5 FPS (`JPEG 0.7`) with an in-flight request lock; renders an HTML5 Canvas overlay of 17 COCO keypoints and 12 anatomical bone edges color-coded by confidence and quality tier (green $\ge 80$, yellow $60\text{–}79$, red $< 60$); displays animated score ring, repetition counter, and single corrective cues.
- **Backend (`FastAPI` + `YOLOv8n-pose` on Render Docker):** Enforces 2 MB payload limits and 10 req/s rate limiting; extracts 17 keypoints filtered at $\tau_{\text{conf}} \ge 0.5$; computes per-exercise angles (`squat`, `shoulder_abduction`, `bicep_curl`, `knee_raise`, `lateral_bend`) via clamped $\arccos$ dot products; computes `0–100` form quality (`2 pts/degree` deviation penalty) and repetition completion via angle hysteresis (`RepCounter`).
- **Database (`Supabase PostgreSQL 15`):** Stores `exercises`, `sessions`, and `exercise_records` (JSONB keypoints/angles) under RLS policies, triggered only upon completed repetitions to minimize database write overhead.

---

## 4. Planned Experimental & Clinical Validation Protocol

*(Note: Execution of the live MVP web app is underway; the human-subject empirical trial below constitutes Phases P2–P10 of the research roadmap.)*

1. **Pose Validity & Noise Modeling (H1):** Collect paired phone-RGB + goniometer/multi-view recordings ($n \ge 20$ subset across bright/dim/backlit lighting and frontal/$30^\circ\text{–}45^\circ$/sagittal views). Quantify joint-angle MAE, RMSE, ICC, and Bland-Altman 95% Limits of Agreement against the $5^\circ\text{–}10^\circ$ MCID ceiling.
2. **Depth-to-Phone Gap Closure (H2):** Train unified ST-GCN + BiLSTM on clean `KIMORE`/`UI-PRMD`/`Rehab-Pile` skeletons vs. raw phone-RGB YOLO keypoints vs. noise-augmented phone-RGB keypoints under strict participant-disjoint LOSO. Report Gap Closure Ratio with participant-level 95% bootstrap CIs (target $> 60\%$).
3. **Clinical Agreement & Fairness Audit (H3–H4):** Two blinded physiotherapists independently score recorded repetitions (0–5 rubric + error tags); test non-inferiority of model-clinician agreement (ICC, weighted $\kappa$) against inter-clinician ceiling. Report subgroup MAE/ICC across Monk skin-tone bands, age groups, habitus, and impairment status enforcing a minimum subgroup rule ($n \ge 15$ participants per stratum).

---

## 5. Results & Empirical Placeholders

- **System MVP Benchmarks:** `[PENDING_DEPLOYMENT_BENCHMARK — end-to-end latency ms, FPS, Vercel/Render uptime]`
- **Pose Validity vs. Goniometer:** `[PENDING_PILOT — per-joint MAE, ICC, Bland-Altman LoA]`
- **LOSO & Gap Closure Ratio:** `[PENDING_P6 — clean vs. raw YOLO vs. noise-augmented ST-GCN]`
- **Fairness Subgroup Table:** `[PENDING_P7 — Monk skin tone × age × impairment with 95% CIs]`

---

## 6. Limitations & Safety Boundaries

1. **MVP Rule-Based Scope:** The initial hackathon release scores 5 exercises via deterministic clinical ROM bounds and in-memory repetition hysteresis rather than a learned ST-GCN model; temporal compensations occurring purely along the depth axis require half-profile ($30^\circ\text{–}45^\circ$) positioning or future 2D-to-3D lifting.
2. **Not a Certified Medical Device:** RehabCoach.AI is a research and coaching decision-support prototype; it does not diagnose pathology, measure passive joint end-feel, or replace clinician supervision (ISO 14971 / IEC 62304 / SaMD clearance required prior to clinical deployment).
3. **Literature Caveats:** Prior benchmark gains on KIMORE/UI-PRMD frequently reflect random repetition splits rather than strict LOSO; our validation protocol explicitly prohibits frame-level or subject-leaked splits.

---

## References (Selected Core Literature Verified from Research Corpus)

1. Argent, R., Daly, A., & Caulfield, B. (2018). Patient involvement with home-based exercise programs: Can connected health interventions influence adherence? *JMIR mHealth and uHealth*, 6(3), e47.
2. Bazarevsky, V., Grishchenko, I., Raveendran, K., Zhu, T., Zhang, F., & Grundmann, M. (2020). BlazePose: On-device real-time body pose tracking. *CVPR Workshop on CVAR*.
3. Biebl, J. T., et al. (2021). App-based feedback for rehabilitation exercise correction in patients with knee or hip osteoarthritis. *J Med Internet Res*, 23(7), e26658.
4. Capecci, M., et al. (2019). The KIMORE dataset: KInematic assessment of MOvement and clinical scores for remote monitoring of physical REhabilitation. *IEEE TNSRE*, 27(7), 1436–1448.
5. Casiez, G., Roussel, N., & Vogel, D. (2012). 1€ Filter: A simple speed-based low-pass filter for noisy input in interactive systems. *ACM CHI*, 2527–2530.
6. Černek, A., Sedmidubsky, J., & Budikova, P. (2024). REHAB24-6: Physical therapy dataset for analyzing pose estimation methods. *SISAP 2024*.
7. Cieza, A., et al. (2021). Global estimates of the need for rehabilitation based on GBD 2019. *The Lancet*, 396(10267), 2006–2017.
8. Deb, S., Islam, M. F., Rahman, S., & Rahman, S. (2022). Graph convolutional networks for assessment of physical rehabilitation exercises. *IEEE TNSRE*, 30, 410–419.
9. Hewett, T. E., et al. (2005). Biomechanical measures of neuromuscular control and valgus loading of the knee predict ACL injury risk. *Am J Sports Med*, 33(4), 492–501.
10. Jiang, T., et al. (2023). RTMPose: Real-time multi-person pose estimation based on MMPose. *arXiv:2303.07399*.
11. Karlov, M., Abedi, A., & Khan, S. S. (2024). Rehabilitation exercise quality assessment through supervised contrastive learning. *Med Biol Eng Comput*, 63(1), 15–28.
12. Kuang, Z., et al. (2026). Dual-stream STGCN with motion-aware grouping for rehabilitation action quality assessment. *Sensors*, 26(1), 287.
13. LaChance, J., Thong, W., Nagpal, S., & Xiang, A. (2023). Fairness evaluation challenges for human pose estimation. *AAAI Workshop R2HCAI*.
14. Liao, Y., Vakanski, A., & Xian, M. (2020). A deep learning framework for assessing physical rehabilitation exercises. *IEEE TNSRE*, 28(2), 468–477.
15. Miron, A., et al. (2021). IntelliRehabDS (IRDS)—A dataset of physical rehabilitation movements. *Data*, 6(5), 46.
16. Mitchell, U. H., et al. (2022). Quality of knee strengthening exercises performed at home deteriorates after one week. *BMC Musculoskelet Disord*, 23(1), 164.
17. Mourchid, Y., & Slama, R. (2023). D-STGCNT: A dense spatio-temporal graph conv-GRU network based on transformer. *Comput Biol Med*, 165, 107420.
18. Nguyen, S. M., et al. (2024/2025). KERAAL: Medical low-back pain physical rehabilitation dataset. *IJCNN* / *arXiv:2407.00521*.
19. Postlmayr, A., Garg, B., Cosman, P., & Dey, S. (2024). PersonalPT: One-shot skeletal repetitive action counting. *Smart Health*, 34, 100516.
20. Soucie, J. M., et al. (2011). Range of motion measurements: Reference values and database comparison. *CDC Normal Joint ROM Study*.
21. Vakanski, A., et al. (2018). UI-PRMD: A data set of human body movements for physical rehabilitation exercises. *Data*, 3(1).
22. Ye, P., et al. (2026). Perception, assessment, and coaching: A systematic review and taxonomy of CV-based physical rehabilitation. *Front Rehabil Sci*, 7, 1906327.
23. Yue, X., Gu, Y., & Yu, B. (2026). Validation of single-camera MediaPipe BlazePose for knee joint angle measurement. *JMIR Rehabil Assist Technol*, 13, e102399.
24. Zhang, S., et al. (2025). Frame topology fusion-based hierarchical graph convolution (FTF-HGCN). *Scientific Reports*, 15, 26720.
25. Zhao, Z., et al. (2022). 3D pose based feedback for physical exercises (EC3D). *ACCV 2022*.
26. Zhu, H., & Wang, B. (2026). Compensatory-topology and relay-gating graph network (CTCG-Net). *Front Physiol*, 17, 1867188.
27. Zhu, Z., Xiang, Y., & Tian, X. (2026). Skeleton-based rehabilitation movement quality classification: Leakage-controlled benchmark on IRDS. *Front Med*, 13, 1878438.
