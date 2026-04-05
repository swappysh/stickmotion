#!/usr/bin/env bun

import { resolveFK, DEFAULT_SKELETON_CONFIG, JOINT_PARENT, mirrorPoseX } from "../src/core/skeleton.js";
import { renderCharacter } from "../src/rendering/svg-character.js";
import { generateKeyframes, generateAnimationRule } from "../src/rendering/css-keyframes.js";
import { quickAnimation } from "../src/api/l0-scene.js";
import { ANIMATION_PRESETS } from "../src/animation/presets/index.js";
import { EMOTION_MODIFIERS, applyEmotionToAnimation } from "../src/animation/emotion-modifiers.js";
import { execSync } from "child_process";

import type { JointAngles, Point2D, ResolvedPose, JointId } from "../src/types/index.js";
import type { CharacterConfig, SkeletonConfig } from "../src/types/character.js";
import type { AnimationDefinition } from "../src/types/animation.js";

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

interface LevelResult {
  pass: boolean;
  score: string;
  failures: string[];
}

interface VerifyResult {
  pass: boolean;
  score: string;
  levels: {
    fk: LevelResult;
    svg: LevelResult;
    css: LevelResult;
    scene: LevelResult;
    anim: LevelResult;
  };
  all_checks: CheckResult[];
}

// ============================================================================
// Level 1: FK Anatomy Tests (Stricter Anatomical Checks)
// ============================================================================

function testFKAnatomy(): { results: CheckResult[]; score: [number, number] } {
  const rootPos: Point2D = { x: 0, y: 0 };
  const angles: JointAngles = {};
  const config = DEFAULT_SKELETON_CONFIG;

  const pose = resolveFK(rootPos, angles, config);
  const { joints } = pose;

  const results: CheckResult[] = [];
  let passCount = 0;
  const totalChecks = 11;

  // 1. fk_head_above_root: head is well above root in SVG space (negative Y)
  const fk_head_above_root = joints.head.y <= -80;
  results.push({
    name: "fk_head_above_root",
    pass: fk_head_above_root,
    detail: `head.y (${joints.head.y.toFixed(2)}) <= -80 (well above root in SVG space where negative is up)`,
  });
  if (fk_head_above_root) passCount++;

  // 2. fk_torso_above_root: torso goes upward from hip root
  const fk_torso_above_root = joints.torso.y < 0;
  results.push({
    name: "fk_torso_above_root",
    pass: fk_torso_above_root,
    detail: `torso.y (${joints.torso.y.toFixed(2)}) < 0 (extends upward from hip root)`,
  });
  if (fk_torso_above_root) passCount++;

  // 3. fk_legs_below_root: ankles below root
  const fk_legs_below_root =
    joints.l_ankle.y >= 60 && joints.r_ankle.y >= 60;
  results.push({
    name: "fk_legs_below_root",
    pass: fk_legs_below_root,
    detail: `l_ankle.y (${joints.l_ankle.y.toFixed(2)}) >= 60 AND r_ankle.y (${joints.r_ankle.y.toFixed(2)}) >= 60`,
  });
  if (fk_legs_below_root) passCount++;

  // 4. fk_arms_spread: wrists on opposite sides (35px each side = 70px total spread)
  const fk_arms_spread =
    joints.l_wrist.x <= -35 && joints.r_wrist.x >= 35;
  results.push({
    name: "fk_arms_spread",
    pass: fk_arms_spread,
    detail: `l_wrist.x (${joints.l_wrist.x.toFixed(2)}) <= -35 AND r_wrist.x (${joints.r_wrist.x.toFixed(2)}) >= 35 (70px+ spread)`,
  });
  if (fk_arms_spread) passCount++;

  // 5. fk_legs_spread: hips spread but not too wide (10-50px)
  const hipSpread = joints.r_hip.x - joints.l_hip.x;
  const fk_legs_spread = hipSpread >= 10 && hipSpread <= 50;
  results.push({
    name: "fk_legs_spread",
    pass: fk_legs_spread,
    detail: `hip spread (${hipSpread.toFixed(2)}) >= 10 AND <= 50 (not too wide)`,
  });
  if (fk_legs_spread) passCount++;

  // 6. fk_ankles_spread: ankles apart but not wide (5-60px)
  const ankleSpread = Math.abs(joints.l_ankle.x - joints.r_ankle.x);
  const fk_ankles_spread = ankleSpread >= 5 && ankleSpread <= 60;
  results.push({
    name: "fk_ankles_spread",
    pass: fk_ankles_spread,
    detail: `ankle spread (${ankleSpread.toFixed(2)}) >= 5 AND <= 60`,
  });
  if (fk_ankles_spread) passCount++;

  // 7. fk_legs_vertical: legs more vertical than horizontal
  const l_leg_dx = Math.abs(joints.l_ankle.x - joints.l_hip.x);
  const l_leg_dy = Math.abs(joints.l_ankle.y - joints.l_hip.y);
  const r_leg_dx = Math.abs(joints.r_ankle.x - joints.r_hip.x);
  const r_leg_dy = Math.abs(joints.r_ankle.y - joints.r_hip.y);
  const fk_legs_vertical = l_leg_dx < l_leg_dy && r_leg_dx < r_leg_dy;
  results.push({
    name: "fk_legs_vertical",
    pass: fk_legs_vertical,
    detail: `left leg: |dx|(${l_leg_dx.toFixed(2)}) < |dy|(${l_leg_dy.toFixed(2)}) AND right leg: |dx|(${r_leg_dx.toFixed(2)}) < |dy|(${r_leg_dy.toFixed(2)})`,
  });
  if (fk_legs_vertical) passCount++;

  // 8. fk_arms_horizontal: arms more horizontal than vertical
  const l_arm_dx = Math.abs(joints.l_wrist.x - joints.l_shoulder.x);
  const l_arm_dy = Math.abs(joints.l_wrist.y - joints.l_shoulder.y);
  const r_arm_dx = Math.abs(joints.r_wrist.x - joints.r_shoulder.x);
  const r_arm_dy = Math.abs(joints.r_wrist.y - joints.r_shoulder.y);
  const fk_arms_horizontal = l_arm_dx > l_arm_dy && r_arm_dx > r_arm_dy;
  results.push({
    name: "fk_arms_horizontal",
    pass: fk_arms_horizontal,
    detail: `left arm: |dx|(${l_arm_dx.toFixed(2)}) > |dy|(${l_arm_dy.toFixed(2)}) AND right arm: |dx|(${r_arm_dx.toFixed(2)}) > |dy|(${r_arm_dy.toFixed(2)})`,
  });
  if (fk_arms_horizontal) passCount++;

  // 9. fk_figure_height: full figure at least 120px tall root-to-head
  const figureHeight = rootPos.y - joints.head.y;
  const fk_figure_height = joints.head.y <= -120;
  results.push({
    name: "fk_figure_height",
    pass: fk_figure_height,
    detail: `head.y (${joints.head.y.toFixed(2)}) <= -120 (full figure height ${figureHeight.toFixed(2)}px)`,
  });
  if (fk_figure_height) passCount++;

  // 10. fk_hip_spread_reasonable: hips should be 10-30px apart (was allowing up to 50, too wide)
  const hipSpread2 = joints.r_hip.x - joints.l_hip.x;
  const fk_hip_spread_reasonable = hipSpread2 >= 10 && hipSpread2 <= 30;
  results.push({
    name: "fk_hip_spread_reasonable",
    pass: fk_hip_spread_reasonable,
    detail: `hip spread (${hipSpread2.toFixed(2)}) >= 10 AND <= 30px (tighter constraint to prevent box shape)`,
  });
  if (fk_hip_spread_reasonable) passCount++;

  // 11. fk_leg_drop: legs long enough (ankles at least 80px below hips)
  const fk_leg_drop =
    joints.l_ankle.y - joints.l_hip.y >= 80 &&
    joints.r_ankle.y - joints.r_hip.y >= 80;
  results.push({
    name: "fk_leg_drop",
    pass: fk_leg_drop,
    detail: `l_ankle.y - l_hip.y (${(joints.l_ankle.y - joints.l_hip.y).toFixed(2)}) >= 80 AND r_ankle.y - r_hip.y (${(joints.r_ankle.y - joints.r_hip.y).toFixed(2)}) >= 80`,
  });
  if (fk_leg_drop) passCount++;

  return {
    results,
    score: [passCount, totalChecks],
  };
}

