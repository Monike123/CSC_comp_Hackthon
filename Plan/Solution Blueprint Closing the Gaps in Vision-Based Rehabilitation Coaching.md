# Solution Blueprint: Closing the Gaps in Vision-Based Rehabilitation Coaching

*Companion to the literature review. Technical design, alternatives, trade-offs and success criteria for each gap. 27 November 2026.*

## 0. How to Read This Document

The literature review found six gaps. This blueprint adds two engineering gaps (cross-exercise generalization and deployment) and turns each into: root cause, options compared, chosen approach, implementation detail, experiments, success criteria and edge cases. The Master Plan document sequences the work. Numbers marked **\[target\]** are proposed goals to be confirmed by a pilot; they are not findings.

**Core thesis.** The field's weakest link is not the scoring model but the chain between a phone camera and the model's input, and who that chain works for. So the project's contribution is a *robust, equitable, uncertainty-aware pipeline plus a rigorous evaluation protocol*, not a marginally better benchmark score.

**Assumptions (change these and the plan changes).**

- Small team (1–3 people), mostly software and ML skills, access to a clinical collaborator (physiotherapist) is obtainable.
- Compute: one consumer GPU or cloud credits; target runtime is a mid-range phone or a web browser.
- Scope is a *research system and paper*, not a certified medical device.
- Initial exercise set is 6–8 common rehab exercises (lower limb and shoulder), expandable.

## 1. Gap-to-Solution Map

| ID | Gap | Root cause | Countermeasure | Evidence it is closed |
| --- | --- | --- | --- | --- |
| G1 | Domain gap: benchmarks use depth/lab skeletons, deployment uses phone RGB | Models never see noisy RGB keypoints | Re-extract keypoints from video, train on noisy features, noise-aware augmentation, paired transfer study | Drop in score error from benchmark to phone data is quantified and shrunk |
| G2 | Impaired and atypical movement degrades tracking and generalization | Training data are mostly healthy, typical movement | Patient data, per-person calibration, few-shot personalization, impairment-aware features | Between-person error close to within-person error |
| G3 | Equity unmeasured | No demographic labels, small subgroups | Metadata schema, stratified recruitment, subgroup reporting rule, mitigation | Subgroup gaps reported with CIs and bounded |
| G4 | Uncertainty ignored | Every frame scored regardless of keypoint quality | Confidence estimation, quality gating, abstention, selective prediction | Missed-error rate falls at stated abstention rate |
| G5 | No link from feedback to adherence/outcome | No study isolates camera feedback | Controlled pilot with adherence and form outcomes | Pre-registered pilot result, positive or negative |
| G6 | Metrics not clinically anchored | MAE reported without clinical meaning | Clinician ratings, weighted kappa, error vs minimal important difference | Agreement with clinicians at or above inter-clinician level |
| G7 | One model per exercise | Few samples per exercise | Unified exercise-conditioned model, contrastive pretraining | Held-out-exercise performance within margin |
| G8 | Deployment unproven | Papers stop at offline accuracy | On-device ONNX/TFLite, latency and battery budget, privacy-by-design | Real-time on reference phones, no video upload |

## 2. Solution to G1: Closing the Domain Gap

### 2.1 Root cause in detail

Benchmark skeletons (UI-PRMD, KIMORE) come from capture systems with different joint sets, coordinate frames, noise and frame rates than a phone running a monocular estimator. A model that learned on clean, 3D, calibrated skeletons receives 2D or pseudo-3D keypoints with jitter, dropped joints, left-right swaps and viewpoint-dependent foreshortening. Validation work shows monocular estimators have task- and angle-dependent bias (for example, knee angle bias that flips between shallow and deep flexion) and viewpoint sensitivity, so this noise is systematic, not random.

### 2.2 Options compared

| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| A. Train only on benchmark skeletons, hope it transfers | Cheapest | The very gap being studied | Use only as baseline |
| B. Re-render or re-extract: run the phone pose estimator on RGB video of exercises, train on those keypoints | Matches deployment exactly | Needs RGB video with labels; UI-PRMD and KIMORE are not RGB-labelled for this | Core approach, using own collected data |
| C. Synthetic noise injection on clean skeletons | Cheap, scalable | May not match real error structure | Use as augmentation, calibrated to measured noise |
| D. Simulated video from avatars (synthetic RGB) | Controls skin tone, clothing, angle | Reality gap | Use for stress tests and pretraining |
| E. Lift 2D to 3D with a learned lifter | Viewpoint robustness | Adds another error source | Optional ablation |

