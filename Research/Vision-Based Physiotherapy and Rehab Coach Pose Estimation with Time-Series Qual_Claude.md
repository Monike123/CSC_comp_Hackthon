# Vision-Based Physiotherapy and Rehab Coach: Pose Estimation with Time-Series Quality Scoring for Home Rehabilitation

*A structured literature review, comparative analysis and gap analysis. Prepared with AI assistance (web-based literature search), 27 November 2026.*

## Abstract

**Problem.** Home-based rehabilitation suffers from low adherence and unsupervised, often incorrect exercise execution. Computer-vision coaches that read a patient's movement from an ordinary phone camera could close this gap, but it is unclear whether the algorithms published so far are ready for real homes and real patients.

**Approach.** We conducted a structured web-based literature review of pose-estimation validation studies, skeleton-based exercise-quality-assessment (EQA) models, commercial and clinical evaluations of camera-based coaching, telerehabilitation adherence evidence, and fairness research on pose estimators. We compared studies across five axes (input modality, model family, dataset realism, evaluation metric, deployment readiness) and combined them in a qualitative evidence synthesis. A quantitative meta-analysis was judged inappropriate because outcome measures are too heterogeneous.

**Main findings.** (1) Graph-convolutional and recurrent models score well on the two main public datasets, UI-PRMD and KIMORE, but those datasets use depth-camera or lab-grade skeletons, not phone-RGB keypoints. (2) Monocular pose estimators such as MediaPipe BlazePose are valid for large dynamic joint motions but show task- and angle-dependent errors. (3) The one clinical-style validation of a phone-based coach found agreement with physiotherapists comparable to agreement between two physiotherapists, but on only six exercises in one condition. (4) Generalization across patients with impaired movement is weak. (5) Demographic fairness of pose estimators, including skin tone, is barely measured.

**Conclusion.** The field has strong models, weak real-world validation. The niche is an end-to-end, on-device coach evaluated under a realism-and-equity protocol: noisy RGB keypoints, impaired-movement patients, subgroup reporting and uncertainty-aware feedback.

## Problem Statement

Patients prescribed home exercises often perform them rarely or incorrectly, and clinicians cannot observe them. A useful automated coach must answer three questions in real time: what exercise is this, how well is it being done (a quality score, not just correct/incorrect), and which joint or phase is wrong. Existing systems typically solve one of these on clean data. The problem this study addresses is the lack of evidence that quality-scoring models remain accurate, fair and useful when fed noisy phone-camera pose estimates from diverse patients in uncontrolled homes.

**Research questions**

1. How accurate and reliable are monocular, phone-class pose estimators for the joint kinematics a rehab coach needs?
2. Which model families lead exercise-quality assessment, and under what data conditions were they tested?
3. What evidence exists that camera-based feedback matches clinicians and improves adherence?
4. Is pose-estimation performance equitable across skin tone, body habitus, age and impairment?
5. Where is the gap, and what would a credible new contribution look like?

## Indication of Methodologies

The study is a structured narrative review with qualitative evidence synthesis, a comparative analysis of model families and validation designs, and a case-study analysis of one commercial system (Kaia Motion Coach). Evidence was found by web search of journals, preprint servers and institutional repositories (Google Scholar-style searching of PubMed Central, Frontiers, MDPI, JMIR, IEEE TNSRE, Nature Scientific Reports and arXiv). No new patient data were collected.

## Main Findings and Principal Conclusion

The literature supports a feasible technical path (RGB video to pose keypoints to spatio-temporal quality scoring to feedback) but does not yet support clinical claims. The decisive gaps are the domain gap between benchmark skeletons and phone keypoints, absence of subgroup (fairness) evaluation, poor generalization to impaired movement, and no direct evidence linking model-generated feedback to better adherence or outcomes. A study that closes these gaps, particularly with transparent subgroup reporting, would be genuinely novel.

## 1. Introduction

