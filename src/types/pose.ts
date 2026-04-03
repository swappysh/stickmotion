import type { JointId } from "./character.js";

/** Angles in degrees, relative to parent bone */
export type JointAngles = Partial<Record<JointId, number>>;

export interface PoseKeyframe {
  /** Time offset in seconds from animation start */
  time: number;
  angles: JointAngles;
}

export interface ResolvedPose {
  /** Absolute (x,y) position of each joint tip */
  joints: Record<JointId, { x: number; y: number; angle: number }>;
}
