import type { SceneDescriptor, RenderedScene, SceneConfig } from "../types/scene.js";
import type { EmotionName } from "../types/emotion.js";
import type { BackgroundPreset } from "../types/scene.js";
import { buildTimeline } from "../animation/sequencer.js";
import { renderFromTimelines } from "./l2-keyframes.js";

/**
 * Create a rendered scene from a scene descriptor
 * Processes the descriptor, builds timelines for each character, resolves FK, calls renderScene
 *
 * @param descriptor Scene descriptor with scene config and character data
 * @returns RenderedScene with SVG, CSS, and HTML
 */
export function createScene(descriptor: SceneDescriptor): RenderedScene {
  const { scene, characters, customAnimations } = descriptor;

  // Collect all animations and timelines
  const allAnimationDefinitions: Map<string, any> = new Map();
  const timelines: any[] = [];

  for (const characterData of characters) {
    const { config, emotion, actions } = characterData;

    // Build timeline for this character
    const { timeline, resolvedAnimations } = buildTimeline(
      config.id,
      actions,
      emotion,
      customAnimations
    );

    // Add resolved animations to map (deduplicate by name)
    for (const anim of resolvedAnimations) {
      allAnimationDefinitions.set(anim.name, anim);
    }

    timelines.push(timeline);
  }

  // Convert map to array
  const animationDefinitions = Array.from(allAnimationDefinitions.values());

  // Call renderFromTimelines
  return renderFromTimelines(
    scene,
    characters.map((c) => ({ config: c.config })),
    animationDefinitions,
    timelines
  );
}

/**
 * Quick animation helper - creates a single default character doing one action
 * with optional emotion
 *
 * @param action Animation preset name
 * @param emotion Optional emotion modifier
 * @param options Optional scene config overrides
 * @returns RenderedScene with SVG, CSS, and HTML
 */
export function quickAnimation(
  action: string,
  emotion?: EmotionName,
  options?: { width?: number; height?: number; background?: BackgroundPreset }
): RenderedScene {
  const sceneConfig: SceneConfig = {
    width: options?.width ?? 800,
    height: options?.height ?? 600,
    background: options?.background ?? "blank",
    durationSeconds: 5,
  };

  const descriptor: SceneDescriptor = {
    scene: sceneConfig,
    characters: [
      {
        config: {
          id: "default-character",
          skeleton: {},
          facingDirection: "right",
          position: { x: 400, y: 300 },
          scale: 1,
          fillColor: "#000000",
          strokeColor: "#000000",
        },
        emotion,
        actions: [action],
      },
    ],
  };

  return createScene(descriptor);
}
