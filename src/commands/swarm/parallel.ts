import { callGatewayFromCli } from "../../cli/gateway-rpc.js";
import { readBestEffortConfig } from "../../config/config.js";
import { defaultRuntime } from "../../runtime.js";
import { colorize, isRich, theme } from "../../terminal/theme.js";
import { runSwarmPreflight } from "./preflight.js";
import { resolveModelForSpawn } from "./resolve-role.js";
import type { SwarmParallelOpts } from "./types.js";

type ParallelResult = {
  task: string;
  status: "ok" | "error";
  response?: unknown;
  error?: string;
};

export async function swarmParallelCommand(
  tasks: string[],
  opts: SwarmParallelOpts,
): Promise<void> {
  if (tasks.length === 0) {
    defaultRuntime.error(theme.error("No tasks provided."));
    defaultRuntime.exit(1);
    return;
  }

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

  const subagentModel =
    typeof subagentDefaults?.model === "string"
      ? subagentDefaults.model
      : subagentDefaults?.model && typeof subagentDefaults.model === "object"
        ? subagentDefaults.model.primary
        : undefined;

  const model = resolveModelForSpawn({
    role: opts.role,
    swarmConfig,
    subagentModel,
  });

  const rich = isRich();
  defaultRuntime.log(
    theme.muted(`Spawning ${colorize(rich, theme.accent, String(tasks.length))} parallel agents…`),
  );

  const promises = tasks.map(async (task): Promise<ParallelResult> => {
    try {
      const params: Record<string, unknown> = {
        message: task,
        ...(model && { model }),
      };
      const response = await callGatewayFromCli("agent", opts, params, {
        expectFinal: Boolean(opts.wait),
        progress: false,
      });
      return { task, status: "ok", response };
    } catch (err) {
      return { task, status: "error", error: err instanceof Error ? err.message : String(err) };
    }
  });

  const results = await Promise.all(promises);

  if (opts.json) {
    defaultRuntime.log(JSON.stringify(results, null, 2));
    return;
  }

  const succeeded = results.filter((r) => r.status === "ok").length;
  const failed = results.filter((r) => r.status === "error").length;

  for (const r of results) {
    const icon =
      r.status === "ok" ? colorize(rich, theme.success, "✓") : colorize(rich, theme.error, "✗");
    const taskLabel = r.task.length > 60 ? `${r.task.slice(0, 57)}…` : r.task;
    const detail = r.error ? ` — ${r.error}` : "";
    defaultRuntime.log(`  ${icon} ${taskLabel}${detail}`);
  }

  defaultRuntime.log("");
  defaultRuntime.log(
    `${colorize(rich, theme.success, `${succeeded} succeeded`)}${failed > 0 ? `, ${colorize(rich, theme.error, `${failed} failed`)}` : ""}`,
  );

  if (failed > 0) {
    defaultRuntime.exit(1);
  }
}
