import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { CharacterConfig, SkeletonConfig } from "../types/character.js";
import type { SceneConfig, RenderedScene } from "../types/scene.js";
import type { EmotionName } from "../types/emotion.js";
import { character, clearCharacters } from "../api/l1-actions.js";

const CreateCharacterInputSchema = z.object({
  id: z.string(),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  emotion: z.enum(["happy", "sad", "angry", "surprised", "neutral"]).optional(),
  scale: z.number().optional(),
});

const AddActionInputSchema = z.object({
  characterId: z.string(),
  action: z.enum(["walk", "run", "wave", "jump", "sit", "nod", "shrug", "idle"]),
});

const RenderInputSchema = z.object({
  sceneConfig: z
    .object({
      width: z.number().optional(),
      height: z.number().optional(),
      background: z.enum(["park", "room", "street", "stage", "blank"]).optional(),
      durationSeconds: z.number().optional(),
    })
    .optional(),
});

// In-memory session state for characters
const sessionCharacters: Map<string, { config: CharacterConfig }> = new Map();

export function registerTools(server: McpServer): void {
  server.tool(
    "stickmotion_create_character",
    "Create a character in the session and store its configuration",
    {
      schema: CreateCharacterInputSchema,
    },
    async (input: unknown) => {
      const { id, position, emotion, scale } = CreateCharacterInputSchema.parse(input);

      const characterConfig: CharacterConfig = {
        id,
        skeleton: {},
        facingDirection: "right",
        position: position || { x: 100, y: 100 },
        scale: scale ?? 1,
        fillColor: "#000000",
        strokeColor: "#000000",
      };

      sessionCharacters.set(id, { config: characterConfig });

      // Initialize the character builder
      const builder = character(characterConfig);
      if (emotion) {
        builder.withEmotion(emotion as EmotionName);
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ characterId: id }),
          },
        ],
      };
    }
  );

  server.tool(
    "stickmotion_add_action",
    "Add an action to a character",
    {
      schema: AddActionInputSchema,
    },
    async (input: unknown) => {
      const { characterId, action } = AddActionInputSchema.parse(input);

      const builder = character(characterId);

      switch (action) {
        case "walk":
          builder.walk();
          break;
        case "run":
          builder.run();
          break;
        case "wave":
          builder.wave();
          break;
        case "jump":
          builder.jump();
          break;
        case "sit":
          builder.sit();
          break;
        case "nod":
          builder.nod();
          break;
        case "shrug":
          builder.shrug();
          break;
        case "idle":
          builder.idle();
          break;
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ ok: true }),
          },
        ],
      };
    }
  );

  server.tool(
    "stickmotion_render",
    "Render all created characters with animations",
    {
      schema: RenderInputSchema,
    },
    async (input: unknown) => {
      const { sceneConfig: sceneConfigInput } = RenderInputSchema.parse(input);

      const sceneConfig: Partial<SceneConfig> = {
        width: sceneConfigInput?.width,
        height: sceneConfigInput?.height,
        background: sceneConfigInput?.background,
        durationSeconds: sceneConfigInput?.durationSeconds,
      };

      // Get the first character in session
      const firstCharacterId = Array.from(sessionCharacters.keys())[0];

      if (!firstCharacterId) {
        throw new Error("No characters created in this session");
      }

      const builder = character(firstCharacterId);
      const rendered: RenderedScene = builder.render(sceneConfig);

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