// ============================================================================
// Level 2: SVG Structure Tests
// ============================================================================

function testSVGStructure(): { results: CheckResult[]; score: [number, number] } {
  let sceneOutput: any;
  try {
    sceneOutput = quickAnimation("wave");
  } catch (e) {
    return {
      results: [
        {
          name: "svg_left_facing_no_negative_scale",
          pass: false,
          detail: `Error calling quickAnimation: ${e}`,
        },
        {
          name: "svg_mirror_pose_x_exists",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_line_count",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_no_horizontal_at_ankle",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_leg_lines_vertical",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_arm_lines_horizontal",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_has_circle",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_arm_line_count",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_no_pelvis_bar",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_leg_x_alignment",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "svg_max_horizontal_span",
          pass: false,
          detail: "Skipped due to error",
        },
      ],
      score: [0, 11],
    };
  }

  const html = sceneOutput.html;

  // Parse character group translate to find offset
  const charGroupMatch = html.match(
    /<g\s+id="default-character"\s+transform="translate\(([^,]+),\s*([^)]+)\)/
  );
  let charOffsetX = 0;
  let charOffsetY = 0;
  if (charGroupMatch) {
    charOffsetX = parseFloat(charGroupMatch[1]);
    charOffsetY = parseFloat(charGroupMatch[2]);
  }

  // Extract all <line> elements
  const lineRegex =
    /<line\s+[^>]*x1="([^"]+)"\s+y1="([^"]+)"\s+x2="([^"]+)"\s+y2="([^"]+)"/g;
  const lines: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }> = [];

  let match;
  while ((match = lineRegex.exec(html)) !== null) {
    lines.push({
      x1: parseFloat(match[1]),
      y1: parseFloat(match[2]),
      x2: parseFloat(match[3]),
      y2: parseFloat(match[4]),
    });
  }

  const results: CheckResult[] = [];
  let passCount = 0;
  const totalChecks = 11;

  // 0. svg_left_facing_no_negative_scale: left-facing character should NOT use negative scale in outer transform
  const leftFacingConfig: CharacterConfig = {
    id: "test-left",
    skeleton: {},
    facingDirection: "left",
    position: { x: 400, y: 300 },
    scale: 1,
    fillColor: "#000000",
    strokeColor: "#000000",
  };
  const leftPose = resolveFK({ x: 0, y: 0 }, {}, DEFAULT_SKELETON_CONFIG);
  const leftSvg = renderCharacter(leftFacingConfig, leftPose, [], DEFAULT_SKELETON_CONFIG);
  const leftTransformMatch = leftSvg.match(/<g\s+[^>]*transform="([^"]+)"/);
  let svg_left_facing_no_negative_scale = true;
  let leftTransformDetail = "no transform found";
  if (leftTransformMatch) {
    const transform = leftTransformMatch[1];
    leftTransformDetail = transform;
    svg_left_facing_no_negative_scale = !transform.includes("scale(-");
  }
  results.push({
    name: "svg_left_facing_no_negative_scale",
    pass: svg_left_facing_no_negative_scale,
    detail: svg_left_facing_no_negative_scale
      ? `Left-facing transform does not use negative scale: ${leftTransformDetail}`
      : `Left-facing uses negative scale (should use mirrorPoseX instead): ${leftTransformDetail}`,
  });
  if (svg_left_facing_no_negative_scale) passCount++;

  // 0b. svg_mirror_pose_x_exists: mirrorPoseX function should exist and produce mirrored joint positions
  const neutralPose = resolveFK({ x: 0, y: 0 }, {}, DEFAULT_SKELETON_CONFIG);
  const mirroredPose = mirrorPoseX(neutralPose);
  const svg_mirror_pose_x_exists =
    mirroredPose.joints.l_wrist.x === -neutralPose.joints.r_wrist.x &&
    mirroredPose.joints.r_wrist.x === -neutralPose.joints.l_wrist.x &&
    mirroredPose.joints.head.y === neutralPose.joints.head.y;
  results.push({
    name: "svg_mirror_pose_x_exists",
    pass: svg_mirror_pose_x_exists,
    detail: svg_mirror_pose_x_exists
      ? `mirrorPoseX correctly mirrors X coordinates (l_wrist: ${mirroredPose.joints.l_wrist.x.toFixed(1)} vs -r_wrist: ${(-neutralPose.joints.r_wrist.x).toFixed(1)})`
      : `mirrorPoseX does not correctly mirror X coordinates`,
  });
  if (svg_mirror_pose_x_exists) passCount++;

  // 1. svg_line_count: >= 10 lines total
  const svg_line_count = lines.length >= 10;
  results.push({
    name: "svg_line_count",
    pass: svg_line_count,
    detail: `Found ${lines.length} lines (>= 10 required)`,
  });
  if (svg_line_count) passCount++;

  // 2. svg_no_horizontal_at_ankle: no horizontal connector at ankle level
  let hasHorizontalAtAnkle = false;
  for (const line of lines) {
    const dyAbs = Math.abs(line.y1 - line.y2);
    const dxAbs = Math.abs(line.x1 - line.x2);
    const minY = Math.min(line.y1, line.y2);
    // Ankle level is roughly 50px below character origin (y > 50 in relative coords)
    if (dyAbs < 5 && minY > 50 && dxAbs > 10) {
      hasHorizontalAtAnkle = true;
      break;
    }
  }
  const svg_no_horizontal_at_ankle = !hasHorizontalAtAnkle;
  results.push({
    name: "svg_no_horizontal_at_ankle",
    pass: svg_no_horizontal_at_ankle,
    detail: svg_no_horizontal_at_ankle
      ? "No horizontal connector at ankle level"
      : "Found horizontal line at ankle level (box artifact)",
  });
  if (svg_no_horizontal_at_ankle) passCount++;

  // 3. svg_leg_lines_vertical: at least 2 nearly-vertical lines (|dy| > |dx| * 2)
  let verticalLineCount = 0;
  for (const line of lines) {
    const dy = Math.abs(line.y2 - line.y1);
    const dx = Math.abs(line.x2 - line.x1);
    if (dy > dx * 2) {
      verticalLineCount++;
    }
  }
  const svg_leg_lines_vertical = verticalLineCount >= 2;
  results.push({
    name: "svg_leg_lines_vertical",
    pass: svg_leg_lines_vertical,
    detail: `Found ${verticalLineCount} nearly-vertical lines (>= 2 required)`,
  });
  if (svg_leg_lines_vertical) passCount++;

  // 4. svg_arm_lines_horizontal: at least 2 nearly-horizontal lines (|dx| > |dy| * 2)
  let horizontalLineCount = 0;
  for (const line of lines) {
    const dy = Math.abs(line.y2 - line.y1);
    const dx = Math.abs(line.x2 - line.x1);
    if (dx > dy * 2) {
      horizontalLineCount++;
    }
  }
  const svg_arm_lines_horizontal = horizontalLineCount >= 2;
  results.push({
    name: "svg_arm_lines_horizontal",
    pass: svg_arm_lines_horizontal,
    detail: `Found ${horizontalLineCount} nearly-horizontal lines (>= 2 required)`,
  });
  if (svg_arm_lines_horizontal) passCount++;

  // 5. svg_has_circle: contains <circle (head)
  const svg_has_circle = html.includes("<circle");
  results.push({
    name: "svg_has_circle",
    pass: svg_has_circle,
    detail: svg_has_circle ? "Found <circle> element for head" : "Missing <circle>",
  });
  if (svg_has_circle) passCount++;

  // 6. svg_arm_line_count: horizontal lines (|dx|>|dy|) should be <= 6
  // Extra horizontal lines indicate pelvis/hip connectors being counted as arms
  let armLineCount = 0;
  for (const line of lines) {
    const dy = Math.abs(line.y2 - line.y1);
    const dx = Math.abs(line.x2 - line.x1);
    if (dx > dy) {
      armLineCount++;
    }
  }
  const svg_arm_line_count = armLineCount <= 6;
  results.push({
    name: "svg_arm_line_count",
    pass: svg_arm_line_count,
    detail: `Horizontal lines count (${armLineCount}) <= 6 (indicates no extra pelvis connectors)`,
  });
  if (svg_arm_line_count) passCount++;

  // 7. svg_no_pelvis_bar: no horizontal bar at hip level
  // Check for line where |y1-y2| < 10 AND |x1-x2| > 15 AND both y-values near character root (Y-20 to Y+20)
  let hasPelvisBar = false;
  for (const line of lines) {
    const dyAbs = Math.abs(line.y1 - line.y2);
    const dxAbs = Math.abs(line.x1 - line.x2);
    const yAvg = (line.y1 + line.y2) / 2;
    // Pelvis bar would be nearly horizontal, spanning > 15px, at roughly hip level (charOffsetY ± 20)
    if (dyAbs < 10 && dxAbs > 15 && yAvg >= charOffsetY - 20 && yAvg <= charOffsetY + 20) {
      hasPelvisBar = true;
      break;
    }
  }
  const svg_no_pelvis_bar = !hasPelvisBar;
  results.push({
    name: "svg_no_pelvis_bar",
    pass: svg_no_pelvis_bar,
    detail: svg_no_pelvis_bar
      ? "No horizontal bar found at hip level"
      : "Found horizontal bar at hip level (pelvis connector artifact)",
  });
  if (svg_no_pelvis_bar) passCount++;

  // 8. svg_leg_x_alignment: legs hang vertically, not splaying
  // Find the 2 most-vertical long lines and check they're straight (not diagonal)
  let verticalLines: Array<{ line: typeof lines[0]; dy: number }> = [];
  for (const line of lines) {
    const dy = Math.abs(line.y2 - line.y1);
    if (dy > 40) {
      verticalLines.push({ line, dy });
    }
  }
  verticalLines.sort((a, b) => b.dy - a.dy);
  let legsAligned = true;
  const topTwoLegs = verticalLines.slice(0, 2);
  for (const leg of topTwoLegs) {
    const dx = Math.abs(leg.line.x2 - leg.line.x1);
    if (dx >= 15) {
      legsAligned = false;
      break;
    }
  }
  const svg_leg_x_alignment = legsAligned;
  results.push({
    name: "svg_leg_x_alignment",
    pass: svg_leg_x_alignment,
    detail: svg_leg_x_alignment
      ? "Both legs hang vertically (< 15px horizontal spread)"
      : "Legs splay outward (diagonal, not straight)",
  });
  if (svg_leg_x_alignment) passCount++;

  // 9. svg_max_horizontal_span: max |x2-x1| of any line <= 80px
  // Arms span ~30-35px per segment; > 80px indicates pelvis connector or artifact
  let maxSpan = 0;
  for (const line of lines) {
    const span = Math.abs(line.x2 - line.x1);
    if (span > maxSpan) {
      maxSpan = span;
    }
  }
  const svg_max_horizontal_span = maxSpan <= 80;
  results.push({
    name: "svg_max_horizontal_span",
    pass: svg_max_horizontal_span,
    detail: `Max horizontal span (${maxSpan.toFixed(2)}px) <= 80px (no long pelvis connectors)`,
  });
  if (svg_max_horizontal_span) passCount++;

  return {
    results,
    score: [passCount, totalChecks],
  };
}

