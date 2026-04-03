import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { SceneDescriptor, RenderedScene } from "../types/scene.js";
import { createScene, quickAnimation } from "../api/l0-scene.js";

const SceneDescriptorSchema = z.object({
  scene: z.object({
    width: z.number(),
    height: z.number(),
    background: z.enum(["park", "room", "street", "stage", "blank"]),
    durationSeconds: z.number(),
  }),
  characters: z.array(
    z.object({
      config: z.object({
        id: z.string(),
        skeleton: z.record(z.any()).optional(),
        facingDirection: z.enum(["left", "right"]),
        position: z.object({ x: z.number(), y: z.number() }),
        scale: z.number(),
        fillColor: z.string(),
        strokeColor: z.string(),
      }),
      emotion: z.enum(["happy", "sad", "angry", "surprised", "neutral"]).optional(),
      actions: z.array(z.string()),
    })
  ),
  customAnimations: z
    .array(
      z.object({
        name: z.string(),
        durationSeconds: z.number(),
        loop: z.boolean(),
        keyframes: z.array(
          z.object({
            time: z.number(),
            angles: z.record(z.number()).optional(),
          })
        ),
        easing: z.string(),
      })
    )
    .optional(),
});

const QuickAnimationInputSchema = z.object({
  action: z.string(),
  emotion: z.enum(["happy", "sad", "angry", "surprised", "neutral"]).optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  background: z.enum(["park", "room", "street", "stage", "blank"]).optional(),
});

export function registerTools(server: McpServer): void {
  server.tool(
    "stickmotion_create_scene",
    "Create a rendered scene from a scene descriptor with characters and animations",
    {
      schema: SceneDescriptorSchema,
    },
    async (input: unknown) => {
      const descriptor = SceneDescriptorSchema.parse(input) as SceneDescriptor;
      const rendered: RenderedScene = createScene(descriptor);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ html: rendered.html, svg: rendered.svg }),
          },
        ],
      };
    }
  );

  server.tool(
    "stickmotion_quick_animation",
    "Create a quick animation with a single default character performing an action",
    {
      schema: QuickAnimationInputSchema,
    },
    async (input: unknown) => {
      const { action, emotion, width, height, background } =
        QuickAnimationInputSchema.parse(input);

      const rendered: RenderedScene = quickAnimation(action, emotion, {
        width,
        height,
        background,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ html: rendered.html }),
          },
        ],
      };
    }
  );
}
