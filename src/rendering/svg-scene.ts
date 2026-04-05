import type { SceneConfig, RenderedScene } from "../types/scene.js";
import type { CharacterConfig, SkeletonConfig } from "../types/character.js";
import type { AnimationInstance, AnimationDefinition, Timeline } from "../types/animation.js";
import type { ResolvedPose } from "../types/pose.js";
import { renderBackground } from "./svg-background.js";
import { renderCharacter, BONE_SPECS } from "./svg-character.js";
import { FK_BUNDLE } from "../generated/fk-bundle.js";
import { precomputeAnimation, EASING_FUNCTIONS, generateAnimationScript } from "./js-animation.js";

export function renderScene(
  sceneConfig: SceneConfig,
  characters: Array<{
    config: CharacterConfig;
    resolvedPose: ResolvedPose;
    animationInstances: AnimationInstance[];
    skeletonConfig: SkeletonConfig;
    emotion?: string;
  }>,
  animationDefinitions: AnimationDefinition[],
  timelines: Timeline[]
): RenderedScene {
  const { width, height, background, durationSeconds } = sceneConfig;

  const characterElements = characters
    .map((char) =>
      renderCharacter(
        char.config,
        char.resolvedPose,
        char.animationInstances,
        char.skeletonConfig,
        char.emotion
      )
    )
    .join("\n  ");

  const backgroundElement = renderBackground(background, width, height);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  ${backgroundElement}
  ${characterElements}
</svg>`;

  const timelineMap = new Map<string, AnimationInstance[]>();
  for (const timeline of timelines) {
    timelineMap.set(timeline.characterId, timeline.instances);
  }

  const charAnimScripts = characters
    .map((char) => {
      const instances = timelineMap.get(char.config.id) || [];
      if (instances.length === 0) return "";

      const animDataBlocks = instances.map((instance) => {
        const def = animationDefinitions.find((d) => d.name === instance.animationName);
        if (!def) return "";

        const data = precomputeAnimation(def, {
          rootPosition: char.config.position,
          scale: char.config.scale,
          headRadius: char.skeletonConfig.headRadius,
          strokeWidth: char.skeletonConfig.strokeWidth,
          strokeColor: char.skeletonConfig.strokeColor,
        });

        const keyframesJson = JSON.stringify(data.keyframes);
        const easingName = def.easing || "linear";
        const easingFn = EASING_FUNCTIONS[easingName] ? easingName : "linear";

        return `{
  keyframes: ${keyframesJson},
  durationSeconds: ${data.durationSeconds},
  loop: ${data.loop},
  easing: "${easingFn}",
  delaySeconds: ${instance.delaySeconds},
  iterationCount: ${typeof instance.iterationCount === "number" ? instance.iterationCount : '"infinite"'},
  rootPosition: ${JSON.stringify(data.rootPosition)},
  scaledBoneLengths: ${JSON.stringify(data.scaledBoneLengths)},
  headRadius: ${data.headRadius},
  strokeWidth: ${data.strokeWidth},
  strokeColor: "${data.strokeColor}",
  blendDuration: ${data.blendDuration ?? 0.15},
}`;
      }).filter(Boolean).join(",\n");

      if (!animDataBlocks) return "";

      const boneSpecsJson = JSON.stringify(BONE_SPECS);
      return generateAnimationScript(char.config.id, animDataBlocks, boneSpecsJson, char.config.facingDirection);
    })
    .filter(Boolean)
    .join("\n");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>stickmotion</title>
</head>
<body style="margin:0;background:#fff;">
${svg}
<script>
${FK_BUNDLE}
</script>
<script>
${charAnimScripts}
</script>
</body>
</html>`;

  return {
    svg,
    css: "",
    html,
    animatesInHtml: true,
  };
}