### 1.1 Establishing the territory

Human pose estimation (HPE) locates body parts and builds a skeleton from images or video. Deep-learning methods have raised accuracy substantially, though depth ambiguity, occlusion and limited training data remain open challenges (Zheng et al., survey of 250+ papers). Applications have expanded from entertainment into sport and exercise (Badiola-Bengoa & Mendez-Zorrilla, 2021) and into rehabilitation, where markerless pose estimation is viewed as a promising form of telerehabilitation.

A 2026 systematic review in *Frontiers in Rehabilitation Sciences* (PRISMA 2020) proposes a Perception–Assessment–Coaching (PAC) taxonomy and argues that most vision work solves classification (what is being done) while rehabilitation needs action quality assessment (how well it is being done). It also notes the ill-posed nature of recovering 3D pose from 2D images and the lack of frameworks that integrate biomechanical constraints with motor-learning theory.

The clinical motivation is adherence. A systematic review of randomised trials reports that adherence to physiotherapist-prescribed home programmes can be as low as about 50%, and that adding digital interventions likely improves adherence in the short term, with longer-term effects uncertain; trials were of low-to-moderate quality and too heterogeneous to pool. A review of 18 randomised trials of videoconferencing telerehabilitation reported higher adherence to home exercise than in-person care, and similar or better attendance in most studies.

### 1.2 Establishing the niche

Three bodies of work meet here but are rarely evaluated together: (a) pose-estimation validity studies, which test joint angles against motion capture; (b) EQA model papers, which score exercises on benchmark skeleton datasets; and (c) clinical or commercial evaluations of deployed coaches. Each is strong in isolation. The niche is the intersection: a quality-scoring model trained and tested on the noisy keypoints a phone actually produces, in patients, with fairness reporting.

### 1.3 Purpose of this study

To map what is known, locate the weakest links in the pipeline, and define a research design and evaluation protocol for a vision-based rehab coach that is accurate, equitable and deployable on ordinary hardware (for example via ONNX on a mobile or web client).

## 2. Literature Review

### 2.1 Reviews and taxonomies

A review in *Multimedia Systems* (DOI 10.1007/s00530-021-00815-4) surveys 20 years of vision-based rehabilitation and assessment and observes that researchers have almost exclusively relied on joint positions as low-level features, comparing a patient's joint sequences with healthy executions. Sardari et al. systematically review AI for skeleton-based rehabilitation action evaluation, organizing the field by task definition, input modality and learning strategy. A critical review of AI in postural management concludes that AI-based HPE offers objective, continuous assessment, while flagging usability, privacy and healthcare-integration barriers. An earlier critical overview of markerless HPE for rehabilitation compared joint localization accuracy with physiotherapy requirements and noted that monocular 3D pose estimation remains difficult.

### 2.2 Pose estimation validity against motion capture

- **MediaPipe BlazePose** is a lightweight 33-keypoint monocular model suited to inexpensive hardware, reportedly trading some anatomical accuracy against heavier models such as OpenPose for lower computational cost.
- A 2026 *JMIR Rehabilitation and Assistive Technologies* study of single-camera BlazePose for knee angle across squat, sit-to-stand and single-leg stance found promising validity for dynamic flexion tasks but clear failure modes: angle-dependent static bias (RMSE 15.49° with over-estimation at shallow and under-estimation at deep flexion), very poor validity for single-leg stance (ICC 0.136) and session-to-session bias drift.
- Menychtas et al. (2023) compared OpenPose and MediaPipe with Vicon and video annotation and found motion tracking comparable to marker-based systems but difficulty with joints showing small, clinically important motion.
- A 2026 *Sensors* study of a three-camera MediaPipe system against Vicon (six healthy adults, squat and lunge) examined how landmark-visibility thresholds affect accuracy and data availability, and compared two- versus three-camera reconstruction.
- A 2025 *Sensors* study showed camera viewing angle affects OpenPose validity, a practical issue for unsupervised home use.
- In occupational lifting, the multi-view system OpenCap and monocular MediaPipe have been compared against Vicon, with performance reported to decline for asymmetric or partially occluded multi-planar movement.

