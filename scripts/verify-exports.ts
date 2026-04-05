#!/usr/bin/env bun

/**
 * Verify that src/index.ts exports the correct public API surface.
 *
 * Should export:
 * - precomputeAnimation (function)
 * - generateAnimationScript (function)
 * - listEmotions (function)
 * - listPositions (function)
 *
 * Should NOT export:
 * - generateKeyframes
 * - generateAnimationRule
 */

import * as lib from "../src/index.js";

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

const checks: CheckResult[] = [];

function check(name: string, pass: boolean, detail: string) {
  checks.push({ name, pass, detail });
}

// Required exports
check(
  "precomputeAnimation_is_exported",
  typeof (lib as any).precomputeAnimation === "function",
  typeof (lib as any).precomputeAnimation === "function"
    ? "precomputeAnimation is exported as a function"
    : "precomputeAnimation is NOT exported or is not a function"
);

check(
  "generateAnimationScript_is_exported",
  typeof (lib as any).generateAnimationScript === "function",
  typeof (lib as any).generateAnimationScript === "function"
    ? "generateAnimationScript is exported as a function"
    : "generateAnimationScript is NOT exported or is not a function"
);

check(
  "listEmotions_is_exported",
  typeof (lib as any).listEmotions === "function",
  typeof (lib as any).listEmotions === "function"
    ? "listEmotions is exported as a function"
    : "listEmotions is NOT exported or is not a function"
);

check(
  "listPositions_is_exported",
  typeof (lib as any).listPositions === "function",
  typeof (lib as any).listPositions === "function"
    ? "listPositions is exported as a function"
    : "listPositions is NOT exported or is not a function"
);

// Removed exports (should NOT exist)
check(
  "generateKeyframes_NOT_exported",
  (lib as any).generateKeyframes === undefined,
  (lib as any).generateKeyframes === undefined
    ? "generateKeyframes is correctly NOT exported"
    : "generateKeyframes is still exported (should be removed)"
);

check(
  "generateAnimationRule_NOT_exported",
  (lib as any).generateAnimationRule === undefined,
  (lib as any).generateAnimationRule === undefined
    ? "generateAnimationRule is correctly NOT exported"
    : "generateAnimationRule is still exported (should be removed)"
);

const passCount = checks.filter((c) => c.pass).length;
const totalCount = checks.length;
const allPass = passCount === totalCount;

console.log(JSON.stringify({ pass: allPass, score: `${passCount}/${totalCount}`, checks }, null, 2));

process.exit(allPass ? 0 : 1);
