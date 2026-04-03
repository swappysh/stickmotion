import type { CharacterConfig, JointId } from "../types/character.js";
import type { ResolvedPose } from "../types/pose.js";
import type { AnimationInstance } from "../types/animation.js";
import type { SkeletonConfig } from "../types/character.js";
import { renderFace } from "./svg-face.js";
import { JOINT_PARENT } from "../core/skeleton.js";

/**
 * Render a character as an SVG group with nested recursive joint groups for proper FK.
 * Each joint is positioned relative to its parent (local coordinates),
 * so CSS transforms on any joint rotate its entire subtree correctly.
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
  animationInstances: AnimationInstance[],
  skeletonConfig: SkeletonConfig
): string {
  const { id, position, scale, facingDirection } = config;
  const { joints } = resolvedPose;
  const { headRadius, strokeWidth, strokeColor } = skeletonConfig;

  // Build character group transform
  const scaleDir = facingDirection === "right" ? 1 : -1;
  const transform = `translate(${position.x}, ${position.y}) scale(${scale * scaleDir})`;

  // Joints that use lateral offsets — don't draw a visible bone from parent to these
  const SKIP_BONE_DRAW = new Set<JointId>(["l_hip", "r_hip", "l_shoulder", "r_shoulder"]);

  // Build parent→children map from JOINT_PARENT (invert the hierarchy)
  const children = new Map<JointId, JointId[]>();
  for (const [jointId, parentId] of Object.entries(JOINT_PARENT)) {
    if (parentId) {
      if (!children.has(parentId as JointId)) {
        children.set(parentId as JointId, []);
      }
      children.get(parentId as JointId)!.push(jointId as JointId);
    }
  }

  /**
   * Recursively render a joint and its subtree.
   * Each joint is positioned at LOCAL coordinates relative to its parent.
   * The bone line from this joint goes to the next child's local position.
   */
  function renderJoint(
    jointId: JointId,
    parentX: number,
    parentY: number
  ): string {
    const joint = joints[jointId];
    const localX = joint.x - parentX;
    const localY = joint.y - parentY;

    const childJointIds = children.get(jointId) ?? [];

    // Draw lines from this joint to each child (except skipped ones)
    const boneLines = childJointIds
      .filter((childId) => !SKIP_BONE_DRAW.has(childId))
      .map((childId) => {
        const child = joints[childId];
        const dx = child.x - joint.x;
        const dy = child.y - joint.y;
        return `<line x1="0" y1="0" x2="${dx}" y2="${dy}" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round" />`;
      });

    // Recursively render all children
    const childGroups = childJointIds.map((childId) =>
      renderJoint(childId, joint.x, joint.y)
    );

    // Special handling for head: add circle and face inside the head group
    let headContent = "";
    if (jointId === "head") {
      const headCircle = `<circle cx="0" cy="0" r="${headRadius}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" />`;
      const faceElement = renderFace("neutral", 0, 0, headRadius);
      headContent = `\n      ${headCircle}\n      ${faceElement}`;
    }

    // Combine bone lines, head content, and child groups
    const inner = [...boneLines, ...childGroups].join("\n      ");
    const innerContent = inner || headContent ? `\n      ${inner}${headContent}\n    ` : "";

    return `<g id="${id}_${jointId}" style="transform-origin: 0px 0px;" transform="translate(${localX}, ${localY})">${innerContent}</g>`;
  }

  // Start rendering from the root joint (hip) at absolute position (0,0)
  // since resolveFK is called with root at {x:0, y:0}
  const hipJoint = joints.hip;
  const rootJointSvg = renderJoint("hip", 0, 0);

  return `<g id="${id}" transform="${transform}">
    ${rootJointSvg}
  </g>`;
}
