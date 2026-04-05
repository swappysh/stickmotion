/**
 * verify-all.ts
 * Comprehensive verification script for stick figure scenes.
 * Parses SVG and runs 9 checks on the figure structure.
 *
 * Usage: bun run scripts/verify-all.ts /path/to/scene.html
 * Exit 0 = all checks pass, Exit 1 = any check fails
 */

import { readFileSync } from "fs";

const htmlPath = process.argv[2];
if (!htmlPath) {
  console.error("Usage: bun run scripts/verify-all.ts <html-file-path>");
  process.exit(1);
}

let html: string;
try {
  html = readFileSync(htmlPath, "utf8");
} catch (err) {
  console.error(`Failed to read file: ${htmlPath}`);
  process.exit(1);
}

interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

interface VerifyResult {
  pass: boolean;
  score: string;
  checks: Check[];
  failures: Check[];
}

const checks: Check[] = [];

// ============================================================================
// Parse SVG elements
// ============================================================================

// Extract all <line> elements with attributes
const lines = [...html.matchAll(/<line\s+([^>]*?)\/>/g)];
const lineCount = lines.length;

const lineCoords = lines.map((m) => {
  const attrs = m[1];
  const x1 = parseFloat(attrs.match(/x1="([^"]+)"/)?.[1] ?? "0");
  const y1 = parseFloat(attrs.match(/y1="([^"]+)"/)?.[1] ?? "0");
  const x2 = parseFloat(attrs.match(/x2="([^"]+)"/)?.[1] ?? "0");
  const y2 = parseFloat(attrs.match(/y2="([^"]+)"/)?.[1] ?? "0");
  return { x1, y1, x2, y2 };
});

// Extract all <circle> elements for head
const circles = [...html.matchAll(/<circle\s+([^>]*?)\/>/g)];
const circleAttrs = circles.map((m) => {
  const attrs = m[1];
  const cy = parseFloat(attrs.match(/cy="([^"]+)"/)?.[1] ?? "0");
  const r = parseFloat(attrs.match(/r="([^"]+)"/)?.[1] ?? "0");
  return { cy, r };
});

// ============================================================================
// Check 1: line_count — ≥10 <line> elements
// ============================================================================
checks.push({
  name: "line_count",
  pass: lineCount >= 10,
  detail: `Found ${lineCount} <line> elements (need ≥10)`,
});

// ============================================================================
// Check 2: circle_count — ≥1 <circle> (head)
// ============================================================================
checks.push({
  name: "circle_count",
  pass: circles.length >= 1,
  detail: `Found ${circles.length} <circle> elements (need ≥1 for head)`,
});

// ============================================================================
// Check 3: figure_height — total Y span of all line endpoints ≥120px
// ============================================================================
const allY = lineCoords.flatMap((l) => [l.y1, l.y2]);
const figureHeight =
  allY.length > 0 ? Math.max(...allY) - Math.min(...allY) : 0;
checks.push({
  name: "figure_height",
  pass: figureHeight >= 120,
  detail: `Total Y span: ${figureHeight.toFixed(1)}px (need ≥120)`,
});

// ============================================================================
// Check 4: arm_horizontal_span — at least one line with |x2-x1| ≥25px
// ============================================================================
const maxHSpan = Math.max(
  ...lineCoords.map((l) => Math.abs(l.x2 - l.x1)),
  0
);
checks.push({
  name: "arm_horizontal_span",
  pass: maxHSpan >= 25,
  detail: `Max horizontal span: ${maxHSpan.toFixed(1)}px (need ≥25)`,
});

// ============================================================================
// Check 5: leg_vertical_span — at least one line with |y2-y1| ≥30px and |x2-x1| <20px
// ============================================================================
const hasVerticalLine = lineCoords.some(
  (l) => Math.abs(l.y2 - l.y1) >= 30 && Math.abs(l.x2 - l.x1) < 20
);
const verticalLines = lineCoords.filter(
  (l) => Math.abs(l.y2 - l.y1) >= 30 && Math.abs(l.x2 - l.x1) < 20
);
const maxVSpan = Math.max(
  ...lineCoords.map((l) => Math.abs(l.y2 - l.y1)),
  0
);
checks.push({
  name: "leg_vertical_span",
  pass: hasVerticalLine,
  detail: `Found ${verticalLines.length} near-vertical line(s) with height ≥30px (max: ${maxVSpan.toFixed(1)}px)`,
});

