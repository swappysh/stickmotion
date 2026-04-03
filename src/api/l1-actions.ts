import type { CharacterConfig } from "../types/character.js";
import type { EmotionName } from "../types/emotion.js";
import type { AnimationDefinition, Timeline } from "../types/animation.js";
import type { SceneConfig, RenderedScene, SceneDescriptor } from "../types/scene.js";
import { buildTimeline } from "../animation/sequencer.js";
import { renderFromTimelines } from "./l2-keyframes.js";

/**
 * In-memory session state for character registry
 */
const characterRegistry: Map<
  string,
  {
    config: CharacterConfig;
    actions: string[];
    emotion?: EmotionName;
  }
> = new Map();

/**
 * Builder class for constructing character actions and rendering
 */
export class CharacterBuilder {
  private characterId: string;
  private actions: string[] = [];
  private emotion?: EmotionName;

  constructor(characterId: string) {
    this.characterId = characterId;
  }

  /**
   * Add walk action
   */
  walk(options?: { emotion?: EmotionName }): this {
    this.actions.push("walk");
    if (options?.emotion) {
      this.emotion = options.emotion;
    }
    return this;
  }

  /**
   * Add run action
   */
  run(options?: { emotion?: EmotionName }): this {
    this.actions.push("run");
    if (options?.emotion) {
      this.emotion = options.emotion;
    }
    return this;
  }

  /**
   * Add wave action
   */
  wave(): this {
    this.actions.push("wave");
    return this;
  }

  /**
   * Add jump action
   */
  jump(): this {
    this.actions.push("jump");
    return this;
  }

  /**
   * Add sit action
   */
  sit(): this {
    this.actions.push("sit");
    return this;
  }

  /**
   * Add nod action
   */
  nod(): this {
    this.actions.push("nod");
    return this;
  }

  /**
   * Add shrug action
   */
  shrug(): this {
    this.actions.push("shrug");
    return this;
  }

  /**
   * Add idle action
   */
  idle(): this {
    this.actions.push("idle");
    return this;
  }

  /**
   * Set emotion for the character
   */
  withEmotion(emotion: EmotionName): this {
    this.emotion = emotion;
    return this;
  }

  /**
   * Render the character with specified scene config
   */
  render(sceneConfig?: Partial<SceneConfig>): RenderedScene {
    // Get or create character config from registry
    let characterConfig = characterRegistry.get(this.characterId)?.config;

    if (!characterConfig) {
      // Create default config if not in registry
      characterConfig = {
        id: this.characterId,
        skeleton: {},
        facingDirection: "right",
        position: { x: 100, y: 100 },
        scale: 1,
        fillColor: "#000000",
        strokeColor: "#000000",
      };
    }

    // Store in registry
    characterRegistry.set(this.characterId, {
      config: characterConfig,
      actions: this.actions,
      emotion: this.emotion,
    });

    // Build default scene config
    const defaultScene: SceneConfig = {
      width: 800,
      height: 600,
      background: "blank",
      durationSeconds: 5,
    };

    const finalSceneConfig: SceneConfig = {
      ...defaultScene,
      ...sceneConfig,
    };

    // Build timeline and get resolved animations
    const { timeline, resolvedAnimations } = buildTimeline(
      this.characterId,
      this.actions,
      this.emotion
    );

    // Render using l2-keyframes
    return renderFromTimelines(
      finalSceneConfig,
      [{ config: characterConfig }],
      resolvedAnimations,
      [timeline]
    );
  }
}

/**
 * Factory function to create or retrieve a character builder
 */
export function character(idOrConfig: string | CharacterConfig): CharacterBuilder {
  if (typeof idOrConfig === "string") {
    const builder = new CharacterBuilder(idOrConfig);

    // Check if character already in registry
    const existing = characterRegistry.get(idOrConfig);
    if (existing) {
      builder["actions"] = existing.actions;
      builder["emotion"] = existing.emotion;
    }

    return builder;
  } else {
    // Register the character config
    characterRegistry.set(idOrConfig.id, {
      config: idOrConfig,
      actions: [],
      emotion: undefined,
    });

    return new CharacterBuilder(idOrConfig.id);
  }
}

/**
 * Clear all session state
 */
export function clearCharacters(): void {
  characterRegistry.clear();
}
