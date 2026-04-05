import { z } from "zod";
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

// ============================================================================
// Zod runtime validation schemas
// ============================================================================

const EMOTION_NAMES = listEmotions();
const ACTION_NAMES = ["walk", "run", "wave", "jump", "sit", "nod", "shrug", "idle"] as const;

export const EmotionSchema = z.enum(EMOTION_NAMES as [string, ...string[]]);
export const ActionSchema = z.enum(ACTION_NAMES);
export const PositionSchema = z.object({ x: z.number(), y: z.number() });

export const CharacterConfigSchema = z.object({
  id: z.string(),
  skeleton: z.object({}).passthrough().optional().default({}),
  facingDirection: z.enum(["left", "right"]),
  position: PositionSchema,
  scale: z.number(),
  fillColor: z.string(),
  strokeColor: z.string(),
});

export type Emotion = z.infer<typeof EmotionSchema>;
export type Action = z.infer<typeof ActionSchema>;
export type Position = z.infer<typeof PositionSchema>;
export type CharacterConfig = z.infer<typeof CharacterConfigSchema>;
