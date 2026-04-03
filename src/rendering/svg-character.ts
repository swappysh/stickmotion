import type { CharacterConfig, JointId } from "../types/character.js";
import type { ResolvedPose } from "../types/pose.js";
import type { AnimationInstance } from "../types/animation.js";
import type { SkeletonConfig } from "../types/character.js";
import { renderFace } from "./svg-face.js";

/**
 * Render a character as an SVG group with limbs, head, face, and joint group wrappers
 * @param config Character configuration
 * @param resolvedPose Resolved FK pose with joint positions
 * @param animationInstances Array of animation instances (for reference, not applied here)
 * @param skeletonConfig Skeleton configuration with bone lengths and styling
 * @returns SVG group string with character structure
 */
export function renderCharacter(
  config: CharacterConfig,
  resolvedPose: ResolvedPose,
  animationInstances: AnimationInstance[],
  skeletonConfig: SkeletonConfig
): string {
  const { id, position, scale, facingDirection } = config;
  const { joints } = resolvedPose;
  const { headRadius, strokeWidth, strokeColor } = skeletonConfig;

  // Build character group transform
  const scaleDir = facingDirection === "right" ? 1 : -1;
  const transform = `translate(${position.x}, ${position.y}) scale(${scale * scaleDir})`;

  // Define bones as pairs of joint IDs (parent -> child)
  const bones: Array<[JointId, JointId]> = [
    // Torso chain
    ["hip", "torso"],
    ["torso", "neck"],
    ["neck", "head"],
    // Left arm
    ["torso", "l_shoulder"],
    ["l_shoulder", "l_elbow"],
    ["l_elbow", "l_wrist"],
    // Right arm
    ["torso", "r_shoulder"],
    ["r_shoulder", "r_elbow"],
    ["r_elbow", "r_wrist"],
    // Left leg
    ["hip", "l_hip"],
    ["l_hip", "l_knee"],
    ["l_knee", "l_ankle"],
    // Right leg
    ["hip", "r_hip"],
    ["r_hip", "r_knee"],
    ["r_knee", "r_ankle"],
  ];

  // Build a map of parent joint to its bones (child bones that extend from this joint)
  const jointToBones: Record<string, Array<[JointId, JointId]>> = {};
  for (const [parentId, childId] of bones) {
    if (!jointToBones[parentId]) {
      jointToBones[parentId] = [];
    }
    jointToBones[parentId].push([parentId, childId]);
  }

  // Render joint groups with nested bones
  // Each joint <g> contains the bones that extend FROM that joint
  // Bones are drawn relative to the joint's origin (0,0)
  const jointGroups = Object.entries(joints)
    .map(([jointId, joint]) => {
      // Get bones that extend from this joint
      const bonesFromThis = jointToBones[jointId] || [];

      const boneElements = bonesFromThis
        .map(([parentId, childId]) => {
          const child = joints[childId];
          if (!child) {
            return "";
          }

          // Compute bone vector relative to parent joint (which is at origin within its <g>)
          const boneDx = child.x - joint.x;
          const boneDy = child.y - joint.y;

          return `<line x1="0" y1="0" x2="${boneDx}" y2="${boneDy}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" />`;
        })
        .filter((line) => line.length > 0)
        .join("\n      ");

      const boneContent = boneElements ? `\n      ${boneElements}\n    ` : "";

      return `<g id="${id}_${jointId}" style="transform-origin: 0px 0px;" transform="translate(${joint.x}, ${joint.y})">${boneContent}</g>`;
    })
    .join("\n    ");

  // Render head as circle (absolute position)
  const headJoint = joints.head;
  const headCircle = `<circle cx="${headJoint.x}" cy="${headJoint.y}" r="${headRadius}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;

  // Render face (emotion is neutral by default, can be overridden elsewhere)
  const faceElement = renderFace("neutral", headJoint.x, headJoint.y, headRadius);

  return `<g id="${id}" transform="${transform}">
    ${headCircle}
    ${faceElement}
    ${jointGroups}
  </g>`;
}
