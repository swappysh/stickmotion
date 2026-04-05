import type { JointAngles, PoseKeyframe } from "../types/pose.js";
import type { SceneConfig, RenderedScene } from "../types/scene.js";
import type { CharacterConfig, SkeletonConfig } from "../types/character.js";
import type { AnimationDefinition, Timeline } from "../types/animation.js";
import { resolveFK, DEFAULT_SKELETON_CONFIG } from "../core/skeleton.js";
import { renderScene } from "../rendering/svg-scene.js";

/**
 * Builder for constructing poses joint-by-joint
 */
export class PoseBuilder {
  private angles: JointAngles = {};

  /**
   * Set a single joint angle
   */
  set(joint: keyof JointAngles, degrees: number): this {
    this.angles[joint] = degrees;
    return this;
  }

  /**
   * Add multiple joint angles
   */
  add(angles: JointAngles): this {
    this.angles = { ...this.angles, ...angles };
    return this;
  }

  /**
   * Build the joint angles object
   */
  build(): JointAngles {
    return { ...this.angles };
  }

  /**
   * Build a pose keyframe at the given time
   */
  buildKeyframe(time: number): PoseKeyframe {
    return {
      time,
      angles: this.build(),
    };
  }
}

/**
 * Render a scene from raw timelines + animation definitions
 * Resolves FK, composes SVG. Returns RenderedScene.
 *
 * @param sceneConfig Scene configuration (dimensions, background, duration)
 * @param characters Array of character configs with optional skeleton overrides
 * @param animationDefinitions Array of animation definitions
 * @param timelines Array of timelines mapping characters to animation instances
 * @returns RenderedScene with SVG, CSS, and HTML
 */
export function renderFromTimelines(
  sceneConfig: SceneConfig,
  characters: Array<{ config: CharacterConfig; skeletonConfig?: Partial<SkeletonConfig>; emotion?: string }>,
  animationDefinitions: AnimationDefinition[],
  timelines: Timeline[]
): RenderedScene {
  // Compute each character's neutral resolved pose using resolveFK with default angles
  const renderCharacters = characters.map((char) => {
    const skeletonConfig = {
      ...DEFAULT_SKELETON_CONFIG,
      ...char.skeletonConfig,
    };

    const resolvedPose = resolveFK({ x: 0, y: 0 }, {}, skeletonConfig);

    // Find animation instances for this character from timelines
    const timeline = timelines.find((t) => t.characterId === char.config.id);
    const animationInstances = timeline ? timeline.instances : [];

    return {
      config: char.config,
      resolvedPose,
      animationInstances,
      skeletonConfig,
      emotion: char.emotion,
    };
  });

  // Call renderScene with the resolved data
  return renderScene(sceneConfig, renderCharacters, animationDefinitions, timelines);
}
