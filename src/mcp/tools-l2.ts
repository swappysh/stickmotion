import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JointAngles, PoseKeyframe } from "../types/pose.js";
import type { AnimationDefinition } from "../types/animation.js";
import { PoseBuilder } from "../api/l2-keyframes.js";

const SetPoseInputSchema = z.object({
  characterId: z.string(),
  jointAngles: z.record(z.number()),
  timeSeconds: z.number(),
});

const CustomAnimationInputSchema = z.object({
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
});

// In-memory store for created animations
const customAnimations: Map<string, AnimationDefinition> = new Map();

export function registerTools(server: McpServer): void {
  server.tool(
    "stickmotion_set_pose",
    "Create a pose keyframe with specific joint angles",
    {
      schema: SetPoseInputSchema,
    },
    async (input: unknown) => {
      const { characterId, jointAngles, timeSeconds } = SetPoseInputSchema.parse(input);

      const builder = new PoseBuilder();
      builder.add(jointAngles as JointAngles);
      const keyframe: PoseKeyframe = builder.buildKeyframe(timeSeconds);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              keyframe,
            }),
          },
        ],
      };
    }
  );

  server.tool(
    "stickmotion_custom_animation",
    "Define a custom animation with keyframes",
    {
      schema: CustomAnimationInputSchema,
    },
    async (input: unknown) => {
      const parsed = CustomAnimationInputSchema.parse(input);

      const keyframes: PoseKeyframe[] = parsed.keyframes.map((kf: { time: number; angles?: Record<string, number> }) => ({
        time: kf.time,
        angles: kf.angles || {},
      }));

      const animationDef: AnimationDefinition = {
        name: parsed.name,
        durationSeconds: parsed.durationSeconds,
        loop: parsed.loop,
        keyframes,
        easing: parsed.easing as any,
      };

      customAnimations.set(parsed.name, animationDef);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              animationName: parsed.name,
            }),
          },
        ],
      };
    }
  );
}
