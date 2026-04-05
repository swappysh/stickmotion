import { describe, it, expect } from "vitest";
import { resolveFK, DEFAULT_SKELETON_CONFIG } from "../src/core/skeleton.js";
import type { Point2D, JointAngles } from "../src/types/index.js";

function makePose(angles: JointAngles = {}) {
  const root: Point2D = { x: 0, y: 0 };
  return resolveFK(root, angles, DEFAULT_SKELETON_CONFIG);
}

describe("resolveFK", () => {
  it("returns all expected joints", () => {
    const pose = makePose();
    const expectedJoints = [
      "hip", "torso", "neck", "head",
      "l_shoulder", "l_elbow", "l_wrist",
      "r_shoulder", "r_elbow", "r_wrist",
      "l_hip", "l_knee", "l_ankle",
      "r_hip", "r_knee", "r_ankle",
    ];
    for (const j of expectedJoints) {
      expect(pose.joints[j as keyof typeof pose.joints]).toBeDefined();
    }
  });

  it("places head above hip (negative Y in SVG space)", () => {
    const pose = makePose();
    expect(pose.joints.head.y).toBeLessThan(-80);
    expect(pose.joints.head.y).toBeLessThan(pose.joints.hip.y);
  });

  it("places legs below hip (positive Y in SVG space)", () => {
    const pose = makePose();
    expect(pose.joints.l_ankle.y).toBeGreaterThan(60);
    expect(pose.joints.r_ankle.y).toBeGreaterThan(60);
    expect(pose.joints.l_ankle.y).toBeGreaterThan(pose.joints.hip.y);
    expect(pose.joints.r_ankle.y).toBeGreaterThan(pose.joints.hip.y);
  });

  it("places torso extending upward from hip", () => {
    const pose = makePose();
    expect(pose.joints.torso.y).toBeLessThan(0);
    expect(pose.joints.torso.y).toBeLessThan(pose.joints.hip.y);
  });

  it("positions hips with reasonable lateral spread", () => {
    const pose = makePose();
    const spread = pose.joints.r_hip.x - pose.joints.l_hip.x;
    expect(spread).toBeGreaterThanOrEqual(10);
    expect(spread).toBeLessThanOrEqual(30);
  });

  it("places root hip at the given position", () => {
    const root: Point2D = { x: 100, y: 200 };
    const pose = resolveFK(root, {}, DEFAULT_SKELETON_CONFIG);
    expect(pose.joints.hip.x).toBe(100);
    expect(pose.joints.hip.y).toBe(200);
  });
});
