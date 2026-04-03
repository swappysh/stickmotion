import type { SceneConfig, RenderedScene } from "../types/scene.js";
import type { CharacterConfig, SkeletonConfig } from "../types/character.js";
import type { AnimationInstance, AnimationDefinition, Timeline } from "../types/animation.js";
import type { ResolvedPose } from "../types/pose.js";
import { renderBackground } from "./svg-background.js";
import { renderCharacter } from "./svg-character.js";
import { generateKeyframes, generateAnimationRule } from "./css-keyframes.js";

/**
 * Render a complete scene with background, characters, and animations
 * @param sceneConfig Scene configuration (dimensions, background, duration)
 * @param characters Array of character data (config, pose, animations, skeleton)
 * @param animationDefinitions Array of animation definitions
 * @param timelines Array of timelines mapping characters to animation instances
 * @returns RenderedScene object with SVG, CSS, and combined HTML
 */
export function renderScene(
  sceneConfig: SceneConfig,
  characters: Array<{
    config: CharacterConfig;
    resolvedPose: ResolvedPose;
    animationInstances: AnimationInstance[];
    skeletonConfig: SkeletonConfig;
  }>,
  animationDefinitions: AnimationDefinition[],
  timelines: Timeline[]
): RenderedScene {
  const { width, height, background, durationSeconds } = sceneConfig;

  // Build character SVG groups
  const characterElements = characters
    .map((char) =>
      renderCharacter(
        char.config,
        char.resolvedPose,
        char.animationInstances,
        char.skeletonConfig
      )
    )
    .join("\n  ");

  // Build background SVG
  const backgroundElement = renderBackground(background, width, height);

  // Generate all keyframes from animation definitions
  const keyframesBlocks = animationDefinitions
    .map((def) =>
      generateKeyframes(def.name, def.keyframes, def.durationSeconds, def.easing)
    )
    .join("\n\n");

  // Build timeline map: characterId -> animation instances
  const timelineMap = new Map<string, AnimationInstance[]>();
  for (const timeline of timelines) {
    timelineMap.set(timeline.characterId, timeline.instances);
  }

  // Generate animation rules for each character - per-joint targeting
  const animationRules = characters
    .map((char) => {
      const instances = timelineMap.get(char.config.id) || [];
      if (instances.length === 0) {
        return "";
      }

      // For each animation instance, generate per-joint animation rules
      const rules = instances.flatMap((instance) => {
        const def = animationDefinitions.find((d) => d.name === instance.animationName);
        if (!def) {
          return [];
        }

        // Get all joints affected by this animation
        const affectedJoints = new Set<string>();
        def.keyframes.forEach(kf => Object.keys(kf.angles).forEach(j => affectedJoints.add(j)));

        // Generate rules for each affected joint
        const duration = `${def.durationSeconds}s`;
        const delay = `${instance.delaySeconds}s`;
        const iterationCount = instance.iterationCount === "infinite" ? "infinite" : instance.iterationCount;
        const easing = def.easing || "linear";

        return Array.from(affectedJoints).map(jointId => {
          return `#${char.config.id}_${jointId} { animation: ${instance.animationName}_${jointId} ${duration} ${easing} ${delay} ${iterationCount} normal forwards; }`;
        });
      });

      return rules.join("\n");
    })
    .filter((rule) => rule.length > 0)
    .join("\n\n");

  // Combine all CSS
  const css = [keyframesBlocks, animationRules].filter((block) => block.length > 0).join("\n\n");

  // Build SVG document
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <style>${css}</style>
  ${backgroundElement}
  ${characterElements}
</svg>`;

  // Build HTML document
  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>stickmotion</title>
</head>
<body style="margin:0;background:#fff;">
${svg}
</body>
</html>`;

  return {
    svg,
    css,
    html,
  };
}
