import type { AnimationDefinition } from "../../types/animation.js";

/**
 * Walk animation - smooth walking cycle with opposite arm/leg swing
 * 0.8s loop with natural gait
 */
const walk: AnimationDefinition = {
  name: "walk",
  durationSeconds: 0.8,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_hip: 15,
        r_hip: -15,
        l_knee: 8,
        r_knee: 0,
        l_shoulder: -12,
        r_shoulder: 12,
        torso: -92,
      },
    },
    {
      time: 0.4,
      angles: {
        l_hip: -15,
        r_hip: 15,
        l_knee: 0,
        r_knee: 8,
        l_shoulder: 12,
        r_shoulder: -12,
        torso: -92,
      },
    },
    {
      time: 0.8,
      angles: {
        l_hip: 15,
        r_hip: -15,
        l_knee: 8,
        r_knee: 0,
        l_shoulder: -12,
        r_shoulder: 12,
        torso: -92,
      },
    },
  ],
};

/**
 * Run animation - fast exaggerated running motion
 * 0.5s loop with high energy movement
 */
const run: AnimationDefinition = {
  name: "run",
  durationSeconds: 0.5,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_hip: 25,
        r_hip: -25,
        l_knee: 15,
        r_knee: -5,
        l_shoulder: -25,
        r_shoulder: 25,
        torso: -85,
      },
    },
    {
      time: 0.25,
      angles: {
        l_hip: -25,
        r_hip: 25,
        l_knee: -5,
        r_knee: 15,
        l_shoulder: 25,
        r_shoulder: -25,
        torso: -85,
      },
    },
    {
      time: 0.5,
      angles: {
        l_hip: 25,
        r_hip: -25,
        l_knee: 15,
        r_knee: -5,
        l_shoulder: -25,
        r_shoulder: 25,
        torso: -85,
      },
    },
  ],
};

/**
 * Wave animation - friendly waving motion with right arm
 * 1.2s non-looping wave cycle with natural raised-arm angles
 */
const wave: AnimationDefinition = {
  name: "wave",
  durationSeconds: 1.2,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0.0,
      angles: {
        r_shoulder: 0,
        r_elbow: 0,
      },
    },
    {
      time: 0.3,
      angles: {
        r_shoulder: -40,
        r_elbow: 0,
      },
    },
    {
      time: 0.6,
      angles: {
        r_shoulder: -40,
        r_elbow: 30,
      },
    },
    {
      time: 0.9,
      angles: {
        r_shoulder: -40,
        r_elbow: 0,
      },
    },
    {
      time: 1.2,
      angles: {
        r_shoulder: 0,
        r_elbow: 0,
      },
    },
  ],
};

/**
 * Jump animation - squat, launch, and landing motion
 * 0.8s non-looping jump cycle
 */
const jump: AnimationDefinition = {
  name: "jump",
  durationSeconds: 0.8,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_hip: 0,
        r_hip: 0,
        l_knee: 0,
        r_knee: 0,
        torso: -90,
      },
    },
    {
      time: 0.2,
      angles: {
        l_hip: 20,
        r_hip: 20,
        l_knee: 35,
        r_knee: 35,
        torso: -85,
      },
    },
    {
      time: 0.4,
      angles: {
        l_hip: -10,
        r_hip: -10,
        l_knee: -20,
        r_knee: -20,
        torso: -90,
      },
    },
    {
      time: 0.8,
      angles: {
        l_hip: 15,
        r_hip: 15,
        l_knee: 25,
        r_knee: 25,
        torso: -88,
      },
    },
  ],
};

/**
 * Sit animation - transition to sitting position
 * 0.6s non-looping pose transition
 */
const sit: AnimationDefinition = {
  name: "sit",
  durationSeconds: 0.6,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_hip: 0,
        r_hip: 0,
        l_knee: 0,
        r_knee: 0,
        torso: -90,
      },
    },
    {
      time: 0.6,
      angles: {
        l_hip: 0,
        r_hip: 0,
        l_knee: 90,
        r_knee: 90,
        torso: -90,
      },
    },
  ],
};

/**
 * Turn animation - body rotation via asymmetric joint positioning
 * 0.5s non-looping turn cycle
 */
const turn: AnimationDefinition = {
  name: "turn",
  durationSeconds: 0.5,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_shoulder: 0,
        r_shoulder: 0,
        l_hip: 0,
        r_hip: 0,
        torso: -90,
      },
    },
    {
      time: 0.25,
      angles: {
        l_shoulder: 15,
        r_shoulder: -15,
        l_hip: 10,
        r_hip: -10,
        torso: -75,
      },
    },
    {
      time: 0.5,
      angles: {
        l_shoulder: 0,
        r_shoulder: 0,
        l_hip: 0,
        r_hip: 0,
        torso: -90,
      },
    },
  ],
};

/**
 * Nod animation - gentle head bobbing motion
 * 0.6s loop with subtle neck flexion
 */
const nod: AnimationDefinition = {
  name: "nod",
  durationSeconds: 0.6,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        neck: 0,
      },
    },
    {
      time: 0.15,
      angles: {
        neck: 15,
      },
    },
    {
      time: 0.3,
      angles: {
        neck: 0,
      },
    },
    {
      time: 0.45,
      angles: {
        neck: -5,
      },
    },
    {
      time: 0.6,
      angles: {
        neck: 0,
      },
    },
  ],
};

/**
 * Shrug animation - shoulder raise and lower
 * 0.8s non-looping shoulder shrug
 */
const shrug: AnimationDefinition = {
  name: "shrug",
  durationSeconds: 0.8,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        l_shoulder: 0,
        r_shoulder: 0,
        l_elbow: 0,
        r_elbow: 0,
      },
    },
    {
      time: 0.4,
      angles: {
        l_shoulder: -20,
        r_shoulder: -20,
        l_elbow: 15,
        r_elbow: 15,
      },
    },
    {
      time: 0.8,
      angles: {
        l_shoulder: 0,
        r_shoulder: 0,
        l_elbow: 0,
        r_elbow: 0,
      },
    },
  ],
};

/**
 * Idle animation - subtle breathing motion with gentle oscillation
 * 2.0s loop with minimal, natural movement
 */
const idle: AnimationDefinition = {
  name: "idle",
  durationSeconds: 2.0,
  loop: true,
  easing: "ease-in-out",
  keyframes: [
    {
      time: 0,
      angles: {
        neck: 0,
        l_shoulder: 0,
        r_shoulder: 0,
      },
    },
    {
      time: 0.5,
      angles: {
        neck: 3,
        l_shoulder: 2,
        r_shoulder: 2,
      },
    },
    {
      time: 1.0,
      angles: {
        neck: 0,
        l_shoulder: 0,
        r_shoulder: 0,
      },
    },
    {
      time: 1.5,
      angles: {
        neck: -3,
        l_shoulder: -2,
        r_shoulder: -2,
      },
    },
    {
      time: 2.0,
      angles: {
        neck: 0,
        l_shoulder: 0,
        r_shoulder: 0,
      },
    },
  ],
};

/**
 * Registry of all animation presets
 * Export as a map for easy lookup by name
 */
export const ANIMATION_PRESETS: Record<string, AnimationDefinition> = {
  walk,
  run,
  wave,
  jump,
  sit,
  turn,
  nod,
  shrug,
  idle,
};