### 2.3 Exercise quality assessment models

Two public skeleton datasets dominate: **UI-PRMD** (University of Idaho; healthy subjects, correct/incorrect labels) and **KIMORE** (real patients with clinical scores). IntelliRehabDS (IRDS) is a third. Comparative points:

| Work | Model family | Data | Notable idea |
| --- | --- | --- | --- |
| Deb et al., IEEE TNSRE 2022 | Spatio-temporal GCN with continuous score regression | KIMORE, UI-PRMD | Predict scores rather than discrete labels |
| EGCN, IJCAI 2022 | Ensemble GCN using position and orientation features | UI-PRMD, KIMORE | Model-level ensembling; critiques evaluation criteria |
| Mourchid et al., MR-STGN (2023) | Multi-residual ST graph network with attention fusion | UI-PRMD | Angular plus positional skeletons |
| Mourchid & Slama, D-STGCNT (2024) | Dense ST-GCN with ConvGRU and transformer | KIMORE, UI-PRMD | Joint-importance attention for feedback; lighter than ConvLSTM |
| He et al., IEEE TNSRE 2024 | Expert-knowledge GCN with gated pooling | KIMORE | Clinician knowledge shapes graph features |
| Karlov, Abedi & Khan (2024) | Supervised contrastive ST-GCN with hard and soft negatives | UI-PRMD, IRDS, KIMORE | One model across exercises instead of one per exercise |

A recurring limitation, stated explicitly by Karlov et al., is dependence on a separate model per exercise, with datasets providing many samples spread thinly across exercise types. Datasets differ in labelling: KIMORE uses clinically validated questionnaires, whereas UI-PRMD and IRDS use binary correct/incorrect labels.

### 2.4 Deployed and clinical evaluations

- **Kaia Motion Coach** (Biebl et al., *JMIR* 2021): in patients with knee or hip osteoarthritis, app–physiotherapist percent agreement was 0.828 versus 0.833 between two physiotherapists, supporting non-inferiority across six exercises. It is a small prospective cohort and Kaia staff were co-authors.
- **AI squat-form app trial** (*Scientific Reports*, 2021; n = 30, randomized, blinded): the app showed ability to identify correct squat form but limited ability to identify incorrect form, which reduced diagnostic capability.
- **Sword Health** reports high programme completion and outcomes equal to in-person physiotherapy, but its sensor-based system differs from camera-only coaching and some figures on its site are internal company data, so they should be treated as vendor claims.

### 2.5 Patients with impaired movement

Most pose models are trained on typical movement. A 2026 *JMIR* study notes that stroke patients' compensatory movements and reduced range of motion differ from normative training data, which can introduce tracking errors. In a 2025 *Frontiers in Medicine* webcam study of compensation detection after stroke, models trained on raw MediaPipe keypoints failed to generalize between people (about 50% accuracy), custom kinematic features raised this to about 70%, while within-person classification exceeded 90%. Video-based gait analysis after stroke has nonetheless shown accurate step length, step time and hip and knee kinematics. Together these suggest personalization and calibration are essential.

### 2.6 Fairness and equity

Sony AI researchers (LaChance et al., AAAI 2023 workshop) found that popular pose datasets lack demographic labels and that, in a hand-annotated COCO subset of 657 images, only 17 images showed darker-skinned females versus 394 lighter-skinned males. Automated and manual demographic annotations differed by over 30% for age and gender and up to 70% for skin tone. Performance discrepancies existed across gender, age and skin tone for OpenPose, MoveNet and PoseNet, but the direction of skin-tone bias was sensitive to the sample, so conclusions are fragile. The FHIBE benchmark reported that pose-estimation models tended to perform better for younger people and lighter skin, with variation by model and task. A TU Delft thesis using synthetic OpenSim-driven avatars found a motion-capture model performed significantly better on seen than unseen skin tones. Notably, no rehab-specific EQA study located here reports subgroup performance.

