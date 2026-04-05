import type { CharacterConfig } from "./character.js";
import type { AnimationDefinition, Timeline } from "./animation.js";
import type { EmotionName } from "./emotion.js";

export type BackgroundPreset = "park" | "room" | "street" | "stage" | "blank";

export interface SceneConfig {
  width: number;
  height: number;
  background: BackgroundPreset;
  durationSeconds: number;
}

export interface SceneDescriptor {
  scene: SceneConfig;
  characters: Array<{
    config: CharacterConfig;
    emotion?: EmotionName;
    actions: string[]; // animation preset names
  }>;
  customAnimations?: AnimationDefinition[];
}

export interface RenderedScene {
  svg: string;
  css: string;
  /** Combined HTML document (svg + style tag) */
  html: string;
  /** Whether the HTML path uses JS animation (true) or CSS animation (false) */
  animatesInHtml: boolean;
}