// ============================================================================
// Check 6: two_legs — at least 2 distinct near-vertical lines with x-positions differing by ≥5px
// ============================================================================
const nearVerticalLines = lineCoords.filter(
  (l) => Math.abs(l.y2 - l.y1) > 20 && Math.abs(l.x2 - l.x1) < 15
);
let hasTwoLegs = false;
let legDetail = `Found ${nearVerticalLines.length} near-vertical line(s)`;

if (nearVerticalLines.length >= 2) {
  // Get x-center of each line
  const legXCenters = nearVerticalLines.map((l) => (l.x1 + l.x2) / 2);
  const maxXDiff = Math.max(
    ...legXCenters.map((x, i) => Math.max(...legXCenters.slice(i + 1).map((y) => Math.abs(x - y)))),
    0
  );
  hasTwoLegs = maxXDiff >= 5;
  legDetail += ` with max X-separation: ${maxXDiff.toFixed(1)}px (need ≥5)`;
}

checks.push({
  name: "two_legs",
  pass: hasTwoLegs,
  detail: legDetail,
});

// ============================================================================
// Check 7: arms_below_head — Y center of horizontal lines > head's cy
// ============================================================================
let armsBelow = false;
let armDetail = "No horizontal arm lines found";

const horizontalLines = lineCoords.filter((l) => Math.abs(l.x2 - l.x1) >= 25);
if (horizontalLines.length > 0 && circleAttrs.length > 0) {
  const headCy = circleAttrs[0].cy;
  const armYCenters = horizontalLines.map((l) => (l.y1 + l.y2) / 2);
  const avgArmY = armYCenters.reduce((a, b) => a + b, 0) / armYCenters.length;
  armsBelow = avgArmY > headCy;
  armDetail = `Avg arm Y: ${avgArmY.toFixed(1)}, Head cy: ${headCy.toFixed(1)}`;
} else if (circleAttrs.length === 0) {
  armDetail = "No circle (head) found for comparison";
}

checks.push({
  name: "arms_below_head",
  pass: armsBelow,
  detail: armDetail,
});

// ============================================================================
// Check 8: figure_width — total X span of all line endpoints ≥40px
// ============================================================================
const allX = lineCoords.flatMap((l) => [l.x1, l.x2]);
const figureWidth = allX.length > 0 ? Math.max(...allX) - Math.min(...allX) : 0;
checks.push({
  name: "figure_width",
  pass: figureWidth >= 40,
  detail: `Total X span: ${figureWidth.toFixed(1)}px (need ≥40)`,
});

// ============================================================================
// Check 9: reasonable_position — figure center X in [100–800], center Y in [50–600]
// ============================================================================
const minX = allX.length > 0 ? Math.min(...allX) : 0;
const maxX = allX.length > 0 ? Math.max(...allX) : 0;
const minY = allY.length > 0 ? Math.min(...allY) : 0;
const maxY = allY.length > 0 ? Math.max(...allY) : 0;
const centerX = (minX + maxX) / 2;
const centerY = (minY + maxY) / 2;

const inXRange = centerX >= 100 && centerX <= 800;
const inYRange = centerY >= 50 && centerY <= 600;

checks.push({
  name: "reasonable_position",
  pass: inXRange && inYRange,
  detail: `Figure center: (${centerX.toFixed(1)}, ${centerY.toFixed(1)}) — X in [100–800]? ${inXRange}, Y in [50–600]? ${inYRange}`,
});

// ============================================================================
// Generate result
// ============================================================================
const failures = checks.filter((c) => !c.pass);
const result: VerifyResult = {
  pass: failures.length === 0,
  score: `${checks.filter((c) => c.pass).length}/${checks.length}`,
  checks,
  failures,
};

console.log(JSON.stringify(result, null, 2));
process.exit(result.pass ? 0 : 1);
