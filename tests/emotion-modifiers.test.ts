import { describe, it, expect } from "vitest";
import { applyEmotionToAnimation } from "../src/animation/emotion-modifiers.js";
import type { AnimationDefinition } from "../src/types/animation.js";

function makeAnim(durationSeconds = 1.0): AnimationDefinition {
  return {
    name: "test",
    durationSeconds,
    loop: false,
    easing: "linear",
    keyframes: [
      { time: 0, angles: { torso: -90, l_shoulder: 270, r_shoulder: 90 } },
      { time: 0.5, angles: { torso: -80, l_shoulder: 260, r_shoulder: 100 } },
      { time: 1.0, angles: { torso: -90, l_shoulder: 270, r_shoulder: 90 } },
    ],
  };
}

describe("applyEmotionToAnimation", () => {
  it("happy speeds up the animation (speedMultiplier > 1)", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "happy");
    expect(result.durationSeconds).toBeGreaterThan(1.0);
    expect(result.durationSeconds).toBeCloseTo(1.2, 5);
  });

  it("happy adds positive torso offset (torso doesn't flip)", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "happy");
    for (const kf of result.keyframes) {
      const torsoAngle = kf.angles.torso as number;
      expect(torsoAngle).toBeLessThan(0);
    }
  });

  it("angry torso stays negative (doesn't flip to positive)", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "angry");
    for (const kf of result.keyframes) {
      const torsoAngle = kf.angles.torso as number;
      expect(torsoAngle).toBeLessThan(0);
    }
  });

  it("sad slows down the animation (speedMultiplier < 1)", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "sad");
    expect(result.durationSeconds).toBeCloseTo(0.7, 5);
    expect(result.durationSeconds).toBeLessThan(1.0);
  });

  it("neutral returns unchanged duration", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "neutral");
    expect(result.durationSeconds).toBe(1.0);
  });

  it("preserves keyframe count and structure", () => {
    const anim = makeAnim(1.0);
    const result = applyEmotionToAnimation(anim, "happy");
    expect(result.keyframes.length).toBe(anim.keyframes.length);
    expect(result.name).toBe(anim.name);
    expect(result.loop).toBe(anim.loop);
  });
});
