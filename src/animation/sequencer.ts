import type { EmotionName } from "../types/emotion.js";
import type { AnimationDefinition, AnimationInstance, Timeline } from "../types/animation.js";
import { ANIMATION_PRESETS } from "./presets/index.js";
import { applyEmotionToAnimation } from "./emotion-modifiers.js";

/**
 * Builds a timeline from a sequence of animation names.
 * Looks up animations in presets, applies emotion if provided,
 * and creates sequential AnimationInstances with proper delays.
 */
export function buildTimeline(
  characterId: string,
  actions: string[],
  emotion: EmotionName | undefined,
  customAnimations?: AnimationDefinition[]
): { timeline: Timeline; resolvedAnimations: AnimationDefinition[] } {
  const resolvedAnimations: AnimationDefinition[] = [];
  const instances: AnimationInstance[] = [];
  let currentDelay = 0;

  for (const actionName of actions) {
    // Look up animation in custom animations first, then presets
    let animation: AnimationDefinition | undefined;

    if (customAnimations) {
      animation = customAnimations.find((a) => a.name === actionName);
    }

    if (!animation) {
      animation = ANIMATION_PRESETS[actionName];
    }

    if (!animation) {
      continue; // Skip unknown animations
    }

    // Apply emotion modifier if provided
    let finalAnimation = animation;
    if (emotion && emotion !== "neutral") {
      finalAnimation = applyEmotionToAnimation(animation, emotion);
    }

    // Add to resolved animations (deduplicate by name)
    if (!resolvedAnimations.find((a) => a.name === finalAnimation.name)) {
      resolvedAnimations.push(finalAnimation);
    }

    // Create animation instance
    const iterationCount = finalAnimation.loop ? "infinite" : 1;
    instances.push({
      animationName: finalAnimation.name,
      delaySeconds: currentDelay,
      iterationCount,
    });

    // Update delay for next animation (only if not looping)
    if (!finalAnimation.loop) {
      currentDelay += finalAnimation.durationSeconds;
    } else {
      // For looping animations, just play once in sequence
      currentDelay += finalAnimation.durationSeconds;
    }
  }

  const timeline: Timeline = {
    characterId,
    instances,
  };

  return { timeline, resolvedAnimations };
}

/**
 * Simple easing function name to CSS easing string converter.
 */
export function easing(name: string): string {
  const easingMap: Record<string, string> = {
    linear: "linear",
    ease: "ease",
    bounce: "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
    smooth: "cubic-bezier(0.4, 0, 0.2, 1)",
  };

  return easingMap[name] ?? name;
}
