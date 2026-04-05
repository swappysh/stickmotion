#!/usr/bin/env bun

/**
 * Verify checkpoint: JS animation runtime wired into scene HTML output.
 *
 * Validates:
 * - RenderedScene.svg remains static SVG (no CSS @keyframes)
 * - RenderedScene.css is empty string for JS animation path
 * - RenderedScene.html embeds static SVG + script tags with FK bundle + runtime
 * - HTML animation script uses requestAnimationFrame
 * - HTML animation script uses setAttribute for bone/head updates
 * - Reduced motion guard is present
 * - Visibility reset / delta clamping is present
 * - No CSS @keyframes in HTML path
 * - Serialized keyframe angle data is present
 */

import { quickAnimation } from "../src/api/l0-scene.js";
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
// Generate scene output
// ============================================================================

let scene: RenderedScene;
try {
  scene = quickAnimation("wave");
} catch (e) {
  console.error("FAIL: quickAnimation('wave') threw:", e);
  process.exit(1);
}

// ============================================================================
// 1. RenderedScene.svg is static SVG (no @keyframes)
// ============================================================================

const svgHasNoKeyframes = !scene.svg.includes("@keyframes");
check(
  "svg_no_keyframes",
  svgHasNoKeyframes,
  svgHasNoKeyframes
    ? "SVG output contains no @keyframes"
    : "SVG output contains @keyframes (should be static)"
);

// ============================================================================
// 2. RenderedScene.css is empty string for JS animation path
// ============================================================================

const cssIsEmpty = scene.css === "";
check(
  "css_empty",
  cssIsEmpty,
  cssIsEmpty
    ? "CSS field is empty string (JS animation path)"
    : `CSS field is not empty (length: ${scene.css.length})`
);

// ============================================================================
// 3. RenderedScene.html contains script tags
// ============================================================================

const htmlHasScriptTags = scene.html.includes("<script");
check(
  "html_has_script_tags",
  htmlHasScriptTags,
  htmlHasScriptTags ? "HTML contains <script> tags" : "HTML missing <script> tags"
);

// ============================================================================
// 4. HTML contains FK bundle
// ============================================================================

const htmlHasFKBundle =
  scene.html.includes("FK_BUNDLE") ||
  scene.html.includes("resolveFK") ||
  scene.html.includes("FK=");
check(
  "html_has_fk_bundle",
  htmlHasFKBundle,
  htmlHasFKBundle
    ? "HTML contains FK bundle (resolveFK or FK_BUNDLE)"
    : "HTML missing FK bundle"
);

// ============================================================================
// 5. HTML uses requestAnimationFrame
// ============================================================================

const htmlHasRAF = scene.html.includes("requestAnimationFrame");
check(
  "html_has_requestAnimationFrame",
  htmlHasRAF,
  htmlHasRAF
    ? "HTML script uses requestAnimationFrame"
    : "HTML script missing requestAnimationFrame"
);

// ============================================================================
// 6. HTML uses setAttribute for bone/head updates
// ============================================================================

const htmlHasSetAttribute = scene.html.includes("setAttribute");
check(
  "html_has_setAttribute",
  htmlHasSetAttribute,
  htmlHasSetAttribute
    ? "HTML script uses setAttribute for updates"
    : "HTML script missing setAttribute calls"
);

// ============================================================================
// 7. Reduced motion guard is present
// ============================================================================

const htmlHasReducedMotion =
  scene.html.includes("prefers-reduced-motion") ||
  scene.html.includes("reducedMotion") ||
  scene.html.includes("reduced-motion");
check(
  "html_has_reduced_motion_guard",
  htmlHasReducedMotion,
  htmlHasReducedMotion
    ? "HTML contains reduced-motion handling"
    : "HTML missing reduced-motion guard"
);

// ============================================================================
// 8. Visibility reset / delta clamping is present
// ============================================================================

