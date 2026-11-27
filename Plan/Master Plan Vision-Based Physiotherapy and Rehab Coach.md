# Master Plan: Vision-Based Physiotherapy and Rehab Coach

*End-to-end execution checklist from kickoff to publication. Companion to the Solution Blueprint. 27 November 2026.*

## How to Use This Plan

- The plan has **12 phases (P0–P11)**, each split into numbered sub-phases with a task checklist, deliverables and an exit gate. Work top to bottom; do not close a phase until every box is ticked and its gate is passed.
- Tick items as `- [x]`. Anything added mid-project goes into the **Change Log** at the end with a date and reason.
- Durations are in **weeks from kickoff (W)** and assume a 1–3 person team. They are estimates; the critical-path risks are ethics approval, clinician access and recruitment (see Risk Register).
- Targets marked **\[target\]** come from the Solution Blueprint and must be confirmed or replaced at Gate G2.
- Naming: gaps G1–G8 refer to the Blueprint.

## Timeline at a Glance

| Phase | Name | Weeks | Gate |
| --- | --- | --- | --- |
| P0 | Foundations and governance | W1–2 | G0 |
| P1 | Scope lock and literature consolidation | W2–4 | G1 |
| P2 | Ethics, protocol and recruitment readiness | W3–8 | G2 |
| P3 | Baseline reproduction on public benchmarks | W4–8 | G3 |
| P4 | Data collection and annotation | W8–20 | G4 |
| P5 | Pose pipeline validation and noise characterization | W10–16 | G5 |
| P6 | Model development | W14–26 | G6 |
| P7 | Uncertainty, personalization and fairness mitigation | W20–30 | G7 |
| P8 | Feedback engine and on-device prototype | W22–34 | G8 |
| P9 | Evaluation studies and pilot | W30–40 | G9 |
| P10 | Paper, dataset and code release | W36–46 | G10 |
| P11 | Closeout, maintenance and next steps | W46–48 | G11 |

---

## P0. Foundations and Governance (W1–2)

**Goal:** a working environment, clear roles and a decision trail.

### P0.1 Team, roles and decision rights

- [ ] Name project lead, ML lead, software lead, clinical advisor, data/ethics lead (one person may hold several roles)
- [ ] Write a one-page charter: problem, research questions RQ1–RQ5, success definition, non-goals (not a certified medical device)
- [ ] Agree decision rule (who decides scope changes and gate passes)
- [ ] Set meeting cadence (weekly sync, monthly review against this plan)

### P0.2 Infrastructure

- [ ] Git repository with branch protection, issue tracker mapped to this plan's IDs
- [ ] Reproducible environment (pinned Python, lockfile, container image); GPU access confirmed
- [ ] Experiment tracking (for example MLflow or Weights & Biases), dataset versioning (DVC or equivalent), secrets handling
- [ ] Secure, access-controlled storage for sensitive data separate from code; backup policy
- [ ] Continuous integration running tests and linting

### P0.3 Research hygiene

- [ ] Reference manager set up; literature review document imported, citations re-verified against full texts
- [ ] Pre-registration template chosen (for example OSF) and a lab-notebook convention
- [ ] Naming, seeding and logging standards written down

**Deliverables:** charter, repo, environment, tracker, storage. **Gate G0:** a new team member can reproduce a hello-world experiment from the repo in under a day.

---

## P1. Scope Lock and Literature Consolidation (W2–4)

**Goal:** freeze what is being built and answered.

### P1.1 Scope decisions (from Blueprint section 14)

- [ ] Choose exercise set (6–8 exercises; list each with body region, plane, expected keypoints, common errors)
- [ ] Choose primary estimator and comparison estimators
- [ ] Choose population strategy (healthy, patients, simulated impairments labelled as such)
- [ ] Choose platform (web first or native)
- [ ] Choose reference measurement method and record its own known error

### P1.2 Literature consolidation

- [ ] Extend search inside Google Scholar, PubMed, IEEE Xplore, arXiv, Scopus using the query families in the review; log queries and dates
- [ ] Screen with inclusion/exclusion rules; keep a PRISMA-style flow count
- [ ] Extract per-paper table: dataset, model, input, metric, population, subgroup reporting, code availability, conflicts of interest
- [ ] Identify reusable code and licences
- [ ] Update gap list; confirm no recent paper has already closed G1–G8

### P1.3 Hypotheses and analysis plan

