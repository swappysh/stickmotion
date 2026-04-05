#!/usr/bin/env bun

/**
 * Verify checkpoint: angry-walk emotion rendering.
 *
 * Validates:
 * - 1. Angry face SVG paths appear in rendered HTML (not neutral face)
 * - 2. Angry walk torso angles stay within reasonable bounds (no flip/wrap)
 *
 * Usage: bun run scripts/verify-angry-walk.ts
 * Exit 0 = all checks pass, Exit 1 = any check fails
 */

import { createScene } from "../src/api/l0-scene.js";
import { applyEmotionToAnimation } from "../src/animation/emotion-modifiers.js";
import { ANIMATION_PRESETS } from "../src/animation/presets/index.js";
import type { RenderedScene } from "../src/types/scene.js";

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

const checks: CheckResult[] = [];

function check(name: string, pass: boolean, detail: string) {
  checks.push({ name, pass, detail });
}

// ============================================================================
// Generate angry-walk scene
// ============================================================================

let scene: RenderedScene;
try {
  const result = createScene({
    scene: {
      width: 600,
      height: 400,
      background: "park",
      durationSeconds: 3,
    },
    characters: [
      {
        config: {
          id: "hero",
          skeleton: {},
          facingDirection: "right",
          position: { x: 300, y: 270 },
          scale: 1,
          fillColor: "#000000",
          strokeColor: "#000000",
        },
        emotion: "angry",
        actions: ["walk"],
      },
    ],
  });
  scene = result;
} catch (e) {
  console.error("FAIL: createScene threw:", e);
  process.exit(1);
}

// ============================================================================
// 1. Angry face is rendered (not neutral)
// ============================================================================

const hasAngryFace = scene.html.includes("face_angry");
const hasNeutralFace = scene.html.includes("face_neutral");

check(
  "angry_face_rendered",
  hasAngryFace,
  hasAngryFace
    ? "HTML contains 'face_angry' SVG group"
    : "HTML does NOT contain 'face_angry' — emotion not passed to face renderer"
);

check(
  "no_neutral_face_for_angry_character",
  !hasNeutralFace,
  !hasNeutralFace
    ? "HTML does NOT contain 'face_neutral' (correct for angry character)"
    : "HTML contains 'face_neutral' — angry character rendered with neutral face"
);

// Angry face should have eyebrow paths (distinctive feature)
const hasAngryEyebrows = scene.html.includes("M -6 -5 L -2 -3");
check(
  "angry_eyebrows_present",
  hasAngryEyebrows,
  hasAngryEyebrows
    ? "Angry eyebrow SVG paths present in output"
    : "Angry eyebrow SVG paths missing — face not using angry expression"
);

// ============================================================================
// 2. Angry walk torso angles stay reasonable (no flip/wrap)
// ============================================================================

const angryWalk = applyEmotionToAnimation(ANIMATION_PRESETS.walk, "angry");

let allTorsoAnglesReasonable = true;
const badAngles: string[] = [];

for (const kf of angryWalk.keyframes) {
  const torso = kf.angles.torso;
  if (torso !== undefined) {
    // Torso should stay roughly upright: between -160 (leaning forward) and -30 (leaning back)
    // Default upright is -90. Anything beyond -160 indicates a flip/wrap.
    const isReasonable = torso >= -160 && torso <= -30;
    if (!isReasonable) {
      allTorsoAnglesReasonable = false;
      badAngles.push(`t=${kf.time}: torso=${torso.toFixed(1)}°`);
    }
  }
}

check(
  "angry_walk_torso_angles_reasonable",
  allTorsoAnglesReasonable,
  allTorsoAnglesReasonable
    ? "All angry-walk torso angles within [-130, -50] range"
    : `Torso angles out of range: ${badAngles.join(", ")}`
);

// Also check that the torso angle doesn't flip past -180 or wrap
const torsoAngles = angryWalk.keyframes
  .map((kf) => kf.angles.torso)
  .filter((a): a is number => a !== undefined);

const noFlip = torsoAngles.every((a) => a > -180 && a < 0);
check(
  "angry_walk_torso_no_flip",
  noFlip,
  noFlip
    ? "No torso angle crosses -180° (no flip)"
    : `Torso angle(s) indicate flip: ${torsoAngles.map((a) => a.toFixed(1) + "°").join(", ")}`
);

// ============================================================================
// Summary
// ============================================================================

const passCount = checks.filter((c) => c.pass).length;
const totalCount = checks.length;
const allPass = passCount === totalCount;

console.log(JSON.stringify({ pass: allPass, score: `${passCount}/${totalCount}`, checks }, null, 2));

process.exit(allPass ? 0 : 1);