const htmlHasVisibilityReset =
  scene.html.includes("visibilitychange") ||
  scene.html.includes("document.hidden") ||
  scene.html.includes("lastTime") ||
  scene.html.includes("delta") ||
  scene.html.includes("clamp") ||
  scene.html.includes("Math.min");
check(
  "html_has_visibility_reset_or_delta_clamp",
  htmlHasVisibilityReset,
  htmlHasVisibilityReset
    ? "HTML contains visibility reset or delta clamping"
    : "HTML missing visibility reset / delta clamping"
);

// ============================================================================
// 9. No CSS @keyframes in HTML path
// ============================================================================

const htmlHasNoCSSKeyframes = !scene.html.includes("@keyframes");
check(
  "html_no_css_keyframes",
  htmlHasNoCSSKeyframes,
  htmlHasNoCSSKeyframes
    ? "HTML contains no CSS @keyframes"
    : "HTML contains CSS @keyframes (should use JS animation)"
);

// ============================================================================
// 10. Serialized keyframe angle data is present
// ============================================================================

const htmlHasKeyframeData =
  scene.html.includes("keyframes") &&
  (scene.html.includes("angles") || scene.html.includes("time"));
check(
  "html_has_serialized_keyframe_data",
  htmlHasKeyframeData,
  htmlHasKeyframeData
    ? "HTML contains serialized keyframe angle data"
    : "HTML missing serialized keyframe data"
);

// ============================================================================
// 11. animatesInHtml field exists on RenderedScene
// ============================================================================

const hasAnimatesInHtml = "animatesInHtml" in scene;
check(
  "scene_has_animatesInHtml_field",
  hasAnimatesInHtml,
  hasAnimatesInHtml
    ? "RenderedScene has animatesInHtml field"
    : "RenderedScene missing animatesInHtml field"
);

// ============================================================================
// 12. Bone element ID mapping uses BONE_SPECS, not joint keys
// ============================================================================

const hasBoneSpecsMapping =
  scene.html.includes("boneSpecs") &&
  scene.html.includes("spec.id") &&
  scene.html.includes("spec.parent") &&
  scene.html.includes("spec.child");
check(
  "html_uses_bone_specs_for_element_ids",
  hasBoneSpecsMapping,
  hasBoneSpecsMapping
    ? "HTML runtime uses BONE_SPECS (spec.id/parent/child) for element lookups"
    : "HTML runtime does not use BONE_SPECS mapping (may query wrong element IDs)"
);

// ============================================================================
// 13. SVG bone IDs match BONE_SPECS naming (not joint-key naming)
// ============================================================================

const svgHasBoneSpecIds =
  scene.svg.includes("b_spine") &&
  scene.svg.includes("b_l_thigh") &&
  scene.svg.includes("b_r_shin");
check(
  "svg_uses_bone_spec_ids",
  svgHasBoneSpecIds,
  svgHasBoneSpecIds
    ? "SVG bone elements use BONE_SPECS IDs (b_spine, b_l_thigh, etc.)"
    : "SVG bone elements missing expected BONE_SPECS IDs"
);

// ============================================================================
// 14. FK.resolveFK called with {x:0,y:0} (not rootPosition)
// ============================================================================

const fkCallUsesOrigin =
  scene.html.includes("FK.resolveFK({ x: 0, y: 0 }") ||
  scene.html.includes("FK.resolveFK({x:0,y:0}");
const fkCallUsesRootPosition =
  scene.html.includes("FK.resolveFK(anims[0].rootPosition");
check(
  "fk_resolve_fk_uses_origin_coords",
  fkCallUsesOrigin && !fkCallUsesRootPosition,
  fkCallUsesOrigin && !fkCallUsesRootPosition
    ? "FK.resolveFK called with {x:0,y:0} (matches SVG group transform coordinate space)"
    : fkCallUsesRootPosition
    ? "FK.resolveFK incorrectly uses anims[0].rootPosition (causes double-translation with SVG group transform)"
    : "FK.resolveFK call pattern not recognized"
);