- [ ] Finalize H1–H4 and add secondary hypotheses
- [ ] Draft statistical analysis plan: primary/secondary outcomes, tests, multiplicity handling, subgroup rule, sample-size reasoning

**Deliverables:** frozen scope doc, evidence table, draft analysis plan. **Gate G1:** supervisor/clinical advisor signs off scope; novelty re-checked.

---

## P2. Ethics, Protocol and Recruitment Readiness (W3–8)

**Goal:** be permitted and able to collect data before touching participants.

### P2.1 Ethics and legal

- [ ] Identify the ethics committee/institutional board and its lead time; submit protocol
- [ ] Informed consent forms: participation, demographic metadata, video retention, data sharing (separately consentable), withdrawal rights
- [ ] Data-protection review under the applicable law (purpose, retention, cross-border, breach plan)
- [ ] Data-management plan: pseudonymization key storage, access list, retention and deletion schedule
- [ ] Safety plan: stopping rules, adverse-event reporting, clinician on call during sessions, insurance check
- [ ] Regulatory note: written statement of intended use (research only) and claims policy

### P2.2 Collection protocol

- [ ] Exercise scripts with correct and deliberately incorrect variants, repetitions per set, rest rules, fatigue limits
- [ ] Recording setup spec: camera heights, distances, angles (frontal, 45°, sagittal), devices, lighting conditions, backgrounds, clothing variants
- [ ] Reference measurement protocol (goniometer or calibrated multi-view) for the validation subset
- [ ] Metadata schema (age band, sex, body-habitus category, skin-tone scale, clothing, mobility aids, impairment status, device, lighting) with data dictionary
- [ ] Stratified recruitment targets and minimum participants per stratum; minimum-subgroup rule (≥ 15 participants \[target\])
- [ ] Sample-size justification and expected attrition

### P2.3 Annotation design

- [ ] Clinician rubric per exercise (form items plus overall 0–5 rating), pilot-tested on 10 videos
- [ ] Rater training and calibration session; blinding procedure
- [ ] Annotation tool selected or built (blind presentation, timestamped per-repetition labels)
- [ ] Agreement targets (ICC and weighted kappa thresholds) and adjudication rule

### P2.4 Recruitment channels

- [ ] Partner clinic(s) or physiotherapists secured in writing
- [ ] Recruitment materials, screening criteria, compensation policy
- [ ] Community recruitment plan to reach under-represented strata

**Deliverables:** ethics approval, consent forms, protocol, rubric, schema, recruitment plan. **Gate G2:** approval granted; protocol frozen; targets confirmed or revised.

---

## P3. Baseline Reproduction on Public Benchmarks (W4–8, parallel with P2)

**Goal:** credible baselines and a working training stack before own data exists.

### P3.1 Data acquisition

- [ ] Obtain UI-PRMD, KIMORE and IRDS; verify licences and terms
- [ ] Write loaders, unit tests, and a canonical-skeleton converter with documented joint mappings
- [ ] Exploratory data analysis: class balance, per-exercise counts, score distributions, subject counts

### P3.2 Baseline models

- [ ] Heuristic angle-threshold baseline per exercise
- [ ] Per-exercise ST-GCN regression baseline
- [ ] Re-implement at least two published methods where code exists; log deviations
- [ ] Cross-validation by subject; reproduce reported numbers within tolerance or document why not

### P3.3 Evaluation harness

- [ ] Single evaluation script producing MAE, RMSE, Spearman, AUROC, calibration plots
- [ ] Participant-level bootstrap CIs; fixed seeds; results written to the tracker
- [ ] Leakage audit (no subject, repetition or augmentation overlap across splits)

**Deliverables:** reproducible baseline table. **Gate G3:** baselines reproduced; harness reused unchanged for all later phases.

---

## P4. Data Collection and Annotation (W8–20)

**Goal:** the project's own phone-RGB dataset with metadata and clinician labels.

### P4.1 Pilot recordings

- [ ] Dry run with 3–5 volunteers; test devices, lighting, framing guides, upload flow
- [ ] Fix issues (mirroring, audio cue timing, file naming, clock sync)
- [ ] Freeze the recording protocol version

### P4.2 Main collection

- [ ] Recruit and consent participants, tracking counts against strata weekly
- [ ] Record all exercises, correct and incorrect variants, multiple angles/devices/lighting
- [ ] Record the reference-measured subset
- [ ] Include patients (or labelled simulated impairments if delayed) per P1.1
- [ ] Weekly data-quality audit: dropped frames, missing metadata, framing failures
- [ ] Re-balance recruitment if any stratum lags at week-10 and week-16 checkpoints

