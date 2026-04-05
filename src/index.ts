// Types
export type {
  Point2D,
  Color,
  Direction,
  EasingFunction,
} from "./types/common.js";
export type { CharacterConfig, JointId, BoneLength, SkeletonConfig } from "./types/character.js";
export type { JointAngles, PoseKeyframe, ResolvedPose } from "./types/pose.js";
export type { AnimationDefinition, AnimationInstance, Timeline } from "./types/animation.js";
export type {
  EmotionName,
  FaceExpression,
  EmotionModifier,
} from "./types/emotion.js";
export type {
  SceneConfig,
  SceneDescriptor,
  RenderedScene,
  BackgroundPreset,
} from "./types/scene.js";

// Core
export {
  resolveFK,
  DEFAULT_BONE_LENGTHS,
  DEFAULT_SKELETON_CONFIG,
  JOINT_PARENT,
} from "./core/skeleton.js";

// Presets + emotion
export { ANIMATION_PRESETS } from "./animation/presets/index.js";
export { EMOTION_MODIFIERS, applyEmotionToAnimation } from "./animation/emotion-modifiers.js";
export { buildTimeline, easing } from "./animation/sequencer.js";
export { EASING } from "./animation/easing.js";

// Rendering
export { renderScene } from "./rendering/svg-scene.js";
export { renderCharacter } from "./rendering/svg-character.js";
export { renderFace, FACE_EXPRESSIONS } from "./rendering/svg-face.js";
export { renderBackground } from "./rendering/svg-background.js";
export { precomputeAnimation, generateAnimationScript } from "./rendering/js-animation.js";

// Schemas / introspection
export { listEmotions, listPositions } from "./schemas/index.js";
export { EmotionSchema, ActionSchema, PositionSchema, CharacterConfigSchema } from "./schemas/index.js";

// API tiers
export { PoseBuilder, renderFromTimelines } from "./api/l2-keyframes.js";
export { character, CharacterBuilder, clearCharacters } from "./api/l1-actions.js";
export { createScene, quickAnimation } from "./api/l0-scene.js";