**Chosen:** B as the main pipeline, C+D for augmentation and stress testing, A as the control, E as an ablation.

### 2.3 Implementation details

1. **Keypoint standardization.** Define one canonical skeleton (for example 17 or 25 joints) and mapping tables from BlazePose (33), the benchmark skeletons and any alternative estimator. Document every joint mapping and the dropped joints.
2. **Normalization.** Root-center (mid-hip), scale by torso length, optional rotation alignment to the frontal plane using shoulder and hip vectors. Keep both raw and normalized streams for ablation.
3. **Feature set.** Positions, joint angles (flexion, abduction, trunk lean, knee valgus proxies), angular velocity, segment lengths (as a consistency check), and visibility scores. Angles are more viewpoint-stable than raw coordinates; test both.
4. **Noise characterization study.** On a subset recorded with a reference (marker-based mocap if reachable, otherwise a calibrated multi-camera setup, otherwise goniometer or annotated video as a weaker reference), measure per-joint error as a function of angle, visibility, distance, camera height and viewing angle. Fit an empirical noise model.
5. **Noise-aware augmentation.** Sample from the fitted noise model: Gaussian jitter scaled by visibility, random joint dropout, left-right swaps at the measured rate, temporal frame drops, speed variation, viewpoint rotation, cropping and scale.
6. **Paired transfer experiment.** For the same performances, compare (i) clean skeleton input, (ii) phone-RGB keypoints, (iii) phone-RGB keypoints with augmentation. This quantifies the gap and shows how much each mitigation recovers.

### 2.4 Experiments and metrics

- Score regression error (MAE, RMSE), rank correlation (Spearman) with clinician scores, and classification AUROC for correct/incorrect.
- Gap closure ratio: (error under phone input without mitigation − error with mitigation) / (error without mitigation − error under clean input).
- Ablations: each augmentation, each feature group, estimator choice (BlazePose vs a heavier estimator vs an alternative lightweight one).

**Success \[target\]:** at least half the benchmark-to-phone error gap closed by mitigation, with results on a held-out set of people.

### 2.5 Edge cases

Loose clothing hiding knees; feet cropped by the frame; mirrored video from front cameras (a classic silent bug that swaps left and right); low light; partial occlusion by furniture; multiple people in frame; the camera moving; low frame rate on weak phones; portrait versus landscape.

## 3. Solution to G2: Impaired and Atypical Movement

### 3.1 Root cause

Pose estimators and quality models are trained mostly on typical movement. After stroke, compensations, reduced range and asymmetry look unlike training data; published webcam work shows between-person generalization of compensation detection near chance on raw keypoints, while within-person classification is high. That pattern says the information exists but is person-specific.

### 3.2 Options compared

| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| Larger training set of patients | Principled | Recruitment cost, ethics | Pilot-scale collection plus open reuse |
| Per-person calibration from a few clinician-approved reference repetitions | Fits within-person strength | Needs a setup session | Primary |
| Few-shot / meta-learning personalization | Elegant | Complex, overfit risk | Secondary experiment |
| Impairment-aware scoring (compare to the person's own baseline and prescribed range, not to a population norm) | Clinically sensible | Needs prescription metadata | Primary design principle |
| Fine-tune pose estimator on patient frames | Fixes tracking at the source | Labelling effort | Optional, only if tracking is the bottleneck |

### 3.3 Implementation details

- **Reference-repetition onboarding:** a clinician (or the patient under guidance) records 3–5 approved repetitions; store a personal template (joint-angle trajectories, range).
- **Dual scoring:** an *absolute* quality score against a clinical standard and a *relative* score against the personal template; show the relative score for progress, the absolute for safety flags.
- **Prescription-aware targets:** target ranges come from the prescription (for example, shoulder flexion limit after surgery), so the system does not push a patient past a clinician's limit.
- **Tracking-failure detector:** flag segments where keypoint trajectories are implausible (bone-length variance, impossible angles, teleporting joints).
- **Data:** include patients in the pilot dataset; if patient access is delayed, use healthy participants performing *simulated* impairments under clinician guidance, labelled clearly as simulated and never presented as patient evidence.

### 3.4 Metrics and success

Between-person versus within-person error ratio; performance by impairment level; flag precision for tracking failures. **Success \[target\]:** between-person error within a pre-registered margin of within-person error after calibration.

### 3.5 Edge cases

Assistive devices (walkers, braces, slings) confusing the estimator; wheelchair users (seated exercises, lower-body keypoints invisible); tremor producing jitter that looks like error; fatigue changing form within a set; bilateral versus unilateral conditions.

## 4. Solution to G3: Equity and Fairness

### 4.1 Root cause

Public pose datasets lack demographic labels and are heavily skewed, so fairness cannot even be measured; where it has been measured with small subgroups, results flipped depending on the sample.

### 4.2 Principles

1. **Measure before mitigating.** No claim of fairness without subgroup numbers and uncertainty.
2. **Report error, not just accuracy**, per group and per condition (lighting, clothing, background).
3. **Never infer sensitive attributes from images in production.** Collect them by self-report with consent for research only; an automated skin-tone estimator is unreliable and must not be deployed as a feature.

### 4.3 Implementation details

- **Metadata schema (self-reported, optional, consented):** age band, sex, height/weight band or body-habitus category, skin tone on a recognized scale (Fitzpatrick or Monk), clothing type, hair or head-covering, mobility aids, impairment status, handedness, camera device, lighting, background. Store separately from identity data.
- **Stratified recruitment targets:** define minimum participants per cell for the primary strata (for example per skin-tone band, per age band, per body-habitus category). Where full crossing is impossible, enforce marginal minimums and report intersections only where counts allow.
- **Minimum-subgroup rule:** report a subgroup metric only if it has at least a pre-set number of participants (not frames) \[target: ≥ 15 participants\]; otherwise label as *insufficient data*. Resample at participant level, never frame level, to avoid pseudo-replication.
- **Statistics:** participant-level bootstrap confidence intervals; mixed-effects models with participant as random effect; pre-registered primary fairness metric (for example the maximum pairwise subgroup MAE difference) and a tolerance.
- **Stress tests with synthetic avatars:** vary skin tone, clothing and body shape under fixed motion to isolate visual effects, treated as supplementary evidence only.
- **Mitigations if gaps appear:** rebalancing and targeted collection; colour and illumination augmentation; per-group threshold calibration for gating (with the caveat that group-specific thresholds raise their own fairness questions, so prefer a single threshold that meets a worst-group requirement); estimator choice (some estimators may be more robust); test-time normalization.

### 4.4 Success

**\[target\]:** worst-group MAE no more than a pre-set relative margin above the best group, with CIs; all strata above minimum participants or openly flagged as insufficient.

### 4.5 Edge cases

Small-sample flips in direction (seen in prior work); confounding (a subgroup recorded in worse lighting); intersectional cells too small; clothing as the real driver; consent and re-identification risk when publishing demographic tables, so aggregate and suppress small cells.

## 5. Solution to G4: Uncertainty-Aware Feedback

### 5.1 Root cause

The literature shows apps that identify correct form but miss incorrect form, which is the safety-critical direction. A coach that is silent or falsely reassuring when it cannot see properly is worse than none.

### 5.2 Options compared

| Method | Pros | Cons |
| --- | --- | --- |
| Keypoint visibility thresholds | Trivial, interpretable | Visibility is a poor proxy for accuracy |
| Heuristic plausibility checks (bone length, angle limits, temporal smoothness) | Cheap, model-agnostic | Hand-tuned |
| MC dropout / deep ensembles | Principled uncertainty | Compute cost on-device |
| Conformal prediction on the score | Coverage guarantees under exchangeability | Needs calibration set; guarantees weaken under shift |
| Learned quality-of-input classifier | Targets actual failure | Needs labelled failures |

**Chosen layered design:** (1) input-quality gate (framing, visibility, plausibility), (2) model-confidence estimate (small ensemble offline; lightweight single-pass proxy such as score variance across temporal windows on-device), (3) conformal or calibrated abstention at the output.

### 5.3 Implementation details

- **Gate states:** *Ready* (score and feedback), *Adjust* (specific instruction: step back, turn, brighten, show feet), *Unsure* (no verdict, offer to retry or flag for clinician).
- **Asymmetric costs:** missing a harmful error costs more than a false alarm; choose the operating point with a cost-weighted risk-coverage curve, and report it.
- **Selective prediction metrics:** risk-coverage curve, AURC, miss rate at fixed coverage, abstention rate by subgroup (abstaining more for one group is itself an equity harm, so report it).
- **Calibration:** reliability diagrams, expected calibration error, recalibration on a held-out set from different people and devices.

### 5.4 Success

**\[target\]:** at the chosen coverage, missed-error rate reduced materially versus no gating, and abstention-rate gap across subgroups within a pre-set bound.

### 5.5 Edge cases

Over-abstention making the app unusable; users gaming the gate; calibration drifting after estimator updates; confident-but-wrong failures from occlusion that preserve plausible geometry.

## 6. Solution to G5: Linking Feedback to Adherence and Form

### 6.1 Design

Run a small, pre-registered pilot rather than assume benefit. Compare (a) video instruction only, (b) video plus the coach's real-time feedback. Randomize at participant level if feasible; otherwise a within-subject crossover with washout.

### 6.2 Outcomes

- **Primary:** form quality over repetitions (clinician-blinded rating of video samples) and/or the coach's own score validated against clinicians.
- **Secondary:** sessions completed versus prescribed, dropout, session duration, self-efficacy and usability (System Usability Scale), perceived effort, adverse events.
- **Mechanism measures:** how often feedback was acted on, time to correction.

### 6.3 Pitfalls

Novelty effect (short pilots overstate engagement), Hawthorne effect, unblinded raters, small n; frame it as feasibility and effect-size estimation, not proof of efficacy. Publish null results.

## 7. Solution to G6: Clinical Anchoring

- **Rater panel:** at least two physiotherapists rate video samples independently using a defined rubric (form items plus an overall 0–5 rating), blinded to the model.
- **Agreement:** inter-rater reliability (ICC for scores, weighted kappa for ordinal, percent agreement for correct/incorrect) first; the model is judged against that ceiling, not against perfection.
- **Bland–Altman and limits of agreement** for continuous measures such as joint angles versus the reference.
- **Minimal important difference:** with clinicians, define what score change matters; report model error relative to it.
- **Rubric design:** per-exercise checklists (for example, knee tracking, trunk lean, depth, tempo), so the model can explain *which* aspect failed and be evaluated per aspect.

**Success \[target\]:** model–clinician agreement not worse than inter-clinician agreement by a pre-registered non-inferiority margin.

## 8. Solution to G7: Unified, Exercise-Conditioned Model

- **Architecture options:** (i) per-exercise ST-GCN baseline; (ii) single ST-GCN with an exercise embedding concatenated or used for conditional normalization; (iii) contrastive pretraining on correct/incorrect pairs, then a light head per exercise; (iv) transformer over joint tokens with exercise token.
- **Loss:** regression (smooth L1) on the score, ordinal loss if labels are ordinal, auxiliary per-aspect heads, contrastive term to separate good and poor executions.
- **Phase detection:** segment repetitions and phases (start, eccentric, hold, concentric) with peak detection or a small temporal model; quality is scored per repetition and aggregated.
- **Held-out-exercise test:** train on N−1 exercises, evaluate on the Nth to estimate true cross-exercise transfer; report separately from held-out-people tests.
- **Interpretability:** joint-importance attention or gradient attribution mapped to feedback text; check against clinician rubric aspects for plausibility rather than trusting attention.

**Success \[target\]:** unified model within a pre-set margin of per-exercise models while using one set of weights.

## 9. Solution to G8: Deployment, Privacy and Performance

- **Runtime:** MediaPipe or comparable lightweight estimator on-device; scoring model exported to ONNX (ONNX Runtime Web or Mobile) or TFLite; INT8 quantization evaluated for accuracy loss.
- **Budgets \[target\]:** end-to-end latency under \~100 ms per frame on a mid-range phone; ≥ 15 FPS sustained; model under \~10 MB; thermal and battery tests over a 20-minute session.
- **Privacy by design:** video never leaves the device by default; only anonymized keypoints or scores uploaded with explicit opt-in; no face storage; on-screen indicator while the camera is active; deletion on request.
- **Cross-platform testing:** at least three Android devices across price tiers, one iOS device, two browsers; front and rear camera; mirroring handled explicitly.
- **Feedback delivery:** short audio cues plus visual skeleton overlay; rate-limit feedback to avoid overload (one correction at a time, as in prior apps); accessibility (large text, audio-only mode, colour-blind safe overlays).
- **Offline-first:** works without network; sync later.

## 10. Integrated Architecture

1. **Capture:** camera stream, framing guide, device and lighting metadata.
2. **Pose:** estimator produces keypoints and visibility; temporal smoothing (One Euro or Savitzky–Golay filter) tuned so it does not erase real movement.
3. **Quality gate:** plausibility and visibility checks, framing feedback.
4. **Segmentation:** repetition and phase detection.
5. **Features:** normalization, angles, velocities.
6. **Scoring:** unified model, per-aspect and overall score, uncertainty.
7. **Decision layer:** Ready / Adjust / Unsure, safety rules from prescription limits.
8. **Feedback:** prioritized single correction, wording templates reviewed by clinicians.
9. **Logging:** consented, anonymized telemetry for evaluation.
10. **Clinician view (optional):** summaries and flagged sessions.

## 11. Data Strategy

- **Reuse:** UI-PRMD, KIMORE and IRDS for pretraining and baselines; check each licence and re-extraction feasibility.
- **Own dataset (primary contribution candidate):** phone-RGB video of 6–8 exercises, correct and deliberately incorrect variants, multiple angles, devices, lighting and clothing, with demographic metadata and clinician ratings. Target \[pilot scale\]: ≥ 60 participants including patients, with minimum per-stratum counts from section 4.
- **Reference measurements:** goniometer or calibrated multi-view for a validation subset.
- **Labelling:** rubric-based, two raters, adjudication of disagreements, labelling tool with blinded presentation.
- **Splits:** by participant (never by frame or repetition), plus a held-out device split and a held-out exercise split. Freeze the test set before any tuning.
- **Release:** de-identified keypoints and labels under a clear licence with a datasheet; raw video only with explicit consent and ethics approval.

## 12. Evaluation Framework Summary

| Layer | Question | Metric | Reference |
| --- | --- | --- | --- |
| Pose | Are keypoints and angles accurate? | MAE, RMSE, ICC, Bland–Altman | Reference capture |
| Score | Is the quality score right? | MAE, Spearman, AUROC | Clinician ratings |
| Uncertainty | Does it know when it does not know? | ECE, risk-coverage, AURC | Held-out failures |
| Equity | Who does it fail for? | Subgroup MAE with CIs, abstention gaps | Metadata |
| Clinical | Does it agree with clinicians? | ICC, weighted kappa, % agreement vs inter-rater | Rater panel |
| System | Is it usable in real time? | Latency, FPS, battery | Devices |
| Outcome | Does feedback help? | Form quality, adherence | Pilot |

**Baselines:** (1) benchmark-trained per-exercise ST-GCN, (2) same on noisy keypoints, (3) heuristic angle-threshold rules (the clinical-common-sense baseline that deep models must beat), (4) a published method re-implemented where code exists.

## 13. Ethics, Safety and Regulation

- Ethics approval before any human-subject data; informed consent separate for participation, demographic metadata, video retention and data sharing.
- Data protection compliance under the applicable law (for example India's DPDP Act, GDPR) including purpose limitation, retention limits and breach procedure.
- Safety: the system advises only within prescribed limits, states clearly that it does not replace a clinician, escalates pain reports and red-flag symptoms to a human, and never claims diagnosis.
- Check the regulatory status of software of this kind in the intended market before any real-world deployment; research use does not require device clearance but marketing claims would.
- Transparency: publish limitations, subgroup tables and failure examples.

## 14. Key Decisions Needing Your Confirmation

| Decision | Options | Recommendation |
| --- | --- | --- |
| Primary estimator | BlazePose / heavier model / compare both | Compare BlazePose with one heavier model as an ablation; ship the lightweight one |
| Reference system | Marker mocap / calibrated multi-view / goniometer | Best available; document the reference's own error |
| Population | Healthy only / healthy + patients | Include patients; label simulated impairments honestly |
| Exercise set | Lower limb / shoulder / both | Start 6–8, balanced |
| Platform | Native app / web | Web first (fast iteration, ONNX Runtime Web), native later |
| Pilot design | RCT / crossover | Crossover if recruitment is small |

## 15. Limitations of This Blueprint

Targets are proposals; recruitment, clinician access and ethics timelines are the largest schedule risks; conformal guarantees weaken under distribution shift; fairness conclusions will remain limited by the sample you can recruit; efficacy claims need a larger trial than any pilot.
