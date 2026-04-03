import type { EmotionName, FaceExpression } from "../types/emotion.js";

export const FACE_EXPRESSIONS: Record<EmotionName, FaceExpression> = {
  happy: {
    emotion: "happy",
    svgPaths: [
      // Left eye (open circle)
      "M -4 -2 Q -6 -4 -4 -6 Q -2 -4 -4 -2",
      // Right eye (open circle)
      "M 4 -2 Q 2 -4 4 -6 Q 6 -4 4 -2",
      // Curved up mouth (smile)
      "M -5 2 Q 0 5 5 2",
    ],
  },
  sad: {
    emotion: "sad",
    svgPaths: [
      // Left eye (closed/downcast)
      "M -4 -4 L -2 -2",
      // Right eye (closed/downcast)
      "M 4 -4 L 6 -2",
      // Curved down mouth (frown)
      "M -5 4 Q 0 1 5 4",
    ],
  },
  angry: {
    emotion: "angry",
    svgPaths: [
      // Left eyebrow (angled down-right)
      "M -6 -5 L -2 -3",
      // Right eyebrow (angled down-left)
      "M 6 -5 L 2 -3",
      // Left eye (small circle)
      "M -4 -1 L -2 -1",
      // Right eye (small circle)
      "M 4 -1 L 6 -1",
      // Flat mouth (straight line, slightly down)
      "M -5 3 L 5 3",
    ],
  },
  surprised: {
    emotion: "surprised",
    svgPaths: [
      // Left eye (wide open circle)
      "M -5 -3 Q -7 -5 -5 -7 Q -3 -5 -5 -3",
      // Right eye (wide open circle)
      "M 5 -3 Q 3 -5 5 -7 Q 7 -5 5 -3",
      // Open mouth O shape
      "M -2 2 Q -4 4 -2 6 Q 0 4 -2 2 M 0 2 Q -2 4 0 6 Q 2 4 0 2 M 2 2 Q 0 4 2 6 Q 4 4 2 2",
    ],
  },
  neutral: {
    emotion: "neutral",
    svgPaths: [
      // Left eye (dot)
      "M -4 -2 L -4 -2",
      // Right eye (dot)
      "M 4 -2 L 4 -2",
      // Flat mouth (straight line)
      "M -4 2 L 4 2",
    ],
  },
};

/**
 * Render a face expression as an SVG group
 * @param emotion The emotion to render
 * @param cx X coordinate of head center
 * @param cy Y coordinate of head center
 * @param radius Head radius
 * @returns SVG group string with face paths scaled to head circle
 */
export function renderFace(
  emotion: EmotionName,
  cx: number,
  cy: number,
  radius: number
): string {
  const expression = FACE_EXPRESSIONS[emotion];

  // Scale factor: assume paths are drawn for ~12px radius
  const scaleFactor = radius / 12;

  const pathElements = expression.svgPaths
    .map((pathData) => `<path d="${pathData}" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" />`)
    .join("\n    ");

  return `<g id="face_${emotion}" transform="translate(${cx}, ${cy}) scale(${scaleFactor})">
    ${pathElements}
  </g>`;
}