## 3. Methodology

### 3.1 Design

Structured narrative review with qualitative evidence synthesis and comparative case analysis, following PRISMA-inspired transparency (search, screening, extraction) but not claiming full PRISMA compliance.

### 3.2 Search strategy

Web search and page retrieval (the stated methodology of web scraping and web search) across open-access and indexed sources. Query families: *pose estimation rehabilitation systematic review*; *MediaPipe BlazePose validity Vicon*; *UI-PRMD KIMORE GCN quality assessment*; *telerehabilitation adherence meta-analysis*; *pose estimation fairness skin tone*; *camera-based exercise feedback trial*; *pose estimation stroke impaired movement*.

### 3.3 Inclusion and extraction

Included: peer-reviewed articles, preprints and institutional reports on the five themes, 2018–2026. Extracted for each: input modality, model, dataset, metric, population, deployment setting, conflicts of interest. Preprints and vendor material were flagged and weighted lower.

### 3.4 Synthesis

Comparative tables and thematic synthesis. A pooled quantitative meta-analysis was not attempted because outcomes (ICC, RMSE, MAD, accuracy, percent agreement, adherence rate) and populations are not commensurable.

### 3.5 Limitations of the method

Search was not exhaustive and was not run inside Google Scholar itself; single-reviewer screening; recency bias; several sources were abstracts or snippets, so figures should be re-verified against full texts before citation.

## 4. Results

**R1. Pose estimation is adequate for gross joint motion, not uniformly.** Monocular estimators track large dynamic movements well but are weak on small joints, static or one-legged tasks, deep flexion, occlusion and unfavourable viewing angles.

**R2. Model research is mature on benchmarks.** GCN, GRU and transformer hybrids are competitive on KIMORE and UI-PRMD; frontier work is shifting toward cross-exercise models (contrastive learning) and interpretability via joint-importance attention.

**R3. Benchmarks do not match deployment.** The benchmark skeletons come from depth or lab-grade capture, while a deployed coach receives noisier RGB-derived keypoints; no reviewed EQA paper trains and tests end-to-end on phone-RGB keypoints with real patients.

**R4. Clinical evidence is thin but encouraging.** One noninferiority cohort (0.828 vs 0.833 agreement) and one randomized trial with mixed diagnostic findings, both limited in exercises and participants.

**R5. Impairment breaks generalization.** Between-person generalization of compensation detection was near chance on raw keypoints in stroke.

**R6. Equity is unmeasured.** Demographic reporting is largely absent from rehab pose research, and general pose benchmarks are demographically skewed.

**R7. Adherence benefit is plausible but not specific to vision.** Digital and tele-delivery improves home-exercise adherence in the short term, but no reviewed study isolates the contribution of automated camera feedback.

## 5. Discussion

### 5.1 Comparative differences

- **Sensor-based versus camera-only:** wearable or sensor systems avoid pose-estimation error but add hardware cost; camera-only is cheaper and scalable but inherits depth ambiguity and viewpoint sensitivity.
- **Monocular versus multi-view:** multi-view improves accuracy but is impractical at home; monocular is the realistic target and needs uncertainty handling.
- **Binary versus continuous scoring:** continuous scores (KIMORE-style) support progress tracking and clinical anchoring; binary labels support quick feedback but hide severity.
- **Per-exercise versus unified models:** unified models reduce data needs per exercise and ease deployment.

### 5.2 Where is the gap

