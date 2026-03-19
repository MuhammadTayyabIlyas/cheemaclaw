import type { SwarmConfig, SwarmRoleConfig } from "../../config/types.swarm.js";

export type ResolvedRole = {
  model?: string;
  thinking?: string;
  runTimeoutSeconds?: number;
};

/**
 * Resolve a role name to model/thinking settings from the swarm config.
 * Returns undefined if the role is not found.
 */
export function resolveSwarmRole(
  swarmConfig: SwarmConfig | undefined,
  roleName: string,
): ResolvedRole | undefined {
  const roleConfig = swarmConfig?.roles?.[roleName];
  if (!roleConfig) {
    return undefined;
  }
  return roleConfigToResolved(roleConfig);
}

/**
 * List all configured role names.
 */
export function listSwarmRoles(swarmConfig: SwarmConfig | undefined): string[] {
  if (!swarmConfig?.roles) {
    return [];
  }
  return Object.keys(swarmConfig.roles).toSorted();
}

/**
 * Resolve model string from either a direct --model flag, a --role lookup, or subagent defaults.
 * Priority: explicit model > role model > subagent default model.
 */
export function resolveModelForSpawn(params: {
  explicitModel?: string;
  role?: string;
  swarmConfig?: SwarmConfig;
  subagentModel?: string;
}): string | undefined {
  if (params.explicitModel) {
    return params.explicitModel;
  }
  if (params.role) {
    const resolved = resolveSwarmRole(params.swarmConfig, params.role);
    if (resolved?.model) {
      return resolved.model;
    }
  }
  return params.subagentModel;
}

function roleConfigToResolved(config: SwarmRoleConfig): ResolvedRole {
  const model =
    typeof config.model === "string"
      ? config.model
      : config.model && typeof config.model === "object" && "primary" in config.model
        ? config.model.primary
        : undefined;
  return {
    model,
    thinking: config.thinking,
    runTimeoutSeconds: config.runTimeoutSeconds,
  };
}
