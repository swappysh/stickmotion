import type { Color, Direction, Point2D } from "./common.js";

export type JointId =
  | "head"
  | "neck"
  | "torso"
  | "hip"
  | "l_shoulder" | "l_elbow" | "l_wrist"
  | "r_shoulder" | "r_elbow" | "r_wrist"
  | "l_hip"     | "l_knee"  | "l_ankle"
  | "r_hip"     | "r_knee"  | "r_ankle";

export interface BoneLength {
  head: number;
  neck: number;
  torso: number;
  upperArm: number;
  forearm: number;
  hand: number;
  thigh: number;
  shin: number;
  foot: number;
}

export interface SkeletonConfig {
  boneLengths: BoneLength;
  headRadius: number;
  strokeWidth: number;
  strokeColor: Color;
}

export interface CharacterConfig {
  id: string;
  skeleton: Partial<SkeletonConfig>;
  facingDirection: Direction;
  position: Point2D;
  scale: number;
  fillColor: Color;
  strokeColor: Color;
}
