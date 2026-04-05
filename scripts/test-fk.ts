import {
  resolveFK,
  DEFAULT_BONE_LENGTHS,
  DEFAULT_SKELETON_CONFIG,
} from "../src/core/skeleton.js";
import type { JointAngles } from "../src/types/pose.js";

const DEFAULT_ANGLES: JointAngles = {
  torso: -90,
  neck: 0,
  head: 0,
  l_shoulder: 270,
  r_shoulder: 90,
  l_elbow: 0,
  r_elbow: 0,
  l_hip: 90,
  r_hip: 90,
  l_knee: 0,
  r_knee: 0,
  l_wrist: 0,
  r_wrist: 0,
  l_ankle: 0,
  r_ankle: 0,
};

interface CheckResult {
  name: string;
  pass: boolean;
  detail: string;
}

interface TestOutput {
  pass: boolean;
  score: string;
  checks: CheckResult[];
  failures: string[];
  jointPositions: Record<string, { x: number; y: number }>;
}

const rootPosition = { x: 300, y: 300 };
const pose = resolveFK(rootPosition, DEFAULT_ANGLES, DEFAULT_SKELETON_CONFIG);
const joints = pose.joints;

const checks: CheckResult[] = [];
const failures: string[] = [];

// Helper function to format joint position for detail strings
const formatPos = (joint: string, pos: { x: number; y: number }): string => {
  return `${joint}.${pos === joints[joint as keyof typeof joints] ? (joints[joint as keyof typeof joints].x === pos.x ? "x" : "y") : "?"}=${pos.x.toFixed(0) || pos.y.toFixed(0)}`;
};

// 1. head_above_torso: head.y < torso.y
const check1 = {
  name: "head_above_torso",
  pass: joints.head.y < joints.torso.y,
  detail: `head.y=${joints.head.y.toFixed(1)} < torso.y=${joints.torso.y.toFixed(1)}`,
};
checks.push(check1);
if (!check1.pass) failures.push(check1.name);

// 2. neck_between: neck.y < torso.y AND neck.y > head.y
const check2 = {
  name: "neck_between",
  pass: joints.neck.y < joints.torso.y && joints.neck.y > joints.head.y,
  detail: `head.y=${joints.head.y.toFixed(1)} < neck.y=${joints.neck.y.toFixed(1)} < torso.y=${joints.torso.y.toFixed(1)}`,
};
checks.push(check2);
if (!check2.pass) failures.push(check2.name);

// 3. torso_above_hip: torso.y < hip.y (lower number = higher up in SVG)
const check3 = {
  name: "torso_above_hip",
  pass: joints.torso.y < joints.hip.y,
  detail: `torso.y=${joints.torso.y.toFixed(1)} < hip.y=${joints.hip.y.toFixed(1)}`,
};
checks.push(check3);
if (!check3.pass) failures.push(check3.name);

// 4. arms_spread: |l_wrist.x - r_wrist.x| >= 60
const armSpread = Math.abs(joints.l_wrist.x - joints.r_wrist.x);
const check4 = {
  name: "arms_spread",
  pass: armSpread >= 60,
  detail: `|${joints.l_wrist.x.toFixed(1)} - ${joints.r_wrist.x.toFixed(1)}| = ${armSpread.toFixed(1)} >= 60`,
};
checks.push(check4);
if (!check4.pass) failures.push(check4.name);

// 5. arms_below_head: (l_wrist.y + r_wrist.y)/2 > head.y
const avgArmY = (joints.l_wrist.y + joints.r_wrist.y) / 2;
const check5 = {
  name: "arms_below_head",
  pass: avgArmY > joints.head.y,
  detail: `avg_arm_y=${avgArmY.toFixed(1)} > head.y=${joints.head.y.toFixed(1)}`,
};
checks.push(check5);
if (!check5.pass) failures.push(check5.name);

// 6. legs_go_down: l_ankle.y > l_knee.y AND r_ankle.y > r_knee.y
const legsDown = joints.l_ankle.y > joints.l_knee.y && joints.r_ankle.y > joints.r_knee.y;
const check6 = {
  name: "legs_go_down",
  pass: legsDown,
  detail: `l: ${joints.l_ankle.y.toFixed(1)} > ${joints.l_knee.y.toFixed(1)}, r: ${joints.r_ankle.y.toFixed(1)} > ${joints.r_knee.y.toFixed(1)}`,
};
checks.push(check6);
if (!check6.pass) failures.push(check6.name);

// 7. legs_not_overlapping: |l_ankle.x - r_ankle.x| >= 15
const legSpread = Math.abs(joints.l_ankle.x - joints.r_ankle.x);
const check7 = {
  name: "legs_not_overlapping",
  pass: legSpread >= 15,
  detail: `|${joints.l_ankle.x.toFixed(1)} - ${joints.r_ankle.x.toFixed(1)}| = ${legSpread.toFixed(1)} >= 15`,
};
checks.push(check7);
if (!check7.pass) failures.push(check7.name);

// 8. figure_height: head.y <= root.y - 100
const check8 = {
  name: "figure_height",
  pass: joints.head.y <= rootPosition.y - 100,
  detail: `head.y=${joints.head.y.toFixed(1)} <= ${rootPosition.y - 100} (root.y - 100)`,
};
checks.push(check8);
if (!check8.pass) failures.push(check8.name);

// 9. shoulders_spread: |l_shoulder.x - r_shoulder.x| >= 20
const shoulderSpread = Math.abs(joints.l_shoulder.x - joints.r_shoulder.x);
const check9 = {
  name: "shoulders_spread",
  pass: shoulderSpread >= 20,
  detail: `|${joints.l_shoulder.x.toFixed(1)} - ${joints.r_shoulder.x.toFixed(1)}| = ${shoulderSpread.toFixed(1)} >= 20`,
};
checks.push(check9);
if (!check9.pass) failures.push(check9.name);

// 10. knees_spread: |l_knee.x - r_knee.x| >= 10
const kneeSpread = Math.abs(joints.l_knee.x - joints.r_knee.x);
const check10 = {
  name: "knees_spread",
  pass: kneeSpread >= 10,
  detail: `|${joints.l_knee.x.toFixed(1)} - ${joints.r_knee.x.toFixed(1)}| = ${kneeSpread.toFixed(1)} >= 10`,
};
checks.push(check10);
if (!check10.pass) failures.push(check10.name);

// Build joint positions output
const jointPositions: Record<string, { x: number; y: number }> = {};
for (const [jointId, joint] of Object.entries(joints)) {
  jointPositions[jointId] = { x: joint.x, y: joint.y };
}

// Calculate pass/fail and score
const passCount = checks.filter((c) => c.pass).length;
const totalCount = checks.length;
const pass = failures.length === 0;
const score = `${passCount}/${totalCount}`;

const result: TestOutput = {
  pass,
  score,
  checks,
  failures,
  jointPositions,
};

console.log(JSON.stringify(result, null, 2));
process.exit(pass ? 0 : 1);
