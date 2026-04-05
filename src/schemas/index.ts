import type { EmotionName } from "../types/emotion.js";
import type { JointId } from "../types/character.js";

import { JOINT_PARENT } from "../core/skeleton.js";

/**
 * Return all valid emotion names.
 */
export function listEmotions(): EmotionName[] {
  return ["happy", "sad", "angry", "surprised", "neutral"];
}

/**
 * Return all valid joint/position IDs in hierarchy order.
 */
export function listPositions(): JointId[] {
  return Object.keys(JOINT_PARENT) as JointId[];
}
