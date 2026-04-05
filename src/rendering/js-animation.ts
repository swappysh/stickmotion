import type { AnimationDefinition } from "../types/animation.js";
import type { JointId, BoneLength } from "../types/character.js";
import type { Point2D } from "../types/common.js";
import type { JointAngles } from "../types/pose.js";

// ============================================================================
// Types
// ============================================================================

export interface PrecomputedKeyframe {
  time: number;
  angles: JointAngles;
}

export interface CharAnimData {
  keyframes: PrecomputedKeyframe[];
  durationSeconds: number;
  loop: boolean;
  easing: (t: number) => number;
  rootPosition: Point2D;
  scaledBoneLengths: BoneLength;
  headRadius: number;
  strokeWidth: number;
  strokeColor: string;
  blendDuration?: number;
}

// ============================================================================
// Angle utilities
// ============================================================================

export function normalizeAngle(angle: number): number {
  let a = angle % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

export function lerpAngleDeg(a: number, b: number, t: number): number {
  const diff = normalizeAngle(b - a);
  return normalizeAngle(a + diff * t);
}

// ============================================================================
// Easing functions
// ============================================================================

export const EASING_FUNCTIONS: Record<string, (t: number) => number> = {
  linear: (t: number) => t,
  ease: (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return t * t * (3 - 2 * t);
  },
  "ease-in": (t: number) => t * t,
  "ease-out": (t: number) => {
    const s = 1 - t;
    return 1 - s * s;
  },
  "ease-in-out": (t: number) => {
    if (t < 0.5) return 2 * t * t;
    const s = 1 - t;
    return 1 - 2 * s * s;
  },
};

// ============================================================================
// Precompute animation
// ============================================================================

export function precomputeAnimation(
  def: AnimationDefinition,
  opts?: {
    rootPosition?: Point2D;
    scale?: number;
    boneLengths?: Partial<BoneLength>;
    headRadius?: number;
    strokeWidth?: number;
    strokeColor?: string;
    blendDuration?: number;
  }
): CharAnimData {
  const rootPosition = opts?.rootPosition ?? { x: 0, y: 0 };
  const scale = opts?.scale ?? 1;
  const headRadius = opts?.headRadius ?? 12.5;
  const strokeWidth = opts?.strokeWidth ?? 2;
  const strokeColor = opts?.strokeColor ?? "#000000";
  const blendDuration = opts?.blendDuration;

  const defaults: BoneLength = {
    head: 25,
    neck: 28,
    torso: 80,
    upperArm: 35,
    forearm: 30,
    hand: 15,
    thigh: 60,
    shin: 50,
    foot: 20,
  };

  const baseBoneLengths: BoneLength = { ...defaults, ...opts?.boneLengths };
  const scaledBoneLengths: BoneLength = {
    head: baseBoneLengths.head * scale,
    neck: baseBoneLengths.neck * scale,
    torso: baseBoneLengths.torso * scale,
    upperArm: baseBoneLengths.upperArm * scale,
    forearm: baseBoneLengths.forearm * scale,
    hand: baseBoneLengths.hand * scale,
    thigh: baseBoneLengths.thigh * scale,
    shin: baseBoneLengths.shin * scale,
    foot: baseBoneLengths.foot * scale,
  };

  const easingFn = resolveEasing(def.easing);

  const keyframes: PrecomputedKeyframe[] = def.keyframes.map((kf) => {
    const normalizedAngles: JointAngles = {};
    for (const [joint, angle] of Object.entries(kf.angles)) {
      normalizedAngles[joint as JointId] = normalizeAngle(angle);
    }
    return {
      time: kf.time,
      angles: normalizedAngles,
    };
  });

  return {
    keyframes,
    durationSeconds: def.durationSeconds,
    loop: def.loop,
    easing: easingFn,
    rootPosition,
    scaledBoneLengths,
    headRadius,
    strokeWidth,
    strokeColor,
    blendDuration,
  };
}

function resolveEasing(easing: string): (t: number) => number {
  if (easing in EASING_FUNCTIONS) {
    return EASING_FUNCTIONS[easing];
  }
  return EASING_FUNCTIONS.linear;
}

// ============================================================================
// Generate animation script (JS runtime for embedding in HTML)
// ============================================================================

export function generateAnimationScript(
  charId: string,
  animDataBlocks: string,
  boneSpecsJson: string,
  facingDirection: "left" | "right" = "right"
): string {
  const shouldMirror = facingDirection === "left";

  const mirrorJointsSnippet = shouldMirror ? `
    var LEFT_RIGHT_SWAP = {
      l_shoulder: "r_shoulder", r_shoulder: "l_shoulder",
      l_elbow: "r_elbow", r_elbow: "l_elbow",
      l_wrist: "r_wrist", r_wrist: "l_wrist",
      l_hip: "r_hip", r_hip: "l_hip",
      l_knee: "r_knee", r_knee: "l_knee",
      l_ankle: "r_ankle", r_ankle: "l_ankle",
    };
    var mirroredJoints = {};
    for (var jId in joints) {
      var j = joints[jId];
      var swapTarget = LEFT_RIGHT_SWAP[jId];
      var targetId = swapTarget || jId;
      mirroredJoints[targetId] = { x: -j.x, y: j.y, angle: j.angle };
    }
    joints = mirroredJoints;
` : "";

  return `
(function() {
  var charId = "${charId}";
  var anims = [${animDataBlocks}];

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return;

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionQuery.addEventListener("change", function(e) {
    if (e.matches) {
      paused = true;
    } else {
      paused = false;
      animStartTime = performance.now() - pauseOffset;
      lastTime = 0;
      requestAnimationFrame(frame);
    }
  });

  var lastTime = 0;
  var animStartTime = performance.now();
  var paused = false;
  var pauseOffset = 0;

  document.addEventListener("visibilitychange", function() {
    if (document.hidden) {
      paused = true;
      pauseOffset = performance.now() - animStartTime;
    } else {
      animStartTime = performance.now() - pauseOffset;
      paused = false;
      lastTime = 0;
      requestAnimationFrame(frame);
    }
  });

  function lerpAngle(a, b, t) {
    var diff = b - a;
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return a + diff * t;
  }

  function blendAngle(existing, newAngle, blendFactor) {
    if (existing === undefined) return newAngle;
    return lerpAngle(existing, newAngle, blendFactor);
  }

  function getAnglesAtTime(anims, elapsedMs) {
    var result = {};
    var jointWeights = {};
    var jointSums = {};
    for (var ai = 0; ai < anims.length; ai++) {
      var anim = anims[ai];
      var elapsed = (elapsedMs / 1000) - anim.delaySeconds;
      if (elapsed < 0) continue;
      var t = elapsed / anim.durationSeconds;
      if (anim.loop) {
        var cycle = Math.floor(t);
        t = t % 1;
        var direction = cycle % 2 === 0 ? 1 : -1;
        if (direction === -1) t = 1 - t;
      } else {
        t = Math.min(t, 1);
      }
      var kfs = anim.keyframes;
      if (kfs.length === 0) continue;
      if (kfs.length === 1) {
        for (var j in kfs[0].angles) {
          var angle = kfs[0].angles[j];
          var blendDur = anim.blendDuration || 0;
          var blendFactor = blendDur > 0 && elapsed < blendDur ? elapsed / blendDur : 1;
          jointSums[j] = blendAngle(jointSums[j], angle, blendFactor);
          jointWeights[j] = (jointWeights[j] || 0) + blendFactor;
        }
        continue;
      }
      var prev = kfs[0], next = kfs[kfs.length - 1];
      for (var i = 0; i < kfs.length - 1; i++) {
        if (t >= kfs[i].time / anim.durationSeconds && t <= kfs[i + 1].time / anim.durationSeconds) {
          prev = kfs[i];
          next = kfs[i + 1];
          break;
        }
      }
      var range = (next.time - prev.time) / anim.durationSeconds;
      var localT = range > 0 ? (t - prev.time / anim.durationSeconds) / range : 0;
      localT = Math.max(0, Math.min(1, localT));
      var blendDur = anim.blendDuration || 0;
      var blendFactor = blendDur > 0 && elapsed < blendDur ? elapsed / blendDur : 1;
      for (var j in prev.angles) {
        if (next.angles[j] !== undefined) {
          var angle = lerpAngle(prev.angles[j], next.angles[j], localT);
          jointSums[j] = blendAngle(jointSums[j], angle, blendFactor);
          jointWeights[j] = (jointWeights[j] || 0) + blendFactor;
        } else {
          jointSums[j] = blendAngle(jointSums[j], prev.angles[j], blendFactor);
          jointWeights[j] = (jointWeights[j] || 0) + blendFactor;
        }
      }
    }
    for (var j in jointSums) {
      result[j] = jointSums[j];
    }
    return result;
  }

  function frame(now) {
    if (paused || document.hidden) { requestAnimationFrame(frame); return; }
    var elapsed = now - animStartTime;
    var delta = lastTime > 0 ? Math.min(now - lastTime, 100) : 16;
    lastTime = now;

    var angles = getAnglesAtTime(anims, elapsed);
    var svgEl = document.querySelector("svg");
    if (!svgEl) return;

    var config = { boneLengths: anims[0].scaledBoneLengths, headRadius: anims[0].headRadius, strokeWidth: anims[0].strokeWidth, strokeColor: anims[0].strokeColor };
    var pose = FK.resolveFK({ x: 0, y: 0 }, angles, config);
    var joints = pose.joints;
    if (!joints || !joints.l_hip || !joints.torso) { console.error('[FK] resolveFK returned unexpected shape:', typeof pose, Object.keys(pose)); return; }
${mirrorJointsSnippet}
    var boneSpecs = ${boneSpecsJson};
    var _firstBoneLogged = false;
    for (var i = 0; i < boneSpecs.length; i++) {
      var spec = boneSpecs[i];
      var lineEl = svgEl.querySelector("#" + charId + "_" + spec.id);
      if (!lineEl) continue;
      var p = joints[spec.parent];
      var c = joints[spec.child];
      if (p && c) {
        if (!_firstBoneLogged) { console.log('[SETATTR] bone:', spec.id, 'x1:', p.x.toFixed(1), 'y1:', p.y.toFixed(1), 'x2:', c.x.toFixed(1), 'y2:', c.y.toFixed(1)); _firstBoneLogged = true; }
        lineEl.setAttribute("x1", p.x);
        lineEl.setAttribute("y1", p.y);
        lineEl.setAttribute("x2", c.x);
        lineEl.setAttribute("y2", c.y);
      }
    }

    var headEl = svgEl.querySelector("#" + charId + "_head");
    if (headEl && joints.head) {
      headEl.setAttribute("cx", joints.head.x);
      headEl.setAttribute("cy", joints.head.y);
    }

    var allDone = anims.every(function(a) { return !a.loop && elapsed / 1000 >= a.durationSeconds + a.delaySeconds; });
    if (!allDone) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();`;
}