// ============================================================================
// Level 3: JS Runtime Animation
// ============================================================================

function testJSRuntimeAnimation(): { results: CheckResult[]; score: [number, number] } {
  let sceneOutput: any;
  let loopSceneOutput: any;
  try {
    sceneOutput = quickAnimation("wave");
    loopSceneOutput = quickAnimation("walk");
  } catch (e) {
    return {
      results: [
        {
          name: "js_has_rAF_loop",
          pass: false,
          detail: `Error calling quickAnimation: ${e}`,
        },
        {
          name: "js_has_fk_resolve",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "js_has_reduced_motion_listener",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "js_has_hidden_document_guard",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "js_has_setAttribute_updates",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "js_loop_has_alternate_logic",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "js_oneshot_has_normal_logic",
          pass: false,
          detail: "Skipped due to error",
        },
      ],
      score: [0, 7],
    };
  }

  const html = sceneOutput.html;
  const loopHtml = loopSceneOutput.html;

  const results: CheckResult[] = [];
  let passCount = 0;
  const totalChecks = 7;

  // 1. js_has_rAF_loop: html contains "requestAnimationFrame"
  const js_has_rAF_loop = html.includes("requestAnimationFrame");
  results.push({
    name: "js_has_rAF_loop",
    pass: js_has_rAF_loop,
    detail: js_has_rAF_loop
      ? "Found requestAnimationFrame usage"
      : "Missing requestAnimationFrame",
  });
  if (js_has_rAF_loop) passCount++;

  // 2. js_has_fk_resolve: html contains "FK.resolveFK" (JS runtime FK resolution)
  const js_has_fk_resolve = html.includes("FK.resolveFK");
  results.push({
    name: "js_has_fk_resolve",
    pass: js_has_fk_resolve,
    detail: js_has_fk_resolve
      ? "Found FK.resolveFK call (JS runtime animation)"
      : "Missing FK.resolveFK (no JS runtime animation)",
  });
  if (js_has_fk_resolve) passCount++;

  // 3. js_has_reduced_motion_listener: html contains a live change listener
  //    on the prefers-reduced-motion media query (not just a one-time check)
  const hasChangeEventListener =
    /matchMedia\([^)]*prefers-reduced-motion[^)]*\)[\s\S]*?addEventListener\s*\(\s*['"]change['"]/.test(html);
  const js_has_reduced_motion_listener = hasChangeEventListener;
  results.push({
    name: "js_has_reduced_motion_listener",
    pass: js_has_reduced_motion_listener,
    detail: js_has_reduced_motion_listener
      ? "Found live prefers-reduced-motion change listener"
      : "Missing live prefers-reduced-motion change listener (only one-time check)",
  });
  if (js_has_reduced_motion_listener) passCount++;

  // 4. js_has_hidden_document_guard: the rAF frame function checks document.hidden
  //    to skip simulation work while the tab is hidden
  const hasHiddenGuard = /document\.hidden/.test(html);
  const js_has_hidden_document_guard = hasHiddenGuard;
  results.push({
    name: "js_has_hidden_document_guard",
    pass: js_has_hidden_document_guard,
    detail: js_has_hidden_document_guard
      ? "Found document.hidden guard in rAF loop"
      : "Missing document.hidden guard (wastes CPU while tab is hidden)",
  });
  if (js_has_hidden_document_guard) passCount++;

  // 5. js_has_setAttribute_updates: html contains setAttribute for bone/element updates
  const js_has_setAttribute_updates = html.includes('setAttribute("x1"') || html.includes("setAttribute('x1'");
  results.push({
    name: "js_has_setAttribute_updates",
    pass: js_has_setAttribute_updates,
    detail: js_has_setAttribute_updates
      ? "Found setAttribute-based bone updates (JS runtime)"
      : "Missing setAttribute-based bone updates",
  });
  if (js_has_setAttribute_updates) passCount++;

  // 6. js_loop_anim_uses_alternate: for looping animations (walk, run, idle, nod),
  //    the JS runtime should reverse direction on alternate cycles
  //    Check that loop animation HTML contains cycle-based direction reversal
  let loopAnimsUseAlternate = true;
  const hasAlternateLogic = /cycle.*direction|direction.*cycle|alternate/i.test(loopHtml);
  if (!hasAlternateLogic) {
    loopAnimsUseAlternate = false;
  }
  const js_loop_anim_uses_alternate = loopAnimsUseAlternate;
  results.push({
    name: "js_loop_anim_uses_alternate",
    pass: js_loop_anim_uses_alternate,
    detail: js_loop_anim_uses_alternate
      ? "Looping animations (walk) use alternate direction logic"
      : "Looping animations missing alternate direction logic (causes spider leg artifact)",
  });
  if (js_loop_anim_uses_alternate) passCount++;

  // 7. js_oneshot_uses_normal: for non-looping animations (wave, jump, sit, shrug, turn),
  //    the JS runtime should play forward only (normal direction)
  //    Check that one-shot animation HTML does NOT contain alternate logic
  let oneshotAnimsUseNormal = true;
  const hasOneshotAlternate = /loop[\s\S]*?alternate|alternate[\s\S]*?loop/i.test(html);
  // wave is one-shot, should not have alternate logic
  if (hasOneshotAlternate) {
    oneshotAnimsUseNormal = false;
  }
  const js_oneshot_uses_normal = oneshotAnimsUseNormal;
  results.push({
    name: "js_oneshot_uses_normal",
    pass: js_oneshot_uses_normal,
    detail: js_oneshot_uses_normal
      ? "One-shot animations (wave) use normal (forward-only) direction"
      : "One-shot animations incorrectly use alternate direction",
  });
  if (js_oneshot_uses_normal) passCount++;

  return {
    results,
    score: [passCount, totalChecks],
  };
}

// ============================================================================
// Level 4: Scene Pipeline
// ============================================================================

function testScenePipeline(): { results: CheckResult[]; score: [number, number] } {
  let sceneOutput: any;
  try {
    sceneOutput = quickAnimation("wave");
  } catch (e) {
    return {
      results: [
        {
          name: "scene_char_positioned",
          pass: false,
          detail: `Error calling quickAnimation: ${e}`,
        },
        {
          name: "scene_viewbox",
          pass: false,
          detail: "Skipped due to error",
        },
        {
          name: "scene_generates_ok",
          pass: false,
          detail: "Skipped due to error",
        },
      ],
      score: [0, 3],
    };
  }

  const html = sceneOutput.html;

  const results: CheckResult[] = [];
  let passCount = 0;
  const totalChecks = 3;

  // 1. scene_char_positioned: character group translate X > 50
  const charGroupMatch = html.match(
    /<g\s+id="default-character"\s+transform="translate\(([^,]+)/
  );
  let scene_char_positioned = false;
  let charX = "not found";
  if (charGroupMatch) {
    const x = parseFloat(charGroupMatch[1]);
    charX = x.toFixed(2);
    scene_char_positioned = x > 50;
  }
  results.push({
    name: "scene_char_positioned",
    pass: scene_char_positioned,
    detail: scene_char_positioned
      ? `Character X position (${charX}) > 50`
      : `Character X position (${charX}) <= 50`,
  });
  if (scene_char_positioned) passCount++;

  // 2. scene_viewbox: html contains viewBox="
  const scene_viewbox = html.includes('viewBox="');
  results.push({
    name: "scene_viewbox",
    pass: scene_viewbox,
    detail: scene_viewbox ? "Found viewBox attribute" : "Missing viewBox",
  });
  if (scene_viewbox) passCount++;

  // 3. scene_generates_ok: all 3 examples run without error
  let allExamplesOk = true;
  const exampleErrors: string[] = [];

  try {
    execSync(
      "bun run examples/basic-scene.ts > /tmp/s1.html 2>&1",
      { cwd: "/Users/swapnilsharma/Personal/stickmotion" }
    );
  } catch (e) {
    allExamplesOk = false;
    exampleErrors.push("basic-scene.ts failed");
  }

  try {
    execSync(
      "bun run examples/angry-walk.ts > /tmp/s2.html 2>&1",
      { cwd: "/Users/swapnilsharma/Personal/stickmotion" }
    );
  } catch (e) {
    allExamplesOk = false;
    exampleErrors.push("angry-walk.ts failed");
  }

  try {
    execSync(
      "bun run examples/multi-character.ts > /tmp/s3.html 2>&1",
      { cwd: "/Users/swapnilsharma/Personal/stickmotion" }
    );
  } catch (e) {
    allExamplesOk = false;
    exampleErrors.push("multi-character.ts failed");
  }

  const scene_generates_ok = allExamplesOk;
  results.push({
    name: "scene_generates_ok",
    pass: scene_generates_ok,
    detail: scene_generates_ok
      ? "All 3 examples execute successfully"
      : `Example failures: ${exampleErrors.join(", ")}`,
  });
  if (scene_generates_ok) passCount++;

  return {
    results,
    score: [passCount, totalChecks],
  };
}

// ============================================================================
// Level 5: Animation Simulation
// ============================================================================

/**
 * Build a map of descendants for each joint (all joints in its subtree)
 */
function buildDescendantMap(): Record<JointId, JointId[]> {
  const descendants: Record<JointId, JointId[]> = {};

  const allJoints: JointId[] = [
    "hip",
    "torso",
    "neck",
    "head",
    "l_shoulder",
    "l_elbow",
    "l_wrist",
    "r_shoulder",
    "r_elbow",
    "r_wrist",
    "l_hip",
    "l_knee",
    "l_ankle",
    "r_hip",
    "r_knee",
    "r_ankle",
  ];

  for (const joint of allJoints) {
    descendants[joint] = [];
  }

  const getDescendants = (joint: JointId): JointId[] => {
    const result: JointId[] = [];
    for (const candidate of allJoints) {
      if (candidate === joint) continue;
      let current: JointId | null = candidate;
      while (current !== null) {
        if (current === joint) {
          result.push(candidate);
          break;
        }
        current = JOINT_PARENT[current];
      }
    }
    return result;
  };

  for (const joint of allJoints) {
    descendants[joint] = getDescendants(joint);
  }

  return descendants;
}

/**
 * Apply rotation to descendants of a pivot joint
 */
function applyRotation(
  joints: Record<JointId, { x: number; y: number; angle: number }>,
  pivotJoint: JointId,
  angleDeg: number,
  descendants: JointId[]
): Partial<Record<JointId, { x: number; y: number }>> {
  const rad = (angleDeg * Math.PI) / 180;
  const pivot = joints[pivotJoint];
  const result: Partial<Record<JointId, { x: number; y: number }>> = {};

  for (const jId of descendants) {
    const j = joints[jId];
    const dx = j.x - pivot.x;
    const dy = j.y - pivot.y;
    result[jId] = {
      x: pivot.x + dx * Math.cos(rad) - dy * Math.sin(rad),
      y: pivot.y + dx * Math.sin(rad) + dy * Math.cos(rad),
    };
  }

  return result;
}

/**
 * Simulate a keyframe by applying rotations in parent-first order
 */
function simulateKeyframe(
  neutralPose: ResolvedPose,
  keyframeAngles: JointAngles,
  descendantMap: Record<JointId, JointId[]>
): Record<JointId, { x: number; y: number }> {
  // Clone neutral joint positions (without angle property for simulation)
  const simulated: Record<JointId, { x: number; y: number }> = {};
  for (const [joint, pos] of Object.entries(neutralPose.joints)) {
    simulated[joint as JointId] = { x: pos.x, y: pos.y };
  }

  // List of joints in parent-first order (roughly)
  const jointOrder: JointId[] = [
    "hip",
    "torso",
    "l_hip",
    "r_hip",
    "l_shoulder",
    "r_shoulder",
    "neck",
    "l_elbow",
    "r_elbow",
    "l_knee",
    "r_knee",
    "l_wrist",
    "r_wrist",
    "head",
    "l_ankle",
    "r_ankle",
  ];

  for (const joint of jointOrder) {
    const angle = keyframeAngles[joint];
    if (angle !== undefined && angle !== 0) {
      const descendants = descendantMap[joint];
      const rotated = applyRotation(simulated, joint, angle, descendants);
      for (const [jId, pos] of Object.entries(rotated)) {
        simulated[jId as JointId] = pos;
      }
    }
  }

  return simulated;
}

/**
 * Check if a simulated pose is anatomically plausible
 */
function checkAnimationPlausibility(
  simulated: Record<JointId, { x: number; y: number }>
): {
  legs_stay_down: boolean;
  legs_not_inverted: boolean;
  arms_not_behind_back: boolean;
  figure_not_collapsed: boolean;
  all_valid: boolean;
} {
  const l_ankle = simulated.l_ankle;
  const r_ankle = simulated.r_ankle;
  const l_knee = simulated.l_knee;
  const r_knee = simulated.r_knee;
  const l_wrist = simulated.l_wrist;
  const r_wrist = simulated.r_wrist;
  const head = simulated.head;
  const hip = simulated.hip;

  // Check 1: legs stay down (ankles below hip root)
  const legs_stay_down = l_ankle.y > hip.y && r_ankle.y > hip.y;

  // Check 2: legs not inverted (ankles below knees)
  const legs_not_inverted = l_ankle.y > l_knee.y && r_ankle.y > r_knee.y;

  // Check 3: arms not behind back
  const arms_not_behind_back = Math.abs(l_wrist.x) < 200 && Math.abs(r_wrist.x) < 200;

  // Check 4: figure not collapsed (bounding box height > 80px)
  const minY = Math.min(head.y, l_ankle.y, r_ankle.y);
  const maxY = Math.max(head.y, l_ankle.y, r_ankle.y);
  const height = maxY - minY;
  const figure_not_collapsed = height > 80;

  return {
    legs_stay_down,
    legs_not_inverted,
    arms_not_behind_back,
    figure_not_collapsed,
    all_valid:
      legs_stay_down &&
      legs_not_inverted &&
      arms_not_behind_back &&
      figure_not_collapsed,
  };
}

function testAnimationSimulation(): {
  results: CheckResult[];
  score: [number, number];
} {
  const results: CheckResult[] = [];
  let passCount = 0;
  const totalChecks = 5;

  const descendantMap = buildDescendantMap();
  const neutralPose = resolveFK({ x: 0, y: 0 }, {}, DEFAULT_SKELETON_CONFIG);

  // Test presets: walk, run, wave
  const presets = ["walk", "run", "wave"];
  const failureDetails: string[] = [];

  // 1. Test walk preset
  let walk_valid = true;
  const walkDef = ANIMATION_PRESETS.walk;
  for (const kf of walkDef.keyframes) {
    const simulated = simulateKeyframe(neutralPose, kf.angles, descendantMap);
    const checks = checkAnimationPlausibility(simulated);
    if (!checks.all_valid) {
      walk_valid = false;
      const failed = [];
      if (!checks.legs_stay_down) failed.push("legs_stay_down");
      if (!checks.legs_not_inverted) failed.push("legs_not_inverted");
      if (!checks.arms_not_behind_back) failed.push("arms_not_behind_back");
      if (!checks.figure_not_collapsed) failed.push("figure_not_collapsed");
      failureDetails.push(
        `walk@${kf.time}s: failed [${failed.join(", ")}]`
      );
    }
  }
  const anim_walk_all_keyframes_valid = walk_valid;
  results.push({
    name: "anim_walk_all_keyframes_valid",
    pass: anim_walk_all_keyframes_valid,
    detail: anim_walk_all_keyframes_valid
      ? "All walk keyframes pass simulation checks"
      : failureDetails.filter((d) => d.startsWith("walk")).join("; "),
  });
  if (anim_walk_all_keyframes_valid) passCount++;

  // 2. Test run preset
  let run_valid = true;
  const runDef = ANIMATION_PRESETS.run;
  for (const kf of runDef.keyframes) {
    const simulated = simulateKeyframe(neutralPose, kf.angles, descendantMap);
    const checks = checkAnimationPlausibility(simulated);
    if (!checks.all_valid) {
      run_valid = false;
      const failed = [];
      if (!checks.legs_stay_down) failed.push("legs_stay_down");
      if (!checks.legs_not_inverted) failed.push("legs_not_inverted");
      if (!checks.arms_not_behind_back) failed.push("arms_not_behind_back");
      if (!checks.figure_not_collapsed) failed.push("figure_not_collapsed");
      failureDetails.push(
        `run@${kf.time}s: failed [${failed.join(", ")}]`
      );
    }
  }
  const anim_run_all_keyframes_valid = run_valid;
  results.push({
    name: "anim_run_all_keyframes_valid",
    pass: anim_run_all_keyframes_valid,
    detail: anim_run_all_keyframes_valid
      ? "All run keyframes pass simulation checks"
      : failureDetails.filter((d) => d.startsWith("run")).join("; "),
  });
  if (anim_run_all_keyframes_valid) passCount++;

  // 3. Test wave preset
  let wave_valid = true;
  const waveDef = ANIMATION_PRESETS.wave;
  for (const kf of waveDef.keyframes) {
    const simulated = simulateKeyframe(neutralPose, kf.angles, descendantMap);
    const checks = checkAnimationPlausibility(simulated);
    if (!checks.all_valid) {
      wave_valid = false;
      const failed = [];
      if (!checks.legs_stay_down) failed.push("legs_stay_down");
      if (!checks.legs_not_inverted) failed.push("legs_not_inverted");
      if (!checks.arms_not_behind_back) failed.push("arms_not_behind_back");
      if (!checks.figure_not_collapsed) failed.push("figure_not_collapsed");
      failureDetails.push(
        `wave@${kf.time}s: failed [${failed.join(", ")}]`
      );
    }
  }
  const anim_wave_all_keyframes_valid = wave_valid;
  results.push({
    name: "anim_wave_all_keyframes_valid",
    pass: anim_wave_all_keyframes_valid,
    detail: anim_wave_all_keyframes_valid
      ? "All wave keyframes pass simulation checks"
      : failureDetails.filter((d) => d.startsWith("wave")).join("; "),
  });
  if (anim_wave_all_keyframes_valid) passCount++;

  // 4. Test walk with angry emotion
  let angry_walk_valid = true;
  const angryWalk = applyEmotionToAnimation(ANIMATION_PRESETS.walk, "angry");
  for (const kf of angryWalk.keyframes) {
    const simulated = simulateKeyframe(neutralPose, kf.angles, descendantMap);
    const checks = checkAnimationPlausibility(simulated);
    if (!checks.all_valid) {
      angry_walk_valid = false;
      const failed = [];
      if (!checks.legs_stay_down) failed.push("legs_stay_down");
      if (!checks.legs_not_inverted) failed.push("legs_not_inverted");
      if (!checks.arms_not_behind_back) failed.push("arms_not_behind_back");
      if (!checks.figure_not_collapsed) failed.push("figure_not_collapsed");
      failureDetails.push(
        `angry_walk@${kf.time}s: failed [${failed.join(", ")}]`
      );
    }
  }
  const anim_angry_walk_valid = angry_walk_valid;
  results.push({
    name: "anim_angry_walk_valid",
    pass: anim_angry_walk_valid,
    detail: anim_angry_walk_valid
      ? "Walk with angry emotion passes simulation checks"
      : failureDetails.filter((d) => d.startsWith("angry_walk")).join("; "),
  });
  if (anim_angry_walk_valid) passCount++;

  // 5. Test angle bounds (no single joint angle exceeds limits)
  let angles_valid = true;
  const angleFailures: string[] = [];
  for (const [presetName, preset] of Object.entries(ANIMATION_PRESETS)) {
    for (const kf of preset.keyframes) {
      for (const [joint, angle] of Object.entries(kf.angles)) {
        const jId = joint as JointId;
        const absAngle = Math.abs(angle as number);

        // Hips and shoulders: max ±60°
        if (
          (jId === "l_hip" ||
            jId === "r_hip" ||
            jId === "l_shoulder" ||
            jId === "r_shoulder") &&
          absAngle > 60
        ) {
          angles_valid = false;
          angleFailures.push(
            `${presetName}.${jId}@${kf.time}s: ${angle}° > 60°`
          );
        }

        // Elbows and knees: max ±90°
        if (
          (jId === "l_elbow" ||
            jId === "r_elbow" ||
            jId === "l_knee" ||
            jId === "r_knee") &&
          absAngle > 90
        ) {
          angles_valid = false;
          angleFailures.push(
            `${presetName}.${jId}@${kf.time}s: ${angle}° > 90°`
          );
        }
      }
    }
  }
  const anim_angle_bounds = angles_valid;
  results.push({
    name: "anim_angle_bounds",
    pass: anim_angle_bounds,
    detail: anim_angle_bounds
      ? "All joint angles within bounds (hips/shoulders ≤60°, elbows/knees ≤90°)"
      : `Out-of-bounds angles: ${angleFailures.slice(0, 3).join("; ")}${angleFailures.length > 3 ? "..." : ""}`,
  });
  if (anim_angle_bounds) passCount++;

  return {
    results,
    score: [passCount, totalChecks],
  };
}

// ============================================================================
// Main Verifier
// ============================================================================

function runVerifier(): VerifyResult {
  const allChecks: CheckResult[] = [];

  // Run all test levels
  const fkResults = testFKAnatomy();
  const svgResults = testSVGStructure();
  const cssResults = testJSRuntimeAnimation();
  const sceneResults = testScenePipeline();
  const animResults = testAnimationSimulation();

  allChecks.push(...fkResults.results);
  allChecks.push(...svgResults.results);
  allChecks.push(...cssResults.results);
  allChecks.push(...sceneResults.results);
  allChecks.push(...animResults.results);

  // Compute level results
  const fk: LevelResult = {
    pass: fkResults.score[0] === fkResults.score[1],
    score: `${fkResults.score[0]}/${fkResults.score[1]}`,
    failures: fkResults.results.filter((r) => !r.pass).map((r) => r.name),
  };

  const svg: LevelResult = {
    pass: svgResults.score[0] === svgResults.score[1],
    score: `${svgResults.score[0]}/${svgResults.score[1]}`,
    failures: svgResults.results.filter((r) => !r.pass).map((r) => r.name),
  };

  const css: LevelResult = {
    pass: cssResults.score[0] === cssResults.score[1],
    score: `${cssResults.score[0]}/${cssResults.score[1]}`,
    failures: cssResults.results.filter((r) => !r.pass).map((r) => r.name),
  };

  const scene: LevelResult = {
    pass: sceneResults.score[0] === sceneResults.score[1],
    score: `${sceneResults.score[0]}/${sceneResults.score[1]}`,
    failures: sceneResults.results.filter((r) => !r.pass).map((r) => r.name),
  };

  const anim: LevelResult = {
    pass: animResults.score[0] === animResults.score[1],
    score: `${animResults.score[0]}/${animResults.score[1]}`,
    failures: animResults.results.filter((r) => !r.pass).map((r) => r.name),
  };

  const totalPass =
    fkResults.score[0] +
    svgResults.score[0] +
    cssResults.score[0] +
    sceneResults.score[0] +
    animResults.score[0];
  const totalChecks =
    fkResults.score[1] +
    svgResults.score[1] +
    cssResults.score[1] +
    sceneResults.score[1] +
    animResults.score[1];

  const result: VerifyResult = {
    pass: fk.pass && svg.pass && css.pass && scene.pass && anim.pass,
    score: `${totalPass}/${totalChecks}`,
    levels: {
      fk,
      svg,
      css,
      scene,
      anim,
    },
    all_checks: allChecks,
  };

  return result;
}

// ============================================================================
// Output and Exit
// ============================================================================

const result = runVerifier();

console.log(JSON.stringify(result, null, 2));

process.exit(result.pass ? 0 : 1);
