/**
 * verify-schemas.ts
 * TDD verifier for centralized schema introspection helpers.
 *
 * Usage: bun run scripts/verify-schemas.ts
 * Exit 0 = all checks pass, Exit 1 = any check fails
 */

import { listEmotions, listPositions, EmotionSchema, ActionSchema, PositionSchema, CharacterConfigSchema } from "../src/schemas/index.js";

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
// EmotionSchema
// ============================================================================

const emotionSchema_validates_known_emotions = (() => {
  try {
    EmotionSchema.parse("happy");
    try {
      EmotionSchema.parse("invalid");
      return { pass: false, detail: "should have thrown for 'invalid'" };
    } catch {
      return { pass: true, detail: "'happy' accepted, 'invalid' rejected" };
    }
  } catch (e: unknown) {
    return { pass: false, detail: `parse('happy') threw: ${e instanceof Error ? e.message : String(e)}` };
  }
})();

checks.push({
  name: "emotionSchema_validates_known_emotions",
  pass: emotionSchema_validates_known_emotions.pass,
  detail: emotionSchema_validates_known_emotions.detail,
});

// ============================================================================
// ActionSchema
// ============================================================================

const actionSchema_validates_known_actions = (() => {
  try {
    ActionSchema.parse("walk");
    try {
      ActionSchema.parse("fly");
      return { pass: false, detail: "should have thrown for 'fly'" };
    } catch {
      return { pass: true, detail: "'walk' accepted, 'fly' rejected" };
    }
  } catch (e: unknown) {
    return { pass: false, detail: `parse('walk') threw: ${e instanceof Error ? e.message : String(e)}` };
  }
})();

checks.push({
  name: "actionSchema_validates_known_actions",
  pass: actionSchema_validates_known_actions.pass,
  detail: actionSchema_validates_known_actions.detail,
});

// ============================================================================
// PositionSchema
// ============================================================================

const positionSchema_validates_coords = (() => {
  try {
    PositionSchema.parse({ x: 0, y: 0 });
    try {
      PositionSchema.parse({});
      return { pass: false, detail: "should have thrown for {}" };
    } catch {
      return { pass: true, detail: "{x:0,y:0} accepted, {} rejected" };
    }
  } catch (e: unknown) {
    return { pass: false, detail: `parse({x:0,y:0}) threw: ${e instanceof Error ? e.message : String(e)}` };
  }
})();

checks.push({
  name: "positionSchema_validates_coords",
  pass: positionSchema_validates_coords.pass,
  detail: positionSchema_validates_coords.detail,
});

// ============================================================================
// CharacterConfigSchema
// ============================================================================

const characterConfigSchema_validates = (() => {
  try {
    CharacterConfigSchema.parse({
      id: "test",
      skeleton: {},
      facingDirection: "right",
      position: { x: 0, y: 0 },
      scale: 1,
      fillColor: "#000",
      strokeColor: "#000",
    });
    return { pass: true, detail: "minimal CharacterConfig accepted" };
  } catch (e: unknown) {
    return { pass: false, detail: `parse threw: ${e instanceof Error ? e.message : String(e)}` };
  }
})();

checks.push({
  name: "characterConfigSchema_validates",
  pass: characterConfigSchema_validates.pass,
  detail: characterConfigSchema_validates.detail,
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