1. **Domain gap:** train on benchmark skeletons, deploy on phone keypoints, never tested.
2. **Population gap:** impaired movement, older age and varied body habitus are under-represented.
3. **Equity gap:** no subgroup reporting across skin tone, clothing, lighting and body size.
4. **Uncertainty gap:** systems score every frame even when keypoints are unreliable; the squat trial suggests missed incorrect form is a real risk.
5. **Outcome gap:** no direct link from model feedback to adherence or clinical change.
6. **Clinical anchoring gap:** error metrics such as MAE are rarely related to clinically meaningful differences or clinician agreement.

### 5.3 What we are trying to achieve (proposed contribution)

This is a research design, not a result. It has not been run.

- **Pipeline:** RGB video, on-device pose estimator (MediaPipe BlazePose or a comparable lightweight model), joint-angle and angular-velocity features, ST-GCN and/or BiLSTM quality regressor, joint-level attribution for feedback, export to ONNX for mobile or web.
- **Realism protocol:** train and test on keypoints from phone-class RGB, including a Kinect-or-mocap-to-RGB transfer experiment to quantify the domain gap; vary viewing angle, distance, lighting and clothing.
- **Equity protocol:** report all metrics by skin tone (for example Fitzpatrick or Monk scale), body habitus, age band, sex and impairment, with confidence intervals and an explicit minimum-subgroup-size rule, since small subgroups made earlier fairness findings unstable.
- **Uncertainty-aware feedback:** gate feedback on keypoint visibility and model confidence; abstain and prompt repositioning rather than guess.
- **Clinical anchoring:** compare to clinician ratings with percent agreement and weighted kappa, in the manner of the Kaia study, and relate MAE to the clinical scale.
- **Metrics:** MAE and correlation for quality score, per-joint error localization, latency and frames per second on mid-range phones, plus subgroup gaps.

**Hypotheses**

- H1: A model trained only on benchmark skeletons loses substantial accuracy on phone-derived keypoints.
- H2: Confidence-gated feedback reduces missed-error rate at an acceptable abstention rate.
- H3: Subgroup gaps exist and shrink with targeted augmentation and calibration.
- H4: A unified cross-exercise model performs within a tolerable margin of per-exercise models.

### 5.4 Practical and ethical considerations

On-device inference supports privacy because video need not leave the phone. Clinical claims need regulatory and clinician oversight, and feedback should be conservative. Vendor-sourced performance numbers should not be treated as independent evidence.

## 6. Conclusion

Vision-based rehab coaching is technically plausible and partly validated, but current evidence rests on clean benchmarks, small cohorts and unreported demographics. The most defensible, publishable contribution is not a slightly higher benchmark score but a rigorous test of whether quality assessment survives the move to phone-RGB keypoints, impaired movement and diverse users, with uncertainty-aware feedback and open subgroup reporting. The recommended next step is to assemble a pilot dataset with demographic metadata and clinician ratings, then run the domain-gap and subgroup experiments above.

## Acknowledgements

Literature was gathered by AI-assisted web search. All findings should be verified against the original full texts, and the authors of the cited work are gratefully acknowledged. No funding or conflicts to declare for this review.

## References

Verify each entry against the source before formal submission; several details were taken from abstracts or search excerpts.

