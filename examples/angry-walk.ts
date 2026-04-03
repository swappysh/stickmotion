import { createScene } from "../src/index.js";
import type { SceneDescriptor } from "../src/index.js";

/**
 * Angry Walk Example
 * Creates a scene with a single character walking with an angry emotion
 * Demonstrates the L0 createScene API with SceneDescriptor
 */

const descriptor: SceneDescriptor = {
  scene: {
    width: 600,
    height: 400,
    background: "park",
    durationSeconds: 3,
  },
  characters: [
    {
      config: {
        id: "hero",
        skeleton: {},
        facingDirection: "right",
        position: { x: 300, y: 270 },
        scale: 1,
        fillColor: "#000000",
        strokeColor: "#000000",
      },
      emotion: "angry",
      actions: ["walk"],
    },
  ],
};

const result = createScene(descriptor);

process.stdout.write(result.html);
console.error("Generated angry-walk.html");
