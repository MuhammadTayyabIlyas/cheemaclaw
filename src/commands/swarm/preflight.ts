import os from "node:os";
import type { SwarmPreflightConfig } from "../../config/types.swarm.js";
import { callGateway } from "../../gateway/call.js";

export type PreflightResult = {
  ok: boolean;
  errors: string[];
};

/**
 * Run preflight safety checks before spawning swarm agents.
 * Checks system memory and gateway availability.
 */
export async function runSwarmPreflight(
  config: SwarmPreflightConfig | undefined,
  gatewayOpts?: { url?: string; token?: string },
): Promise<PreflightResult> {
  const errors: string[] = [];
  const maxMemPct = config?.maxMemoryPercent ?? 90;
  const requireGateway = config?.requireGateway ?? true;

  // Memory check
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedPct = Math.round(((totalMem - freeMem) / totalMem) * 100);
  if (usedPct > maxMemPct) {
    errors.push(`Memory usage ${usedPct}% exceeds limit ${maxMemPct}%`);
  }

  // Gateway health check
  if (requireGateway) {
    try {
      await callGateway({
        url: gatewayOpts?.url,
        token: gatewayOpts?.token,
        method: "health",
        params: {},
        timeoutMs: 5000,
      });
    } catch {
      errors.push("Gateway is not reachable");
    }
  }

  return { ok: errors.length === 0, errors };
}

/**
 * Get current system memory usage as a percentage.
 */
export function getMemoryUsagePercent(): number {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  return Math.round(((totalMem - freeMem) / totalMem) * 100);
}
