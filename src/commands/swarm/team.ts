import { callGatewayFromCli } from "../../cli/gateway-rpc.js";
import { readBestEffortConfig } from "../../config/config.js";
import type { SwarmTeamPreset } from "../../config/types.swarm.js";
import { defaultRuntime } from "../../runtime.js";
import { colorize, isRich, theme } from "../../terminal/theme.js";
import { runSwarmPreflight } from "./preflight.js";
import { resolveModelForSpawn } from "./resolve-role.js";
import type { SwarmTeamOpts } from "./types.js";

export async function swarmTeamCommand(
  teamName: string | undefined,
  opts: SwarmTeamOpts,
): Promise<void> {
  const cfg = await readBestEffortConfig();
  const swarmConfig = cfg?.agents?.defaults?.swarm;
  const subagentDefaults = cfg?.agents?.defaults?.subagents;
  const teams = swarmConfig?.teams;

  // --list mode
  if (opts.list || !teamName) {
    if (!teams || Object.keys(teams).length === 0) {
      defaultRuntime.log(
        theme.muted("No teams configured. Add teams in agents.defaults.swarm.teams"),
      );
      return;
    }

    if (opts.json) {
      defaultRuntime.log(JSON.stringify(teams, null, 2));
      return;
    }

    const rich = isRich();
    defaultRuntime.log(theme.heading("Available Teams"));
    defaultRuntime.log("");
    for (const [name, team] of Object.entries(teams).toSorted(([a], [b]) => a.localeCompare(b))) {
      const desc = team.description ? ` — ${team.description}` : "";
      defaultRuntime.log(`  ${colorize(rich, theme.accent, name)}${desc}`);
      for (const member of team.members) {
        const roleLabel = member.role ? ` [${member.role}]` : "";
        const modelLabel = member.model ? ` (${member.model})` : "";
        defaultRuntime.log(`    • ${member.task}${roleLabel}${modelLabel}`);
      }
    }
    return;
  }

  // Run a specific team
  const team: SwarmTeamPreset | undefined = teams?.[teamName];
  if (!team) {
    const available = teams ? Object.keys(teams).toSorted().join(", ") : "none";
    defaultRuntime.error(theme.error(`Unknown team "${teamName}". Available: ${available}`));
    defaultRuntime.exit(1);
    return;
  }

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

  const rich = isRich();
  const desc = team.description ? ` — ${team.description}` : "";
  defaultRuntime.log(
    `Running team ${colorize(rich, theme.accent, teamName)}${desc} (${team.members.length} member${team.members.length === 1 ? "" : "s"})`,
  );

  type MemberResult = {
    task: string;
    role?: string;
    status: "ok" | "error";
    response?: unknown;
    error?: string;
  };

  const promises = team.members.map(async (member): Promise<MemberResult> => {
    const model = resolveModelForSpawn({
      explicitModel: member.model,
      role: member.role,
      swarmConfig,
      subagentModel,
    });

    try {
      const params: Record<string, unknown> = {
        message: member.task,
        ...(model && { model }),
      };
      const response = await callGatewayFromCli("agent", opts, params, {
        expectFinal: Boolean(opts.wait),
        progress: false,
      });
      return { task: member.task, role: member.role, status: "ok", response };
    } catch (err) {
      return {
        task: member.task,
        role: member.role,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  const results = await Promise.all(promises);

  if (opts.json) {
    defaultRuntime.log(JSON.stringify(results, null, 2));
    return;
  }

  for (const r of results) {
    const icon =
      r.status === "ok" ? colorize(rich, theme.success, "✓") : colorize(rich, theme.error, "✗");
    const taskLabel = r.task.length > 60 ? `${r.task.slice(0, 57)}…` : r.task;
    const roleLabel = r.role ? ` ${theme.muted(`[${r.role}]`)}` : "";
    const detail = r.error ? ` — ${r.error}` : "";
    defaultRuntime.log(`  ${icon} ${taskLabel}${roleLabel}${detail}`);
  }

  const succeeded = results.filter((r) => r.status === "ok").length;
  const failed = results.filter((r) => r.status === "error").length;
  defaultRuntime.log("");
  defaultRuntime.log(
    `${colorize(rich, theme.success, `${succeeded} succeeded`)}${failed > 0 ? `, ${colorize(rich, theme.error, `${failed} failed`)}` : ""}`,
  );

  if (failed > 0) {
    defaultRuntime.exit(1);
  }
}
