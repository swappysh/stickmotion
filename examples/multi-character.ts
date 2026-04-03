import { createScene } from "../src/index.js";
import type { SceneDescriptor } from "../src/index.js";

/**
 * Multi-Character Example
 * Creates a scene with two characters performing different actions and emotions
 * Demonstrates the L0 createScene API with multiple characters
 */

const descriptor: SceneDescriptor = {
  scene: {
    width: 700,
    height: 400,
    background: "room",
    durationSeconds: 5,
  },
  characters: [
    {
      config: {
        id: "alice",
        skeleton: {},
        facingDirection: "right",
        position: { x: 200, y: 270 },
        scale: 1,
        fillColor: "#000000",
        strokeColor: "#000000",
      },
      emotion: "happy",
      actions: ["walk", "wave"],
    },
    {
      config: {
        id: "bob",
        skeleton: {},
        facingDirection: "left",
        position: { x: 500, y: 270 },
        scale: 1,
        fillColor: "#333333",
        strokeColor: "#333333",
      },
      emotion: "sad",
      actions: ["idle", "shrug"],
    },
  ],
};

const result = createScene(descriptor);

process.stdout.write(result.html);
console.error("Generated multi-character.html");
