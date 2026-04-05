import type { EmotionName, EmotionModifier } from "../types/emotion.js";
import type { AnimationDefinition } from "../types/animation.js";
import type { JointAngles } from "../types/pose.js";

export const EMOTION_MODIFIERS: Record<EmotionName, EmotionModifier> = {
  happy: {
    emotion: "happy",
    poseOffset: {
      l_shoulder: -5,
      r_shoulder: -5,
      torso: 5,
    },
    speedMultiplier: 1.2,
    amplitudeMultiplier: 1.1,
  },
  sad: {
    emotion: "sad",
    poseOffset: {
      torso: -80,
      l_shoulder: 15,
      r_shoulder: 15,
      neck: 10,
    },
    speedMultiplier: 0.7,
    amplitudeMultiplier: 0.9,
  },
  angry: {
    emotion: "angry",
    poseOffset: {
      torso: -35,
      l_shoulder: -10,
      r_shoulder: 10,
    },
    speedMultiplier: 1.3,
    amplitudeMultiplier: 1.1,
  },
  surprised: {
    emotion: "surprised",
    poseOffset: {
      torso: -90,
      l_shoulder: -20,
      r_shoulder: -20,
      l_elbow: -45,
      r_elbow: -45,
    },
    speedMultiplier: 0.9,
    amplitudeMultiplier: 1.0,
  },
  neutral: {
    emotion: "neutral",
    poseOffset: {},
    speedMultiplier: 1.0,
    amplitudeMultiplier: 1.0,
  },
};

/**
 * Applies emotion modifier to an animation definition.
 * Merges poseOffset into every keyframe's angles (additive),
 * applies speedMultiplier to durationSeconds,
 * and amplitudeMultiplier by scaling each joint angle value relative to neutral pose.
 */
export function applyEmotionToAnimation(
  anim: AnimationDefinition,
  emotion: EmotionName
): AnimationDefinition {
  const modifier = EMOTION_MODIFIERS[emotion];
  if (!modifier) {
    return anim;
  }

  // Apply speed multiplier to duration
  const newDuration = anim.durationSeconds * modifier.speedMultiplier;

  // Apply emotion to each keyframe
  const newKeyframes = anim.keyframes.map((kf) => {
    const newAngles: JointAngles = {};

    // First, apply amplitude multiplier to existing angles (relative to 0°)
    for (const [joint, angle] of Object.entries(kf.angles)) {
      if (angle !== undefined) {
        newAngles[joint as keyof JointAngles] = angle * modifier.amplitudeMultiplier;
      }
    }

    // Then, add emotion pose offset (additive)
    for (const [joint, offset] of Object.entries(modifier.poseOffset)) {
      if (offset !== undefined) {
        const existing = newAngles[joint as keyof JointAngles] ?? 0;
        newAngles[joint as keyof JointAngles] = existing + offset;
      }
    }

    return {
      ...kf,
      angles: newAngles,
    };
  });

  return {
    ...anim,
    durationSeconds: newDuration,
    keyframes: newKeyframes,
  };
}
