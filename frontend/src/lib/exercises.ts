export interface ExerciseConfig {
  id: string;
  name: string;
  targetBodyPart: string;
  targetAngleName: string;
  targetRom: [number, number];
  instructions: string[];
  keyCues: string[];
}

export const EXERCISES: Record<string, ExerciseConfig> = {
  squat: {
    id: "squat",
    name: "Bodyweight Squat",
    targetBodyPart: "Quadriceps, Glutes, Hamstrings",
    targetAngleName: "Knee Angle",
    targetRom: [90, 100],
    instructions: [
      "Stand with feet shoulder-width apart, toes slightly outward.",
      "Hinge hips back and descend until thighs are parallel with the floor.",
      "Keep chest upright and knees tracking directly over toes.",
      "Drive through heels back to upright standing position.",
    ],
    keyCues: ["Keep knees aligned over midfoot", "Chest tall & neutral spine", "Reach 90° depth"],
  },
  bicep_curl: {
    id: "bicep_curl",
    name: "Bicep Curl",
    targetBodyPart: "Biceps Brachii",
    targetAngleName: "Elbow Angle",
    targetRom: [40, 60],
    instructions: [
      "Stand tall with upper arms pinned securely against ribcage.",
      "Curl weights upward by bending elbows, squeezing biceps at top.",
      "Control the descent slowly to full extension before next repetition.",
    ],
    keyCues: ["Pin elbows to ribs", "Squeeze at peak contraction", "Full controlled stretch at bottom"],
  },
  shoulder_press: {
    id: "shoulder_press",
    name: "Overhead Shoulder Press",
    targetBodyPart: "Anterior & Lateral Deltoids",
    targetAngleName: "Shoulder Elevation",
    targetRom: [160, 180],
    instructions: [
      "Start with weights at shoulder level, elbows bent at 90°.",
      "Press vertically until arms are fully overhead.",
      "Lower smoothly back to ear level under strict control.",
    ],
    keyCues: ["Press overhead in vertical line", "Avoid arching lower back", "Smooth symmetric descent"],
  },
  lateral_raise: {
    id: "lateral_raise",
    name: "Lateral Arm Raise",
    targetBodyPart: "Lateral Deltoids",
    targetAngleName: "Abduction Angle",
    targetRom: [80, 95],
    instructions: [
      "Hold dumbbells at sides with slight elbow bend.",
      "Raise arms out to sides until parallel to the floor.",
      "Lower under control without swinging hips or shoulders.",
    ],
    keyCues: ["Raise to shoulder plane", "No hip momentum", "Control 2-second eccentric lowering"],
  },
  lunge: {
    id: "lunge",
    name: "Forward Lunge",
    targetBodyPart: "Quadriceps, Gluteus Maximus",
    targetAngleName: "Front Knee Angle",
    targetRom: [85, 95],
    instructions: [
      "Take a controlled step forward, keeping torso erect.",
      "Lower hips until front thigh is parallel to ground and back knee hovers.",
      "Push forcefully off front foot to return to starting position.",
    ],
    keyCues: ["Stack front knee over ankle", "Keep torso completely vertical", "Drive through front heel"],
  },
};

// 12 Standard COCO Skeleton Connections for Canvas Rendering
export const SKELETON_CONNECTIONS: Array<[number, number]> = [
  [5, 6],   // Left shoulder - Right shoulder
  [5, 7],   // Left shoulder - Left elbow
  [7, 9],   // Left elbow - Left wrist
  [6, 8],   // Right shoulder - Right elbow
  [8, 10],  // Right elbow - Right wrist
  [5, 11],  // Left shoulder - Left hip
  [6, 12],  // Right shoulder - Right hip
  [11, 12], // Left hip - Right hip
  [11, 13], // Left hip - Left knee
  [13, 15], // Left knee - Left ankle
  [12, 14], // Right hip - Right knee
  [14, 16], // Right knee - Right ankle
];