### P4.3 Annotation

- [ ] Two clinicians rate every video independently; adjudicate disagreements
- [ ] Compute inter-rater reliability; retrain raters if below threshold
- [ ] Per-aspect labels and repetition boundaries
- [ ] Lock labels; version the dataset

### P4.4 Dataset engineering

- [ ] Pseudonymize; separate identity from data
- [ ] Create participant-level splits: train, validation, test, held-out device, held-out exercise
- [ ] **Freeze the test set** and record its hash before any model tuning
- [ ] Write a datasheet (collection, composition, uses, limits, consent terms)

**Deliverables:** versioned dataset, labels, splits, datasheet. **Gate G4:** target participant counts met per stratum (or shortfall formally documented), inter-rater agreement acceptable, test set frozen.

---

## P5. Pose Pipeline Validation and Noise Characterization (W10–16)

**Goal:** know exactly how wrong the keypoints are, and when (closes the foundation of G1).

### P5.1 Extraction

- [ ] Run each candidate estimator on all videos; store keypoints, visibility, timestamps
- [ ] Verify front-camera mirroring handled; left/right consistency checks
- [ ] Temporal smoothing options compared (none, One Euro, Savitzky–Golay)

### P5.2 Validity against reference

- [ ] Compute joint-angle error vs reference: MAE, RMSE, ICC, Bland–Altman limits of agreement
- [ ] Break down error by exercise, joint, angle range, viewing angle, distance, device, lighting, clothing
- [ ] Test-retest reliability across sessions

### P5.3 Failure analysis

- [ ] Catalogue failure modes (occlusion, swaps, drift, foot loss, loose clothing) with examples
- [ ] Build the plausibility checks (bone-length variance, angle limits, temporal jumps) and measure their detection performance
- [ ] Fit the empirical noise model for augmentation

### P5.4 Estimator decision

- [ ] Compare estimators on accuracy, subgroup behaviour, latency; record the decision and rationale

**Deliverables:** validity report, noise model, failure atlas, estimator choice. **Gate G5:** noise model validated on held-out recordings; estimator selected.

---

## P6. Model Development (W14–26)

**Goal:** a unified, exercise-conditioned quality model that survives phone-keypoint input (G1, G7).

### P6.1 Feature engineering

- [ ] Normalization pipeline (root-centering, torso scaling, optional rotation alignment)
- [ ] Angle, angular-velocity and segment-length features; ablation switches for each group
- [ ] Repetition and phase segmentation; validated against annotated boundaries

### P6.2 Architectures

- [ ] Per-exercise ST-GCN on phone keypoints (control)
- [ ] Unified ST-GCN with exercise embedding
- [ ] Contrastive pretraining variant
- [ ] Transformer-over-joints variant (optional)
- [ ] Per-aspect auxiliary heads aligned to the rubric

### P6.3 Training strategy

- [ ] Pretrain on public skeletons, fine-tune on own data; compare to training from scratch
- [ ] Noise-aware augmentation from the P5 noise model; ablate each augmentation
- [ ] Loss selection (smooth L1, ordinal, contrastive weights); hyperparameter search on validation only
- [ ] Model-size and latency budgets tracked from the start

### P6.4 Gap-closure experiments (G1)

- [ ] Paired transfer experiment: clean input vs phone input vs phone input with mitigation
- [ ] Compute the gap closure ratio with CIs
- [ ] Held-out-exercise and held-out-device results reported separately from held-out-people results

### P6.5 Interpretability

- [ ] Joint-importance maps; compare with clinician rubric aspects on a labelled sample
- [ ] Draft feedback taxonomy (error type to message) for P8

**Deliverables:** trained models, ablation table, gap-closure results. **Gate G6:** validation targets met or revised with justification; no test-set use yet.

---

## P7. Uncertainty, Personalization and Fairness Mitigation (W20–30)

**Goal:** make it safe and equitable (G2, G3, G4).

### P7.1 Uncertainty and abstention

- [ ] Input-quality gate with Ready / Adjust / Unsure states
- [ ] Model-confidence estimators compared (ensemble, windowed variance, learned quality classifier)
- [ ] Calibration (reliability diagrams, ECE); conformal or calibrated thresholds on a held-out calibration set
- [ ] Cost-weighted operating point; risk-coverage curves and AURC
- [ ] Report abstention rate by subgroup

### P7.2 Personalization for impaired movement

