import { describe, it, expect } from "vitest";
import { normalizeAngle, lerpAngleDeg } from "../src/rendering/js-animation.js";

describe("normalizeAngle", () => {
  it("keeps angles already in [-180, 180] unchanged", () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(90)).toBe(90);
    expect(normalizeAngle(-90)).toBe(-90);
    expect(normalizeAngle(180)).toBe(180);
    expect(normalizeAngle(-180)).toBe(-180);
  });

  it("wraps angles above 180 back into range", () => {
    expect(normalizeAngle(270)).toBe(-90);
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(450)).toBe(90);
    expect(normalizeAngle(720)).toBe(0);
  });

  it("wraps angles below -180 back into range", () => {
    expect(normalizeAngle(-270)).toBe(90);
    expect(normalizeAngle(-360)).toBeCloseTo(0);
    expect(normalizeAngle(-450)).toBe(-90);
  });

  it("handles large magnitude angles", () => {
    expect(normalizeAngle(1080)).toBeCloseTo(0);
    expect(normalizeAngle(-1080)).toBeCloseTo(0);
    expect(normalizeAngle(1000)).toBe(1000 - 3 * 360);
  });
});

describe("lerpAngleDeg", () => {
  it("returns start angle when t=0", () => {
    expect(lerpAngleDeg(0, 90, 0)).toBe(0);
    expect(lerpAngleDeg(-45, 45, 0)).toBe(-45);
  });

  it("returns end angle when t=1", () => {
    expect(lerpAngleDeg(0, 90, 1)).toBe(90);
    expect(lerpAngleDeg(-45, 45, 1)).toBe(45);
  });

  it("takes the shortest path across the 0/360 boundary", () => {
    const result = lerpAngleDeg(350, 10, 0.5);
    expect(result).toBe(0);
  });

  it("interpolates linearly at t=0.5 for simple angles", () => {
    expect(lerpAngleDeg(0, 90, 0.5)).toBe(45);
    expect(lerpAngleDeg(-90, 90, 0.5)).toBe(0);
  });

  it("handles full-circle wrap at midpoint", () => {
    const result = lerpAngleDeg(10, 350, 0.5);
    expect(result).toBe(0);
  });
});
