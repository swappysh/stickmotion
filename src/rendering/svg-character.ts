import type { CharacterConfig, JointId } from "../types/character.js";
import type { ResolvedPose } from "../types/pose.js";
import type { AnimationInstance } from "../types/animation.js";
import type { SkeletonConfig } from "../types/character.js";
import { renderFace } from "./svg-face.js";
import { mirrorPoseX } from "../core/skeleton.js";

export interface BoneSpec { id: string; parent: JointId; child: JointId }
export const BONE_SPECS: BoneSpec[] = [
  { id: "b_spine", parent: "hip", child: "torso" },
  { id: "b_neck", parent: "torso", child: "neck" },
  { id: "b_l_collar", parent: "torso", child: "l_shoulder" },
  { id: "b_r_collar", parent: "torso", child: "r_shoulder" },
  { id: "b_l_uarm", parent: "l_shoulder", child: "l_elbow" },
  { id: "b_l_farm", parent: "l_elbow", child: "l_wrist" },
  { id: "b_r_uarm", parent: "r_shoulder", child: "r_elbow" },
  { id: "b_r_farm", parent: "r_elbow", child: "r_wrist" },
  { id: "b_l_thigh", parent: "l_hip", child: "l_knee" },
  { id: "b_l_shin", parent: "l_knee", child: "l_ankle" },
  { id: "b_r_thigh", parent: "r_hip", child: "r_knee" },
  { id: "b_r_shin", parent: "r_knee", child: "r_ankle" },
];

/**
 * Render a character as a flat SVG group using FK-resolved joint positions.
 * Bones are emitted as direct <line> children with stable IDs so runtime
 * animation can update coordinates without relying on nested transforms.
 *
 * @param config Character configuration
 * @param resolvedPose Resolved FK pose with joint positions
 * @param animationInstances Array of animation instances (for reference, not applied here)
 * @param skeletonConfig Skeleton configuration with bone lengths and styling
 * @returns SVG group string with character structure
 */
export function renderCharacter(
  config: CharacterConfig,
  resolvedPose: ResolvedPose,
  _animationInstances: AnimationInstance[],
  skeletonConfig: SkeletonConfig,
  emotion?: string
): string {
  const { id, position, scale, facingDirection } = config;
  const { headRadius, strokeWidth, strokeColor } = skeletonConfig;

  const pose = facingDirection === "left" ? mirrorPoseX(resolvedPose) : resolvedPose;
  const { joints } = pose;

  const transform = `translate(${position.x}, ${position.y}) scale(${scale})`;

  const boneLines = BONE_SPECS.map(({ id: boneId, parent, child }) => {
    const parentJoint = joints[parent];
    const childJoint = joints[child];

    if (!parentJoint || !childJoint) {
      throw new Error(`Missing joint data for bone '${boneId}' on character '${id}'`);
    }

    return `<line id="${id}_${boneId}" x1="${parentJoint.x}" y1="${parentJoint.y}" x2="${childJoint.x}" y2="${childJoint.y}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" />`;
  }).join("\n    ");

  const head = joints.head;
  const headCircle = `<circle id="${id}_head" cx="${head.x}" cy="${head.y}" r="${headRadius}" fill="white" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
  const faceEmotion = (emotion as any) || "neutral";
  const faceElement = renderFace(faceEmotion, head.x, head.y, headRadius).replace(
    `id="face_${faceEmotion}"`,
    `id="${id}_face_${faceEmotion}"`
  );

  return `<g id="${id}" transform="${transform}">
    ${boneLines}
    ${headCircle}
    ${faceElement}
  </g>`;
}
