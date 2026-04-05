import { DEFAULT_SKELETON_CONFIG, resolveFK } from "../src/core/skeleton.js";
import { renderCharacter } from "../src/rendering/svg-character.js";
import { BONE_SPECS } from "../src/rendering/svg-character.js";
import type { CharacterConfig } from "../src/types/character.js";

interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

const config: CharacterConfig = {
  id: "test_char",
  skeleton: {},
  facingDirection: "right",
  position: { x: 100, y: 200 },
  scale: 1,
  fillColor: "#ffffff",
  strokeColor: "#000000",
};

const pose = resolveFK({ x: 0, y: 0 }, {}, DEFAULT_SKELETON_CONFIG);
const svg = renderCharacter(config, pose, [], DEFAULT_SKELETON_CONFIG);
const checks: Check[] = [];
const expectedBoneCount = BONE_SPECS.length;

const nestedJointGroups = svg.match(/<g id="test_char_(?!face_)[^"]+"[^>]*transform=/g) ?? [];
checks.push({
  name: "no_nested_joint_groups",
  pass: nestedJointGroups.length === 0,
  detail:
    nestedJointGroups.length === 0
      ? "No nested transform-based joint groups found"
      : `Found ${nestedJointGroups.length} nested transform-based joint groups`,
});

const lineTags = svg.match(/<line\b[^>]*>/g) ?? [];
checks.push({
  name: "has_bone_lines",
  pass: lineTags.length >= expectedBoneCount,
  detail: `Found ${lineTags.length} line elements`,
});

const boneIdLines = lineTags.filter((line) => /id="test_char_b_/.test(line));
checks.push({
  name: "stable_bone_ids",
  pass: boneIdLines.length >= expectedBoneCount,
  detail: `Found ${boneIdLines.length} line elements with stable bone IDs`,
});

const nonOriginAnchors = lineTags.filter((line) => {
  const x1 = Number(line.match(/x1="([^"]+)"/)?.[1] ?? 0);
  const y1 = Number(line.match(/y1="([^"]+)"/)?.[1] ?? 0);
  return x1 !== 0 || y1 !== 0;
});
checks.push({
  name: "flat_line_coordinates",
  pass: nonOriginAnchors.length >= 8,
  detail: `${nonOriginAnchors.length} line elements start away from the local origin`,
});

const failed = checks.filter((check) => !check.pass);

for (const check of checks) {
  console.log(`${check.pass ? "PASS" : "FAIL"} ${check.name}: ${check.detail}`);
}

if (failed.length > 0) {
  process.exit(1);
}