- [ ] Reference-repetition onboarding and personal templates
- [ ] Absolute vs relative scoring implemented and compared
- [ ] Prescription-aware limit rules
- [ ] Few-shot adaptation experiment; between- vs within-person error ratio

### P7.3 Fairness audit

- [ ] Compute subgroup metrics at participant level with bootstrap CIs; apply the minimum-subgroup rule
- [ ] Mixed-effects analysis with participant random effects and device/lighting covariates (to separate confounding)
- [ ] Synthetic-avatar stress tests as supplementary evidence only
- [ ] Identify gaps; apply mitigations (rebalancing, colour/illumination augmentation, estimator choice, test-time normalization)
- [ ] Re-audit after mitigation; report both before and after

### P7.4 Safety rules

- [ ] Red-flag rules (pain reports, dizziness, unsafe movement) route to a human and stop feedback
- [ ] Clinician review of all feedback wording

**Deliverables:** calibrated gating, personalization module, fairness audit report. **Gate G7:** miss-rate and subgroup-gap results documented against targets; decision recorded on which mitigations ship.

---

## P8. Feedback Engine and On-Device Prototype (W22–34)

**Goal:** a usable, private, real-time coach (G8).

### P8.1 Export and optimization

- [ ] Export to ONNX/TFLite; verify numerical parity with the training model
- [ ] INT8 quantization evaluated for accuracy loss; pruning/distillation if needed
- [ ] Latency, FPS, memory and battery benchmarks on at least 3 Android tiers, 1 iOS device, 2 browsers

### P8.2 Application

- [ ] Capture screen with framing guide and environment checks (light, distance, full body visible)
- [ ] Exercise selection and prescription entry; onboarding calibration flow
- [ ] Real-time skeleton overlay and rep counter
- [ ] Single-correction-at-a-time feedback with audio and visual modes; rate limiting
- [ ] Session summary and progress view; optional clinician export
- [ ] Accessibility: large text, audio-only, colour-blind-safe overlay, seated-exercise mode
- [ ] Offline-first operation and later sync

### P8.3 Privacy and security

- [ ] Video processed on device only by default; opt-in upload of keypoints/scores only
- [ ] Camera-active indicator, delete-my-data function, retention limits
- [ ] Threat model and dependency review; no third-party trackers

### P8.4 Usability

- [ ] Cognitive walk-through; 5–8 user tests including older adults and a patient; fix top issues
- [ ] System Usability Scale baseline

### P8.5 Quality

- [ ] Unit, integration and device tests; crash/error logging; regression test on frozen sample videos

**Deliverables:** working prototype, benchmark report, usability findings. **Gate G8:** latency/FPS/size budgets met \[target\], no video leaves the device by default, zero critical safety defects.

---

## P9. Evaluation Studies and Pilot (W30–40)

**Goal:** the final, pre-registered evidence.

### P9.1 Final offline evaluation on the frozen test set

- [ ] Pre-register the analysis plan and primary outcomes before unlocking the test set
- [ ] Run each system once on the test set; no tuning afterwards
- [ ] Report pose validity, score accuracy, clinician agreement vs inter-clinician ceiling, calibration, risk-coverage, subgroup tables, ablations, baselines
- [ ] Held-out device and held-out exercise results

### P9.2 Clinical agreement study

- [ ] Fresh videos rated by blinded clinicians; compute ICC, weighted kappa, percent agreement, Bland–Altman
- [ ] Non-inferiority test against the inter-clinician agreement margin

### P9.3 Pilot study of feedback effect (G5)

- [ ] Finalize design (randomized or crossover), outcome measures, blinding of raters, stopping rules
- [ ] Register the trial/pilot as the ethics body requires
- [ ] Run sessions; record adherence, form quality, usability, adverse events
- [ ] Analyse per plan; report effect sizes with CIs; treat as feasibility evidence

### P9.4 Robustness and failure review

- [ ] Stress tests: lighting, clothing, angle, distance, occlusion, multiple people, low-end device
- [ ] Failure case gallery with root causes

### P9.5 Negative and null results

- [ ] Document everything that did not work, with reasons; keep for the paper and repository

**Deliverables:** locked results tables, clinical agreement report, pilot report. **Gate G9:** all pre-registered analyses executed; deviations documented.

---

## P10. Paper, Dataset and Code Release (W36–46)

**Goal:** publish and make it reproducible.

### P10.1 Manuscript

