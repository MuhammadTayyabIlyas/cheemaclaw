import { z } from "zod";
import { AgentModelSchema } from "./zod-schema.agent-runtime.js";

const SwarmRoleSchema = z
  .object({
    model: AgentModelSchema.optional(),
    thinking: z.string().optional(),
    runTimeoutSeconds: z.number().int().min(0).optional(),
  })
  .strict();

const SwarmTeamMemberSchema = z
  .object({
    task: z.string(),
    role: z.string().optional(),
    model: z.string().optional(),
  })
  .strict();

const SwarmTeamPresetSchema = z
  .object({
    description: z.string().optional(),
    members: z.array(SwarmTeamMemberSchema).min(1),
  })
  .strict();

const SwarmPreflightSchema = z
  .object({
    maxMemoryPercent: z.number().int().min(1).max(100).optional(),
    requireGateway: z.boolean().optional(),
  })
  .strict();

export const SwarmSchema = z
  .object({
    roles: z.record(z.string(), SwarmRoleSchema).optional(),
    teams: z.record(z.string(), SwarmTeamPresetSchema).optional(),
    preflight: SwarmPreflightSchema.optional(),
  })
  .strict()
  .optional();
