import type { AgentModelConfig } from "./types.agents-shared.js";

export type SwarmRoleConfig = {
  /** Model selection for this role (provider/model). */
  model?: AgentModelConfig;
  /** Default thinking level for agents spawned with this role. */
  thinking?: string;
  /** Run timeout in seconds for agents spawned with this role. */
  runTimeoutSeconds?: number;
};

export type SwarmTeamMember = {
  /** Task description sent to the spawned agent. */
  task: string;
  /** Role name to resolve model from roles config. */
  role?: string;
  /** Direct model override (takes precedence over role). */
  model?: string;
};

export type SwarmTeamPreset = {
  /** Human-readable description of the team preset. */
  description?: string;
  /** Members (tasks + role assignments) to run. */
  members: SwarmTeamMember[];
};

export type SwarmPreflightConfig = {
  /** Block spawns when system memory usage exceeds this percent (default: 90). */
  maxMemoryPercent?: number;
  /** Require a running gateway before spawning (default: true). */
  requireGateway?: boolean;
};

export type SwarmConfig = {
  /** Named roles mapping to model/thinking presets. */
  roles?: Record<string, SwarmRoleConfig>;
  /** Named team presets for multi-agent workflows. */
  teams?: Record<string, SwarmTeamPreset>;
  /** Preflight safety checks before spawning agents. */
  preflight?: SwarmPreflightConfig;
};