1. Biebl JT, Rykala M, Strobel M, et al. App-based feedback for rehabilitation exercise correction in patients with knee or hip osteoarthritis: prospective cohort study. J Med Internet Res. 2021;23(7):e26658.
2. Deb S, Islam MF, Rahman S, Rahman S. Graph convolutional networks for assessment of physical rehabilitation exercises. IEEE Trans Neural Syst Rehabil Eng. 2022.
3. He T, Chen Y, Wang L, et al. An expert-knowledge-based graph convolutional network for skeleton-based physical rehabilitation exercises assessment. IEEE Trans Neural Syst Rehabil Eng. 2024.
4. Mourchid Y, Slama R. D-STGCNT: a dense spatio-temporal graph conv-GRU network based on transformer for assessment of patient physical rehabilitation. arXiv:2401.06150.
5. Mourchid Y, et al. MR-STGN: multi-residual spatio-temporal graph network using attention fusion for patient action assessment. arXiv:2312.13509 (2023).
6. Karlov M, Abedi A, Khan SS. Rehabilitation exercise quality assessment through supervised contrastive learning with hard and soft negatives. arXiv:2403.02772.
7. Ensemble-based graph convolutional network for skeleton-based rehabilitation exercise assessment (EGCN). Proc. IJCAI 2022, paper 511.
8. Vakanski A, et al. A data set of human body movements for physical rehabilitation exercises (UI-PRMD). 2018. Capecci M, et al. The KIMORE dataset. 2019.
9. Sardari S, Sharifzadeh S, Daneshkhah A, et al. Artificial intelligence for skeleton-based physical rehabilitation action evaluation: a systematic review. Swansea University repository (cronfa63069).
10. Perception, assessment, and coaching: a systematic review and taxonomy of computer vision-based physical rehabilitation techniques. Front Rehabil Sci. 2026;7. doi:10.3389/fresc.2026.1906327.
11. Computer vision-based rehabilitation and assessment review. Multimedia Systems. doi:10.1007/s00530-021-00815-4.
12. Badiola-Bengoa A, Mendez-Zorrilla A. A systematic review of the application of camera-based human pose estimation in the field of sport and physical exercise. Sensors. 2021;21(18):5996.
13. Zheng C, et al. Deep learning-based human pose estimation: a survey. arXiv:2012.13392.
14. Artificial intelligence in postural management: a critical review of detection, correction, and clinical applicability. PMC12910784.
15. Critical overview of computer vision-based marker-less human pose estimation for rehabilitation. PMC8492027.
16. Yue XA, Gu Y, Yu B. Validation of single-camera MediaPipe BlazePose for knee joint angle measurement across multiple functional tasks. JMIR Rehabil Assist Technol. 2026;13:e102399.
17. Menychtas D, et al. Pose estimation versus marker-based motion capture and video annotation. Front Rehabil Sci. 2023. doi:10.3389/fresc.2023.1238134.
18. Evaluation and error characterization of a multi-view 3D markerless motion capture system for human kinematics. Sensors. 2026;26(21):6773.
19. Influence of the camera viewing angle on OpenPose validity in motion analysis. Sensors. 2025;25(3):799.
20. Zhang M, Nieuwenhuys A, Boocock M, Zhang Y. Concurrent validity of markerless motion capture for occupational lifting. AUT Open Repository.
21. Compensatory movement detection after stroke with webcam pose estimation. Front Med. 2025. doi:10.3389/fmed.2025.1645369.
22. Track-UL: MediaPipe-based range-of-motion validity and reliability in stroke. JMIR Rehabil Assist Technol. 2026;13:e87128.
23. Video-based gait analysis in persons after stroke. PMC12142495.
24. LaChance J, Thong W, Nagpal S, Xiang A. A case study in fairness evaluation: current limitations and challenges for human pose estimation. AAAI 2023 Workshop R2HCAI.
25. FHIBE: a fair human-centric image benchmark. Springer Nature Communities summary.
26. TU Delft thesis on diversity of skin tone and body type in 3D motion-capture models (ODAH pipeline).
27. AI mobile application for squat form versus physical therapist: randomized blinded trial. Sci Rep. 2021. doi:10.1038/s41598-021-97343-y.
28. Do digital interventions increase adherence to home exercise rehabilitation? A systematic review of randomised controlled trials. Arch Physiother. 2022. doi:10.1186/s40945-022-00148-z.
29. Jirasakulsuk N, Saengpromma P, Khruakhorn S, et al. Real-time telerehabilitation in older adults with musculoskeletal conditions: systematic review and meta-analysis. JMIR. PMC9478822.
30. Attendance, adherence and satisfaction with telerehabilitation (review of 18 randomised trials). Australian Physiotherapy Association summary.
31. Sword Health. At-home physiotherapy: does it work? (vendor material; internal data noted).