- [ ] Structure: abstract, problem statement, methods overview, main findings and conclusion, introduction (territory, niche, purpose), literature review, methodology, results, discussion, conclusion, acknowledgements, references
- [ ] Choose target venues (rehabilitation engineering, digital health, computer vision for health); follow reporting guidelines relevant to the design
- [ ] Figures: pipeline, gap-closure chart, risk-coverage, subgroup forest plots, failure gallery
- [ ] Limitations section written candidly (sample, simulated impairments, single-site, short pilot)
- [ ] Internal review by clinical advisor and one external reader; address comments
- [ ] Verify every citation and number against sources

### P10.2 Release

- [ ] De-identified keypoints, labels, metadata and datasheet under a clear licence; raw video only if consented
- [ ] Code, configs, seeds, trained weights, evaluation scripts; a one-command reproduction
- [ ] Model card (intended use, limits, subgroup results, failure modes)
- [ ] Small-cell suppression check before publishing demographic tables

### P10.3 Dissemination

- [ ] Preprint, then journal/conference submission; respond to reviews
- [ ] Short plain-language summary for clinicians and participants
- [ ] Return results to participants who opted in

**Deliverables:** manuscript, dataset, code, model card. **Gate G10:** submitted; release checklist passed.

---

## P11. Closeout, Maintenance and Next Steps (W46–48)

### P11.1 Closeout

- [ ] Final reconciliation of this checklist; unchecked items explained
- [ ] Archive data per retention plan; delete what must be deleted
- [ ] Retrospective: what worked, schedule variance, lessons

### P11.2 Maintenance

- [ ] Issue triage process for the public repo; dependency update schedule
- [ ] Plan for estimator version changes (re-calibration, re-test)

### P11.3 Future work backlog

- [ ] Larger multi-site trial; more exercises; 3D lifting; clinician dashboard; multilingual feedback; regulatory pathway assessment

**Gate G11:** project formally closed.

---

## Cross-Cutting Tracks (run through all phases)

- **Quality:** every result reproducible from tagged code, data version and seed.
- **Equity:** subgroup metrics are logged by default in every experiment, not added at the end.
- **Safety and ethics:** monthly review of adverse events, consent changes and data-access logs.
- **Documentation:** decision log, experiment log, data dictionary, API docs.
- **Budget:** track compute, devices, participant compensation, clinician time, publication fees.

## Risk Register

| Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- |
| Ethics approval delays | Medium | High | Submit early; start P3/P5 on public data and volunteers allowed without approval | Ethics lead |
| Patient recruitment too slow | High | High | Multiple clinics; labelled simulated impairments; widen inclusion; adjust claims | Project lead |
| Subgroup sizes too small | High | Medium | Stratified targets; report as insufficient; avoid overclaiming | Data lead |
| Rater disagreement | Medium | Medium | Rubric training; adjudication; report agreement ceiling | Clinical advisor |
| Pose estimator update changes outputs | Medium | Medium | Pin versions; regression tests | ML lead |
| Domain gap not closable | Medium | Medium | Report honestly; still a valid contribution | ML lead |
| Latency/battery misses budget | Medium | Medium | Quantization, distillation, lighter estimator | Software lead |
| Data breach or consent error | Low | Very high | Pseudonymization, access control, audits | Ethics lead |
| Scope creep | High | Medium | Change log, gate reviews, backlog | Project lead |
| Test-set leakage | Low | High | Frozen hash, leakage audit, one-shot evaluation | ML lead |

## Master Checklist of Gates

- [ ] G0 Environment and governance ready
- [ ] G1 Scope frozen, novelty re-checked
- [ ] G2 Ethics approved, protocol frozen
- [ ] G3 Baselines reproduced, harness fixed
- [ ] G4 Dataset complete, labels agreed, test set frozen
- [ ] G5 Noise model and estimator decision done
- [ ] G6 Unified model validated on validation data
- [ ] G7 Uncertainty, personalization and fairness audit complete
- [ ] G8 Prototype meets latency, privacy and safety bars
- [ ] G9 Pre-registered evaluation and pilot executed
- [ ] G10 Paper submitted, data and code released
- [ ] G11 Project closed

## Definition of Done

The project is complete when: (1) all gates above are ticked; (2) each gap G1–G8 has a documented result against its success criterion, whether met or not; (3) every claim in the paper traces to a logged experiment; (4) subgroup results and failure cases are published; (5) data, code and model card are released within consent limits; (6) limitations are stated plainly.

## Change Log

| Date | Change | Reason | Approved by |
| --- | --- | --- | --- |
|  |  |  |  |