// ============================================================================
// 15. FK return shape: runtime reads .joints from resolveFK result
// ============================================================================

const fkResultUsesJointsProperty =
  scene.html.includes("pose.joints") ||
  scene.html.includes("resolved.joints") ||
  scene.html.includes("result.joints");
const fkResultTreatsAsDirectMap =
  /var joints\s*=\s*FK\.resolveFK/.test(scene.html);
check(
  "fk_resolve_fk_return_shape_accessed_correctly",
  fkResultUsesJointsProperty && !fkResultTreatsAsDirectMap,
  fkResultUsesJointsProperty && !fkResultTreatsAsDirectMap
    ? "Runtime correctly reads .joints from FK.resolveFK return value"
    : fkResultTreatsAsDirectMap
    ? "Runtime treats FK.resolveFK return as joints map directly (should read .joints property)"
    : "FK return value access pattern not recognized"
);

// ============================================================================
// 16. generateAnimationScript() API exists and produces valid runtime output
// ============================================================================

let generateAnimationScriptApiWorks = false;
let generateAnimationScriptDetail = "not yet checked";
try {
  const { generateAnimationScript } = await import("../src/rendering/js-animation.js");
  if (typeof generateAnimationScript !== "function") {
    generateAnimationScriptDetail = "generateAnimationScript is not a function";
  } else {
    const script = generateAnimationScript("test-char", "[]", "[]");
    if (typeof script === "string" && script.includes("requestAnimationFrame") && script.includes("FK.resolveFK")) {
      generateAnimationScriptApiWorks = true;
      generateAnimationScriptDetail = "generateAnimationScript() returns valid runtime script string";
    } else {
      generateAnimationScriptDetail = "generateAnimationScript() output missing expected runtime patterns";
    }
  }
} catch (e) {
  generateAnimationScriptDetail = `generateAnimationScript not exported or import failed: ${e}`;
}
check(
  "generateAnimationScript_api_exists_and_produces_valid_output",
  generateAnimationScriptApiWorks,
  generateAnimationScriptDetail
);

// ============================================================================
// 17. Left-facing character JS runtime includes pose mirroring
// ============================================================================

let leftFacingJsMirrorsPose = false;
let leftFacingJsMirrorDetail = "not yet checked";
try {
  const { generateAnimationScript } = await import("../src/rendering/js-animation.js");
  const leftScript = generateAnimationScript("test-char", "[]", "[]", "left");
  if (typeof leftScript !== "string") {
    leftFacingJsMirrorDetail = "generateAnimationScript did not return a string for left-facing";
  } else if (!leftScript.includes("mirrorPose") && !leftScript.includes("-j.x") && !leftScript.includes("negateX")) {
    leftFacingJsMirrorDetail = "Left-facing script missing pose mirroring logic (no mirrorPose/negateX/-j.x found)";
  } else {
    leftFacingJsMirrorsPose = true;
    leftFacingJsMirrorDetail = "Left-facing JS runtime includes pose mirroring logic";
  }
} catch (e) {
  leftFacingJsMirrorDetail = `Import or call failed: ${e}`;
}
check(
  "left_facing_js_runtime_mirrors_pose",
  leftFacingJsMirrorsPose,
  leftFacingJsMirrorDetail
);

// ============================================================================
// 18. JS runtime includes transition blending logic
// ============================================================================

