import type { JointAngles } from "./pose.js";

export type EmotionName = "happy" | "sad" | "angry" | "surprised" | "neutral";

export interface FaceExpression {
  emotion: EmotionName;
  /** SVG path data for eyes/mouth drawn relative to head centre */
  svgPaths: string[];
}

export interface EmotionModifier {
  emotion: EmotionName;
  /** Added to every keyframe's joint angles */
  poseOffset: JointAngles;
  /** Multiplier on animation speed (1 = no change) */
  speedMultiplier: number;
  /** Multiplier on rotation amplitudes (1 = no change) */
  amplitudeMultiplier: number;
}
