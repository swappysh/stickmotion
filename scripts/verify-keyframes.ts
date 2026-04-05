/**
 * verify-keyframes.ts
 * Automated verifier for animation precompute checkpoint.
 *
 * Validates:
 * - normalizeAngle preserves authored angles modulo 360
 * - All stored angles are in [-180, 180]
 * - lerpAngleDeg edge cases (endpoints, shortest-path, boundary crossing)
 * - Easing function endpoints f(0)=0 and f(1)=1
 * - FK regression on precomputed keyframes via resolveFK
 *
 * Usage: bun run scripts/verify-keyframes.ts
 * Exit 0 = all checks pass, Exit 1 = any check fails
 */

import {
  normalizeAngle,
  lerpAngleDeg,
  EASING_FUNCTIONS,
  precomputeAnimation,
} from "../src/rendering/js-animation.js";
import { resolveFK, DEFAULT_SKELETON_CONFIG } from "../src/core/skeleton.js";
import { ANIMATION_PRESETS } from "../src/animation/presets/index.js";
import type { JointId } from "../src/types/character.js";

interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

const checks: Check[] = [];

// ============================================================================
// 1. normalizeAngle: authored angles preserved modulo normalization
// ============================================================================

const angleTests: Array<{ input: number; expected: number }> = [
  { input: 0, expected: 0 },
  { input: 90, expected: 90 },
  { input: -90, expected: -90 },
  { input: 180, expected: 180 },
  { input: -180, expected: -180 },
  { input: 270, expected: -90 },
  { input: -270, expected: 90 },
  { input: 360, expected: 0 },
  { input: -360, expected: 0 },
  { input: 450, expected: 90 },
  { input: 720, expected: 0 },
];

for (const { input, expected } of angleTests) {
  const result = normalizeAngle(input);
  const pass = Math.abs(result - expected) < 1e-10;
  checks.push({
    name: `normalizeAngle(${input})`,
    pass,
    detail: `expected ${expected}, got ${result}`,
  });
}

// ============================================================================
// 2. All normalized angles in [-180, 180]
// ============================================================================

const rangeTestAngles = [
  -1000, -720, -540, -360, -270, -180, -90, 0, 90, 180, 270, 360, 540, 720,
  1000,
];
let allInRange = true;
const outOfRange: number[] = [];
for (const angle of rangeTestAngles) {
  const n = normalizeAngle(angle);
  if (n < -180 || n > 180) {
    allInRange = false;
    outOfRange.push(n);
  }
}
checks.push({
  name: "normalizeAngle_range",
  pass: allInRange,
  detail: allInRange
    ? "All normalized angles in [-180, 180]"
    : `Out of range: ${outOfRange.join(", ")}`,
});

// ============================================================================
// 3. lerpAngleDeg edge cases
// ============================================================================

const lerpTests: Array<{
  a: number;
  b: number;
  t: number;
  expected: number;
}> = [
  { a: 0, b: 90, t: 0, expected: 0 },
  { a: 0, b: 90, t: 1, expected: 90 },
  { a: 0, b: 90, t: 0.5, expected: 45 },
  { a: -10, b: 10, t: 0.5, expected: 0 },
  { a: 170, b: -170, t: 0.5, expected: 180 },
  { a: 45, b: 45, t: 0.5, expected: 45 },
  { a: -170, b: 170, t: 0.5, expected: -180 },
];

for (const { a, b, t, expected } of lerpTests) {
  const result = lerpAngleDeg(a, b, t);
  const pass = Math.abs(result - expected) < 1e-10;
  checks.push({
    name: `lerpAngleDeg(${a},${b},${t})`,
    pass,
    detail: `expected ${expected}, got ${result}`,
  });
}

// ============================================================================
// 4. Easing endpoints f(0)=0 and f(1)=1
// ============================================================================

for (const [name, fn] of Object.entries(EASING_FUNCTIONS)) {
  const f0 = (fn as (t: number) => number)(0);
  const f1 = (fn as (t: number) => number)(1);
  checks.push({
    name: `easing_${name}_f(0)=0`,
    pass: Math.abs(f0) < 1e-10,
    detail: `f(0) = ${f0}`,
  });
  checks.push({
    name: `easing_${name}_f(1)=1`,
    pass: Math.abs(f1 - 1) < 1e-10,
    detail: `f(1) = ${f1}`,
  });
}

// ============================================================================
// 5. Precomputed keyframes: angles preserved and in range
// ============================================================================

