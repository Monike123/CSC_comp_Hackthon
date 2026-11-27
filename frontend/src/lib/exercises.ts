export interface ExerciseConfig {
  id: string;
  name: string;
  tier: "core" | "beta";
  targetBodyPart: string;
  targetAngleName: string;
  targetRom: [number, number];
  kineticChain: "OKC" | "CKC";
  cardinalPlane: string;
  aaosNorm: string;
  precautions: string;
  instructions: string[];
  keyCues: string[];
}

export const EXERCISES: Record<string, ExerciseConfig> = {
  squat: {
    id: "squat",
    name: "Bodyweight Squat",
    tier: "core",
    targetBodyPart: "Quadriceps, Glutes, Hamstrings",
    targetAngleName: "Knee Flexion Angle",
    targetRom: [90, 100],
    kineticChain: "CKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Knee flexion 135° / Functional squat 90–100°",
    precautions: "Keep knees tracking over second toe; avoid dynamic knee valgus and excessive trunk lean.",
    instructions: [
      "Stand with feet shoulder-width apart, toes slightly outward at 10–15°.",
      "Hinge hips back and descend until thighs approach parallel (90° knee flexion).",
      "Keep sternum lifted and knees tracking cleanly over midfoot.",
      "Drive evenly through both heels back to upright standing.",
    ],
    keyCues: ["Knees aligned over toes", "Chest tall, neutral spine", "Controlled 90° depth"],
  },
  bicep_curl: {
    id: "bicep_curl",
    name: "Bicep Curl",
    tier: "core",
    targetBodyPart: "Biceps Brachii, Brachialis",
    targetAngleName: "Elbow Flexion Angle",
    targetRom: [40, 60],
    kineticChain: "OKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Elbow flexion 140–150° (internal included 40–60°)",
    precautions: "Pin upper arms to ribcage; avoid lumbar hyperextension or shoulder hiking.",
    instructions: [
      "Stand upright with elbows tucked softly at the sides of your torso.",
      "Flex both elbows smoothly toward shoulders without swinging hips.",
      "Lower under a 2–3 second eccentric count to full elbow extension.",
    ],
    keyCues: ["Pin elbows to ribs", "Smooth peak contraction", "Controlled eccentric lowering"],
  },
  shoulder_press: {
    id: "shoulder_press",
    name: "Overhead Shoulder Press",
    tier: "core",
    targetBodyPart: "Anterior & Lateral Deltoids, Triceps",
    targetAngleName: "Shoulder Elevation Angle",
    targetRom: [160, 180],
    kineticChain: "OKC",
    cardinalPlane: "Frontal/Scaption",
    aaosNorm: "Shoulder flexion/abduction 165–180°",
    precautions: "Maintain ribcage stacked over pelvis; stop immediately upon sharp subacromial impingement.",
    instructions: [
      "Begin with hands at ear height and forearms vertical.",
      "Press upward along the scapular plane until arms reach full comfortable elevation.",
      "Lower symmetrically back to shoulder level without arching your lower back.",
    ],
    keyCues: ["Press vertically in scaption", "Brace ribs over pelvis", "Symmetric descent"],
  },
  lateral_raise: {
    id: "lateral_raise",
    name: "Lateral Arm Raise",
    tier: "core",
    targetBodyPart: "Lateral Deltoid, Supraspinatus",
    targetAngleName: "Shoulder Abduction Angle",
    targetRom: [80, 95],
    kineticChain: "OKC",
    cardinalPlane: "Frontal",
    aaosNorm: "Pain-free arc 80–95° abduction",
    precautions: "Avoid upper trapezius shrug compensation (painful arc screen 60–120°).",
    instructions: [
      "Stand tall with arms at sides and slight 10° elbow softness.",
      "Abduct arms smoothly upward to shoulder height (80–95°).",
      "Lower slowly over 2 seconds without shrugging shoulders toward ears.",
    ],
    keyCues: ["Raise to shoulder plane", "Keep shoulders relaxed down", "Slow 2-second lowering"],
  },
  lunge: {
    id: "lunge",
    name: "Forward Lunge",
    tier: "core",
    targetBodyPart: "Quadriceps, Gluteus Maximus",
    targetAngleName: "Front Knee Angle",
    targetRom: [85, 95],
    kineticChain: "CKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Front knee 85–95° in split stance",
    precautions: "Maintain upright trunk and prevent front knee medial collapse.",
    instructions: [
      "Take a controlled forward stride keeping hips square.",
      "Lower hips until front thigh is parallel to ground (85–95°).",
      "Press firmly through the front heel to return to start.",
    ],
    keyCues: ["Front knee over ankle", "Torso stacked upright", "Drive through front heel"],
  },
  knee_extension: {
    id: "knee_extension",
    name: "Seated Knee Extension",
    tier: "beta",
    targetBodyPart: "Quadriceps / Post-Op ACL & TKA",
    targetAngleName: "Terminal Knee Angle",
    targetRom: [165, 180],
    kineticChain: "OKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Full extension 0° (175–180° included angle)",
    precautions: "Seated open-chain control; avoid jerky hyperextension or early post-op ACL overload (check protocol 90–40° zone).",
    instructions: [
      "Sit tall on a supportive chair with thighs resting flat on the seat.",
      "Extend your knee smoothly toward full straightness (165–180°), squeezing the quadriceps.",
      "Hold terminal extension briefly for 1–2 seconds, then lower slowly.",
    ],
    keyCues: ["Smooth terminal lockout", "No hip lifting off seat", "2-second controlled return"],
  },
  hip_abduction: {
    id: "hip_abduction",
    name: "Standing Hip Abduction",
    tier: "beta",
    targetBodyPart: "Gluteus Medius / Hip Stability",
    targetAngleName: "Hip Abduction Angle",
    targetRom: [30, 45],
    kineticChain: "OKC",
    cardinalPlane: "Frontal",
    aaosNorm: "Hip abduction 30–45°",
    precautions: "Monitor for Trendelenburg trunk lean away from the raised leg; adhere to post-op THA precautions.",
    instructions: [
      "Stand tall facing camera with light fingertip support on a chair if needed.",
      "Lift one straight leg laterally 30–45° without tilting your torso sideways.",
      "Return leg smoothly to midline keeping pelvis level.",
    ],
    keyCues: ["Keep pelvis completely level", "Lead with heel, toes forward", "Zero sideways trunk lean"],
  },
  calf_raise: {
    id: "calf_raise",
    name: "Standing Calf Raise",
    tier: "beta",
    targetBodyPart: "Gastrocnemius, Soleus, Achilles",
    targetAngleName: "Ankle-Knee Alignment",
    targetRom: [165, 180],
    kineticChain: "CKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Knee extended 170–180° with full plantarflexion",
    precautions: "Keep weight balanced across big-toe ball; avoid outward ankle rolling or knee buckling.",
    instructions: [
      "Stand tall with feet hip-width apart and light balance support nearby.",
      "Rise cleanly onto the balls of both feet while keeping knees straight (165–180°).",
      "Lower heels slowly over 3 seconds back to floor.",
    ],
    keyCues: ["Keep knees cleanly extended", "Press through great toe ball", "Slow 3-second heel lower"],
  },
  trunk_flexion: {
    id: "trunk_flexion",
    name: "Controlled Hip Hinge",
    tier: "beta",
    targetBodyPart: "Lumbar Stabilizers, Hamstrings, Glutes",
    targetAngleName: "Hip Hinge Angle",
    targetRom: [100, 130],
    kineticChain: "CKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Protected hip-dominant hinge 100–130°",
    precautions: "Maintain neutral spine; follow post-op lumbar BLT precautions (no twisting or excessive rounding).",
    instructions: [
      "Stand side-angled at 30–45° with feet hip-width and knees unlocked.",
      "Push hips backward to hinge torso forward cleanly to 100–130° hip angle.",
      "Drive hips forward to stand tall without rounding your lower back.",
    ],
    keyCues: ["Push hips straight back", "Keep spine neutral and long", "Stop if sciatica or sharp pain"],
  },
  sit_to_stand: {
    id: "sit_to_stand",
    name: "Sit-to-Stand Transfer",
    tier: "beta",
    targetBodyPart: "Functional Lower Body / Geriatric",
    targetAngleName: "Standing Knee Angle",
    targetRom: [165, 180],
    kineticChain: "CKC",
    cardinalPlane: "Sagittal",
    aaosNorm: "Full transfer extension 165–180° (5xSTS / TUG baseline)",
    precautions: "Keep both feet planted hip-width apart; avoid falling back into chair abruptly.",
    instructions: [
      "Sit near the front edge of a sturdy chair with feet slightly behind knees.",
      "Lean nose gently over toes and press evenly through both feet to stand fully upright.",
      "Sit back slowly with controlled hip descent until seated.",
    ],
    keyCues: ["Feet planted hip-width", "Stand fully upright each rep", "Controlled 2-second sit down"],
  },
};

export const EXERCISE_LIST: ExerciseConfig[] = Object.values(EXERCISES);

// 12 Standard COCO Skeleton Connections for Canvas Rendering
export const SKELETON_CONNECTIONS: Array<[number, number]> = [
  [5, 6],
  [5, 7],
  [7, 9],
  [6, 8],
  [8, 10],
  [5, 11],
  [6, 12],
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
];
