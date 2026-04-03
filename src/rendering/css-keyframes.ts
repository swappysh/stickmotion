import type { PoseKeyframe } from "../types/pose.js";
import type { AnimationInstance, AnimationDefinition } from "../types/animation.js";
import type { EasingFunction } from "../types/common.js";

/**
 * Generate CSS @keyframes block from animation pose keyframes
 * @param animName Animation name for the keyframes
 * @param keyframes Array of pose keyframes with times and joint angles
 * @param durationSeconds Total animation duration
 * @param easing Easing function name (linear, ease-in, ease-out, etc.)
 * @returns CSS @keyframes block string
 */
export function generateKeyframes(
  animName: string,
  keyframes: PoseKeyframe[],
  durationSeconds: number,
  easing: EasingFunction
): string {
  // Get all joints that appear in any keyframe
  const allJoints = new Set<string>();
  keyframes.forEach(kf => Object.keys(kf.angles).forEach(j => allJoints.add(j)));

  const blocks: string[] = [];

  for (const jointId of allJoints) {
    const sortedKfs = [...keyframes].sort((a, b) => a.time - b.time);
    const frameRules = sortedKfs
      .filter(kf => kf.angles[jointId as any] !== undefined)
      .map(kf => {
        const pct = (kf.time / durationSeconds * 100).toFixed(1);
        const angle = kf.angles[jointId as any]!;
        return `  ${pct}% { transform: rotate(${angle}deg); }`;
      })
      .join('\n');

    if (frameRules) {
      blocks.push(`@keyframes ${animName}_${jointId} {\n${frameRules}\n}`);
    }
  }

  return blocks.join('\n\n');
}

/**
 * Generate CSS animation property string for a character with animation instances
 * @param charId Character ID for targeting joint groups
 * @param instances Array of animation instances to apply
 * @param defs Array of animation definitions for reference
 * @returns CSS animation property string (or empty if no instances)
 */
export function generateAnimationRule(
  charId: string,
  instances: AnimationInstance[],
  defs: AnimationDefinition[]
): string {
  if (instances.length === 0) {
    return "";
  }

  // Build animation rules for each instance
  const animationRules = instances
    .map((instance) => {
      const def = defs.find((d) => d.name === instance.animationName);
      if (!def) {
        return "";
      }

      const duration = `${def.durationSeconds}s`;
      const delay = `${instance.delaySeconds}s`;
      const iterationCount = instance.iterationCount === "infinite" ? "infinite" : instance.iterationCount;
      const easing = def.easing || "linear";
      const direction = "normal";
      const fillMode = "forwards";

      return `${instance.animationName} ${duration} ${easing} ${delay} ${iterationCount} ${direction} ${fillMode}`;
    })
    .filter((rule) => rule.length > 0);

  return animationRules.join(", ");
}