for (const [presetName, preset] of Object.entries(ANIMATION_PRESETS)) {
  const data = precomputeAnimation(preset);

  // Check all angles are in [-180, 180]
  let allAnglesInRange = true;
  const outOfRangeAngles: string[] = [];
  for (const kf of data.keyframes) {
    for (const [joint, angle] of Object.entries(kf.angles)) {
      const a = angle as number;
      if (a < -180 || a > 180) {
        allAnglesInRange = false;
        outOfRangeAngles.push(`${joint}=${angle}`);
      }
    }
  }
  checks.push({
    name: `precompute_${presetName}_angles_in_range`,
    pass: allAnglesInRange,
    detail: allAnglesInRange
      ? `All angles in [-180, 180] for ${presetName}`
      : `Out of range: ${outOfRangeAngles.join(", ")}`,
  });

  // Check authored angles are preserved (modulo normalization)
  let anglesPreserved = true;
  const lostAngles: string[] = [];
  for (const origKf of preset.keyframes) {
    const precomputedKf = data.keyframes.find(
      (k) => Math.abs(k.time - origKf.time) < 1e-10
    );
    if (!precomputedKf) {
      anglesPreserved = false;
      lostAngles.push(`missing keyframe at t=${origKf.time}`);
      continue;
    }
    for (const [joint, origAngle] of Object.entries(origKf.angles)) {
      const expected = normalizeAngle(origAngle);
      const actual = precomputedKf.angles[joint as JointId];
      if (Math.abs(actual - expected) > 1e-10) {
        anglesPreserved = false;
        lostAngles.push(`${joint}: expected ${expected}, got ${actual}`);
      }
    }
  }
  checks.push({
    name: `precompute_${presetName}_angles_preserved`,
    pass: anglesPreserved,
    detail: anglesPreserved
      ? `All authored angles preserved for ${presetName}`
      : `Lost/mismatched: ${lostAngles.join(", ")}`,
  });
}

// ============================================================================
// 6. FK regression on stored keyframes
// ============================================================================

for (const [presetName, preset] of Object.entries(ANIMATION_PRESETS)) {
  const data = precomputeAnimation(preset);
  let fkOk = true;
  const fkErrors: string[] = [];

  for (const kf of data.keyframes) {
    try {
      const resolved = resolveFK(
        data.rootPosition,
        kf.angles,
        DEFAULT_SKELETON_CONFIG
      );
      // Verify return shape: must have .joints property
      if (!resolved.joints || typeof resolved.joints !== "object") {
        fkOk = false;
        fkErrors.push(`resolveFK returned unexpected shape at t=${kf.time}`);
        continue;
      }
      for (const [jointId, joint] of Object.entries(resolved.joints)) {
        if (
          !isFinite(joint.x) ||
          !isFinite(joint.y) ||
          !isFinite(joint.angle)
        ) {
          fkOk = false;
          fkErrors.push(`${jointId} at t=${kf.time}: non-finite values`);
        }
      }
    } catch (e) {
      fkOk = false;
      fkErrors.push(`FK failed at t=${kf.time}: ${e}`);
    }
  }

  checks.push({
    name: `fk_regression_${presetName}`,
    pass: fkOk,
    detail: fkOk
      ? `FK resolves all keyframes for ${presetName}`
      : `Errors: ${fkErrors.join("; ")}`,
  });
}

// ============================================================================
// 7. FK return shape contract: resolveFK returns { joints: Record<...> }
// ============================================================================

const fkResult = resolveFK(
  { x: 0, y: 0 },
  {},
  DEFAULT_SKELETON_CONFIG
);
const hasJointsProperty =
  typeof fkResult === "object" &&
  fkResult !== null &&
  "joints" in fkResult &&
  typeof fkResult.joints === "object";
const jointsHasExpectedKeys = hasJointsProperty
  ? ["hip", "torso", "neck", "head", "l_hip", "r_hip", "l_knee", "r_knee"].every(
      (j) => j in (fkResult as any).joints
    )
  : false;
checks.push({
  name: "fk_return_shape_has_joints_property",
  pass: hasJointsProperty,
  detail: hasJointsProperty
    ? "resolveFK returns { joints: {...} } as expected"
    : `resolveFK returned keys: ${Object.keys(fkResult).join(", ")}`,
});
checks.push({
  name: "fk_joints_contains_expected_keys",
  pass: jointsHasExpectedKeys,
  detail: jointsHasExpectedKeys
    ? "joints map contains all expected joint keys"
    : `Missing keys in joints`,
});

// ============================================================================
// Report
// ============================================================================

const failures = checks.filter((c) => !c.pass);

for (const check of checks) {
  console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}: ${check.detail}`);
}

console.log(
  `\n${checks.filter((c) => c.pass).length}/${checks.length} checks passed`
);

if (failures.length > 0) {
  console.log(`\n${failures.length} failure(s):`);
  for (const f of failures) {
    console.log(`  - ${f.name}: ${f.detail}`);
  }
  process.exit(1);
}