let jsRuntimeHasBlending = false;
let jsRuntimeBlendingDetail = "not yet checked";
try {
  const { generateAnimationScript } = await import("../src/rendering/js-animation.js");
  const script = generateAnimationScript("test-char", "[]", "[]");
  if (typeof script !== "string") {
    jsRuntimeBlendingDetail = "generateAnimationScript did not return a string";
  } else if (!script.includes("blendDuration") && !script.includes("blendFactor") && !script.includes("blendAngle")) {
    jsRuntimeBlendingDetail = "JS runtime missing transition blending logic (no blendDuration/blendFactor/blendAngle found)";
  } else {
    jsRuntimeHasBlending = true;
    jsRuntimeBlendingDetail = "JS runtime includes transition blending logic";
  }
} catch (e) {
  jsRuntimeBlendingDetail = `Import or check failed: ${e}`;
}
check(
  "js_runtime_includes_transition_blending",
  jsRuntimeHasBlending,
  jsRuntimeBlendingDetail
);

// ============================================================================
// 19. Serialized animation data includes blendDuration field
// ============================================================================

let serializedDataIncludesBlendDuration = false;
let blendDurationDetail = "not yet checked";
try {
  const scene = quickAnimation("walk");
  if (!scene.html.includes("blendDuration")) {
    blendDurationDetail = "Serialized animation data missing blendDuration field";
  } else {
    serializedDataIncludesBlendDuration = true;
    blendDurationDetail = "Serialized animation data includes blendDuration field";
  }
} catch (e) {
  blendDurationDetail = `Scene generation failed: ${e}`;
}
check(
  "serialized_anim_data_includes_blend_duration",
  serializedDataIncludesBlendDuration,
  blendDurationDetail
);

// ============================================================================
// 20. getAnglesAtTime blends overlapping animations instead of last-writer-wins
// ============================================================================

let getAnglesAtTimeBlendsOverlaps = false;
let blendingOverlapDetail = "not yet checked";
try {
  const { generateAnimationScript } = await import("../src/rendering/js-animation.js");
  const script = generateAnimationScript("test-char", "[]", "[]");
  if (typeof script !== "string") {
    blendingOverlapDetail = "generateAnimationScript did not return a string";
  } else if (!script.includes("blendAngle") && !script.includes("blended") && !script.includes("weights")) {
    blendingOverlapDetail = "getAnglesAtTime missing blending logic for overlapping animations";
  } else {
    getAnglesAtTimeBlendsOverlaps = true;
    blendingOverlapDetail = "getAnglesAtTime includes blending logic for overlapping animations";
  }
} catch (e) {
  blendingOverlapDetail = `Import or check failed: ${e}`;
}
check(
  "getAnglesAtTime_blends_overlapping_animations",
  getAnglesAtTimeBlendsOverlaps,
  blendingOverlapDetail
);

// ============================================================================
// 21. blend_duration_configurable_per_animation
// ============================================================================

let blendDurationConfigurable = false;
let blendDurationConfigurableDetail = "not yet checked";
try {
  const { precomputeAnimation } = await import("../src/rendering/js-animation.js");
  const testDef = {
    name: "test",
    keyframes: [
      { time: 0, angles: { torso: 0 } },
      { time: 0.5, angles: { torso: 10 } },
      { time: 1, angles: { torso: 0 } },
    ],
    durationSeconds: 1,
    loop: true,
    easing: "linear",
  };
  const animData = precomputeAnimation(testDef, { blendDuration: 0.3 });
  if (animData.blendDuration === 0.3) {
    blendDurationConfigurable = true;
    blendDurationConfigurableDetail = "precomputeAnimation accepts blendDuration option and returns custom value (0.3)";
  } else {
    blendDurationConfigurableDetail = `Expected blendDuration=0.3, got ${animData.blendDuration}`;
  }
} catch (e) {
  blendDurationConfigurableDetail = `Check failed: ${e}`;
}
check(
  "blend_duration_configurable_per_animation",
  blendDurationConfigurable,
  blendDurationConfigurableDetail
);

// ============================================================================
// Summary
// ============================================================================

const passCount = checks.filter((c) => c.pass).length;
const totalCount = checks.length;
const allPass = passCount === totalCount;

console.log(JSON.stringify({ pass: allPass, score: `${passCount}/${totalCount}`, checks }, null, 2));

process.exit(allPass ? 0 : 1);
