/**
 * verify-schemas.ts
 * TDD verifier for centralized schema introspection helpers.
 *
 * Usage: bun run scripts/verify-schemas.ts
 * Exit 0 = all checks pass, Exit 1 = any check fails
 */

import { listEmotions, listPositions } from "../src/schemas/index.js";

interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

const checks: Check[] = [];

// ============================================================================
// listEmotions()
// ============================================================================

const emotions = listEmotions();

checks.push({
  name: "listEmotions_returns_array",
  pass: Array.isArray(emotions),
  detail: `Returned type: ${Array.isArray(emotions) ? "array" : typeof emotions}`,
});

checks.push({
  name: "listEmotions_count",
  pass: emotions.length === 5,
  detail: `Expected 5 emotions, got ${emotions.length}`,
});

checks.push({
  name: "listEmotions_contains_happy",
  pass: emotions.includes("happy"),
  detail: emotions.includes("happy") ? "found" : "missing",
});

checks.push({
  name: "listEmotions_contains_sad",
  pass: emotions.includes("sad"),
  detail: emotions.includes("sad") ? "found" : "missing",
});

checks.push({
  name: "listEmotions_contains_angry",
  pass: emotions.includes("angry"),
  detail: emotions.includes("angry") ? "found" : "missing",
});

checks.push({
  name: "listEmotions_contains_surprised",
  pass: emotions.includes("surprised"),
  detail: emotions.includes("surprised") ? "found" : "missing",
});

checks.push({
  name: "listEmotions_contains_neutral",
  pass: emotions.includes("neutral"),
  detail: emotions.includes("neutral") ? "found" : "missing",
});

// ============================================================================
// listPositions()
// ============================================================================

const positions = listPositions();

checks.push({
  name: "listPositions_returns_array",
  pass: Array.isArray(positions),
  detail: `Returned type: ${Array.isArray(positions) ? "array" : typeof positions}`,
});

checks.push({
  name: "listPositions_count",
  pass: positions.length === 16,
  detail: `Expected 16 positions, got ${positions.length}`,
});

checks.push({
  name: "listPositions_contains_hip",
  pass: positions.includes("hip"),
  detail: positions.includes("hip") ? "found" : "missing",
});

checks.push({
  name: "listPositions_contains_head",
  pass: positions.includes("head"),
  detail: positions.includes("head") ? "found" : "missing",
});

checks.push({
  name: "listPositions_contains_l_shoulder",
  pass: positions.includes("l_shoulder"),
  detail: positions.includes("l_shoulder") ? "found" : "missing",
});

checks.push({
  name: "listPositions_contains_r_ankle",
  pass: positions.includes("r_ankle"),
  detail: positions.includes("r_ankle") ? "found" : "missing",
});

// ============================================================================
// Result
// ============================================================================

const failures = checks.filter((c) => !c.pass);

for (const check of checks) {
  console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}: ${check.detail}`);
}

if (failures.length > 0) {
  console.log(`\n${failures.length}/${checks.length} checks failed`);
  process.exit(1);
} else {
  console.log(`\nAll ${checks.length} checks passed`);
  process.exit(0);
}
