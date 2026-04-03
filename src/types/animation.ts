import type { EasingFunction } from "./common.js";
import type { PoseKeyframe } from "./pose.js";

export interface AnimationDefinition {
  name: string;
  durationSeconds: number;
  loop: boolean;
  keyframes: PoseKeyframe[];
  easing: EasingFunction;
}

export interface AnimationInstance {
  animationName: string;
  delaySeconds: number;
  iterationCount: number | "infinite";
}

export interface Timeline {
  characterId: string;
  instances: AnimationInstance[];
}
