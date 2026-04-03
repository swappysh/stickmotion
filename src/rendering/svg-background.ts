import type { BackgroundPreset } from "../types/scene.js";

/**
 * Render background elements for a given preset
 * @param preset Background preset name
 * @param width SVG canvas width
 * @param height SVG canvas height
 * @returns SVG elements string (without outer <svg> wrapper)
 */
export function renderBackground(
  preset: BackgroundPreset,
  width: number,
  height: number
): string {
  switch (preset) {
    case "blank":
      return `<rect width="${width}" height="${height}" fill="white" />`;

    case "park":
      return `
  <!-- Sky -->
  <rect width="${width}" height="${height * 0.6}" fill="#87ceeb" />
  <!-- Ground -->
  <rect y="${height * 0.6}" width="${width}" height="${height * 0.4}" fill="#90ee90" />
  <!-- Simple tree -->
  <g id="tree">
    <!-- Trunk -->
    <rect x="${width * 0.15}" y="${height * 0.45}" width="20" height="${height * 0.2}" fill="#8b4513" />
    <!-- Canopy (circle) -->
    <circle cx="${width * 0.25}" cy="${height * 0.45}" r="40" fill="#228b22" />
  </g>`;

    case "room":
      return `
  <!-- Walls -->
  <rect width="${width}" height="${height}" fill="#f5deb3" />
  <!-- Right wall shadow -->
  <rect x="${width * 0.8}" y="0" width="${width * 0.2}" height="${height}" fill="#ead9b0" />
  <!-- Floor line -->
  <line x1="0" y1="${height * 0.75}" x2="${width}" y2="${height * 0.75}" stroke="#8b7355" stroke-width="2" />
  <!-- Wood floor pattern (horizontal lines) -->
  <line x1="0" y1="${height * 0.8}" x2="${width}" y2="${height * 0.8}" stroke="#a0826d" stroke-width="1" opacity="0.5" />
  <line x1="0" y1="${height * 0.85}" x2="${width}" y2="${height * 0.85}" stroke="#a0826d" stroke-width="1" opacity="0.5" />`;

    case "street":
      return `
  <!-- Sky -->
  <rect width="${width}" height="${height * 0.6}" fill="#e0f6ff" />
  <!-- Road -->
  <rect y="${height * 0.6}" width="${width}" height="${height * 0.25}" fill="#666666" />
  <!-- Road center line -->
  <line x1="0" y1="${height * 0.725}" x2="${width}" y2="${height * 0.725}" stroke="#ffff00" stroke-width="2" stroke-dasharray="20,10" />
  <!-- Sidewalk -->
  <rect y="${height * 0.85}" width="${width}" height="${height * 0.15}" fill="#cccccc" />
  <!-- Building silhouette (right side) -->
  <polygon points="${width},${height * 0.4} ${width},${height * 0.6} ${width * 0.7},${height * 0.6}" fill="#555555" />`;

    case "stage":
      return `
  <!-- Dark background -->
  <rect width="${width}" height="${height}" fill="#1a1a1a" />
  <!-- Stage floor -->
  <rect y="${height * 0.7}" width="${width}" height="${height * 0.3}" fill="#2d2d2d" />
  <!-- Spotlight (gradient circle) -->
  <defs>
    <radialGradient id="spotlight" cx="50%" cy="30%">
      <stop offset="0%" style="stop-color:#ffff99;stop-opacity:0.8" />
      <stop offset="70%" style="stop-color:#ffff99;stop-opacity:0.2" />
      <stop offset="100%" style="stop-color:#ffff99;stop-opacity:0" />
    </radialGradient>
  </defs>
  <ellipse cx="${width * 0.5}" cy="${height * 0.4}" rx="${width * 0.4}" ry="${height * 0.5}" fill="url(#spotlight)" />`;

    default:
      return `<rect width="${width}" height="${height}" fill="white" />`;
  }
}
