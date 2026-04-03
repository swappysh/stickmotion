import type {
  JointId,
  BoneLength,
  SkeletonConfig,
} from "../types/index.js";
import type { JointAngles, ResolvedPose } from "../types/index.js";
import type { Point2D } from "../types/index.js";

// Default bone proportions (in px, assuming ~200px tall figure)
export const DEFAULT_BONE_LENGTHS: BoneLength = {
  head: 25,
  neck: 28,
  torso: 80,
  upperArm: 35,
  forearm: 30,
  hand: 15,
  thigh: 60,
  shin: 50,
  foot: 20,
};

export const DEFAULT_SKELETON_CONFIG: SkeletonConfig = {
  boneLengths: DEFAULT_BONE_LENGTHS,
  headRadius: 12.5,
  strokeWidth: 2,
  strokeColor: "#000000",
};

// Joint hierarchy: maps each joint to its parent joint (or null for root)
export const JOINT_PARENT: Record<JointId, JointId | null> = {
  hip: null, // root
  torso: "hip",
  neck: "torso",
  head: "neck",
  l_shoulder: "torso",
  l_elbow: "l_shoulder",
  l_wrist: "l_elbow",
  r_shoulder: "torso",
  r_elbow: "r_shoulder",
  r_wrist: "r_elbow",
  l_hip: "hip",
  l_knee: "l_hip",
  l_ankle: "l_knee",
  r_hip: "hip",
  r_knee: "r_hip",
  r_ankle: "r_knee",
};

// Map from joint to the bone length used to reach that joint from its parent
const JOINT_TO_BONE_LENGTH: Record<JointId, keyof BoneLength> = {
  head: "head",
  neck: "neck",
  torso: "torso",
  hip: "torso", // dummy, hip is root
  l_shoulder: "torso", // dummy for attachment, not a bone length
  l_elbow: "upperArm",
  l_wrist: "forearm",
  r_shoulder: "torso", // dummy for attachment, not a bone length
  r_elbow: "upperArm",
  r_wrist: "forearm",
  l_hip: "torso", // dummy for attachment, not a bone length
  l_knee: "thigh",
  l_ankle: "shin",
  r_hip: "torso", // dummy for attachment, not a bone length
  r_knee: "thigh",
  r_ankle: "shin",
};

// Default angles in degrees (neutral T-pose-ish standing)
const DEFAULT_ANGLES: JointAngles = {
  torso: -90, // pointing up
  neck: 0, // continue up
  head: 0,
  l_shoulder: 270, // arm left (absolute angle 180°)
  r_shoulder: 90, // arm right (absolute angle 0°)
  l_elbow: 0,
  r_elbow: 0,
  l_hip: 90, // leg down
  r_hip: 90,
  l_knee: 0,
  r_knee: 0,
  l_wrist: 0,
  r_wrist: 0,
  l_ankle: 0,
  r_ankle: 0,
};

/**
 * Forward kinematics: given a root position, joint angles, and skeleton config,
 * compute absolute (x, y, angle) for every joint.
 *
 * Root is "hip" at the given position.
 * Angle accumulates from parent to child.
 *
 * For each joint:
 * 1. Start from parent's tip position
 * 2. Add parent's accumulated absolute angle + this joint's local angle offset
 * 3. Extend by this bone's length in that direction
 *
 * Head is a circle (no extension needed, just positioned at neck tip).
 */
export function resolveFK(
  rootPosition: Point2D,
  angles: JointAngles,
  config: SkeletonConfig
): ResolvedPose {
  const joints: Record<JointId, { x: number; y: number; angle: number }> = {} as Record<
    JointId,
    { x: number; y: number; angle: number }
  >;

  // Merge provided angles with defaults
  const mergedAngles = { ...DEFAULT_ANGLES, ...angles };

  // Initialize hip (root) at the given position
  const hipAngle = mergedAngles.hip ?? 0;
  joints.hip = {
    x: rootPosition.x,
    y: rootPosition.y,
    angle: hipAngle,
  };

  // Process all joints in a depth-first manner by building them from parent to child
  const processJoint = (jointId: JointId) => {
    const parentId = JOINT_PARENT[jointId];

    if (!parentId) {
      // Only hip is root, already processed
      return;
    }

    // Ensure parent is processed first
    if (!joints[parentId]) {
      processJoint(parentId);
    }

    const parent = joints[parentId];
    const localAngle = mergedAngles[jointId] ?? DEFAULT_ANGLES[jointId] ?? 0;
    const absoluteAngle = parent.angle + localAngle;

    // Special handling for head: positioned beyond neck tip
    if (jointId === "head") {
      // Head extends from neck by its radius (treating radius as extension)
      const headRadius = config.headRadius;
      joints.head = {
        x: parent.x + Math.cos((absoluteAngle * Math.PI) / 180) * headRadius,
        y: parent.y + Math.sin((absoluteAngle * Math.PI) / 180) * headRadius,
        angle: absoluteAngle,
      };
      return;
    }

    // For shoulders and hips: they attach to torso but need special positioning
    const boneLengthKey = JOINT_TO_BONE_LENGTH[jointId];
    let boneLength = config.boneLengths[boneLengthKey] ?? 0;

    // Special case: shoulders attach to the sides of torso top
    if (jointId === "l_shoulder") {
      // Attach to left side of torso (assuming torso extends upward from hip)
      const torsoAngle = parent.angle; // parent is torso
      const perpendicularAngle = torsoAngle + 90;
      const offsetDist = config.boneLengths.torso * 0.35; // larger offset to the side
      joints.l_shoulder = {
        x: parent.x + Math.cos((perpendicularAngle * Math.PI) / 180) * offsetDist,
        y: parent.y + Math.sin((perpendicularAngle * Math.PI) / 180) * offsetDist,
        angle: absoluteAngle,
      };
      return;
    }

    if (jointId === "r_shoulder") {
      // Attach to right side of torso
      const torsoAngle = parent.angle; // parent is torso
      const perpendicularAngle = torsoAngle - 90;
      const offsetDist = config.boneLengths.torso * 0.35;
      joints.r_shoulder = {
        x: parent.x + Math.cos((perpendicularAngle * Math.PI) / 180) * offsetDist,
        y: parent.y + Math.sin((perpendicularAngle * Math.PI) / 180) * offsetDist,
        angle: absoluteAngle,
      };
      return;
    }

    if (jointId === "l_hip" || jointId === "r_hip") {
      // Hips attach to the sides of hip joint
      const hipWidth = config.boneLengths.torso * 0.25; // larger lateral separation
      const xOffset = jointId === "l_hip" ? -hipWidth : hipWidth;
      joints[jointId] = {
        x: parent.x + xOffset,
        y: parent.y,
        angle: absoluteAngle,
      };
      return;
    }

    // Standard bone extension: from parent tip in direction of accumulated angle
    joints[jointId] = {
      x: parent.x + Math.cos((absoluteAngle * Math.PI) / 180) * boneLength,
      y: parent.y + Math.sin((absoluteAngle * Math.PI) / 180) * boneLength,
      angle: absoluteAngle,
    };
  };

  // Process all joints
  const allJoints: JointId[] = [
    "torso",
    "neck",
    "head",
    "l_shoulder",
    "l_elbow",
    "l_wrist",
    "r_shoulder",
    "r_elbow",
    "r_wrist",
    "l_hip",
    "l_knee",
    "l_ankle",
    "r_hip",
    "r_knee",
    "r_ankle",
  ];

  for (const jointId of allJoints) {
    processJoint(jointId);
  }

  return { joints };
}
