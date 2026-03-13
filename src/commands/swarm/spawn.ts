import { callGatewayFromCli } from "../../cli/gateway-rpc.js";
import { readBestEffortConfig } from "../../config/config.js";
import { defaultRuntime } from "../../runtime.js";
import { theme } from "../../terminal/theme.js";
import { runSwarmPreflight } from "./preflight.js";
import { resolveModelForSpawn, resolveSwarmRole } from "./resolve-role.js";
import type { SwarmSpawnOpts } from "./types.js";

export async function swarmSpawnCommand(task: string, opts: SwarmSpawnOpts): Promise<void> {
  const cfg = await readBestEffortConfig();
  const swarmConfig = cfg?.agents?.defaults?.swarm;
  const subagentDefaults = cfg?.agents?.defaults?.subagents;

  // Preflight
  const preflight = await runSwarmPreflight(swarmConfig?.preflight, {
    url: opts.url,
    token: opts.token,
  });
  if (!preflight.ok) {
    for (const err of preflight.errors) {
      defaultRuntime.error(theme.error(`Preflight failed: ${err}`));
    }
    defaultRuntime.exit(1);
    return;
  }

  // Resolve model
  const subagentModel =
    typeof subagentDefaults?.model === "string"
      ? subagentDefaults.model
      : subagentDefaults?.model && typeof subagentDefaults.model === "object"
        ? subagentDefaults.model.primary
        : undefined;

  const model = resolveModelForSpawn({
    explicitModel: opts.model,
    role: opts.role,
    swarmConfig,
    subagentModel,
  });

  // Resolve thinking from role if applicable
  const roleResolved = opts.role ? resolveSwarmRole(swarmConfig, opts.role) : undefined;
  const thinking = roleResolved?.thinking ?? subagentDefaults?.thinking;

  const params: Record<string, unknown> = {
    message: task,
    ...(model && { model }),
    ...(thinking && { thinking }),
  };

  if (opts.role) {
    defaultRuntime.log(
      theme.muted(`Spawning with role ${theme.accent(opts.role)}${model ? ` → ${model}` : ""}`),
    );
  }

  const response = await callGatewayFromCli("agent", opts, params, {
    expectFinal: Boolean(opts.wait),
    progress: opts.json !== true,
  });

  if (opts.json) {
    defaultRuntime.log(JSON.stringify(response, null, 2));
    return;
  }

  if (opts.wait) {
    const result = response as Record<string, unknown> | undefined;
    const payloads = (result?.result as Record<string, unknown>)?.payloads as
      | Array<{ text?: string }>
      | undefined;
    if (payloads?.length) {
      for (const p of payloads) {
        if (p.text) {
          defaultRuntime.log(p.text);
        }
      }
    } else {
      const summary = result?.summary;
      defaultRuntime.log(
        typeof summary === "string" ? summary : "Agent completed (no reply text).",
      );
    }
  } else {
    defaultRuntime.log(theme.success("Agent spawned."));
  }
}
