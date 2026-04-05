/**
 * verify-figure.ts
 * Parses the SVG output and checks against goal criteria for a correct stick figure.
 * Exit 0 = pass, Exit 1 = fail (prints failures to stdout as JSON)
 */

import { readFileSync } from "fs";

const html = readFileSync("/tmp/basic-scene-check.html", "utf8");

interface Check {
  name: string;
  pass: boolean;
  detail: string;
}

const checks: Check[] = [];

// Extract all <line> elements
const lines = [...html.matchAll(/<line\s([^/]*?)\/>/g)];
const lineCount = lines.length;
checks.push({
  name: "line_count",
  pass: lineCount >= 8,
  detail: `Found ${lineCount} <line> elements (need ≥8)`,
});

// Extract line coords
const lineCoords = lines.map((m) => {
  const attrs = m[1];
  const x1 = parseFloat(attrs.match(/x1="([^"]+)"/)?.[1] ?? "0");
  const y1 = parseFloat(attrs.match(/y1="([^"]+)"/)?.[1] ?? "0");
  const x2 = parseFloat(attrs.match(/x2="([^"]+)"/)?.[1] ?? "0");
  const y2 = parseFloat(attrs.match(/y2="([^"]+)"/)?.[1] ?? "0");
  return { x1, y1, x2, y2 };
});

// Check horizontal spread (arms) — at least one line spanning >40px horizontally
const maxHSpan = Math.max(...lineCoords.map((l) => Math.abs(l.x2 - l.x1)));
checks.push({
  name: "arm_span",
  pass: maxHSpan >= 30,
  detail: `Max horizontal line span: ${maxHSpan.toFixed(1)}px (need ≥30)`,
});

// Check vertical spread (legs) — total figure height
const allY = lineCoords.flatMap((l) => [l.y1, l.y2]);
const figureHeight = allY.length > 0 ? Math.max(...allY) - Math.min(...allY) : 0;
checks.push({
  name: "figure_height",
  pass: figureHeight >= 100,
  detail: `Figure height: ${figureHeight.toFixed(1)}px (need ≥100)`,
});

// Check head circle exists
const circles = [...html.matchAll(/<circle\s([^/]*?)\/>/g)];
checks.push({
  name: "head_circle",
  pass: circles.length >= 1,
  detail: `Found ${circles.length} <circle> elements (need ≥1)`,
});

// Check figure is reasonably centered (not crammed into a corner)
const allX = lineCoords.flatMap((l) => [l.x1, l.x2]);
const minX = allX.length > 0 ? Math.min(...allX) : 0;
const maxX = allX.length > 0 ? Math.max(...allX) : 0;
const centerX = (minX + maxX) / 2;
checks.push({
  name: "centered",
  pass: centerX > 50 && centerX < 700,
  detail: `Figure center X: ${centerX.toFixed(1)} (need 50–700)`,
});

const failures = checks.filter((c) => !c.pass);
const result = {
  pass: failures.length === 0,
  score: `${checks.filter((c) => c.pass).length}/${checks.length}`,
  checks,
  failures,
};

console.log(JSON.stringify(result, null, 2));
process.exit(result.pass ? 0 : 1);
