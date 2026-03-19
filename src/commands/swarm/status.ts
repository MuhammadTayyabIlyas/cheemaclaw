import { loadConfig, readBestEffortConfig } from "../../config/config.js";
import type { SwarmConfig } from "../../config/types.swarm.js";
import { callGateway } from "../../gateway/call.js";
import { defaultRuntime } from "../../runtime.js";
import { renderTable, getTerminalTableWidth, type TableColumn } from "../../terminal/table.js";
import { colorize, isRich, theme } from "../../terminal/theme.js";
import { getMemoryUsagePercent } from "./preflight.js";
import { listSwarmRoles } from "./resolve-role.js";
import type { SwarmCommonOpts } from "./types.js";

type SwarmStatusResult = {
  gateway: { reachable: boolean; version?: string };
  memory: { usedPercent: number };
  roles: string[];
  teams: string[];
};

export async function swarmStatusCommand(opts: SwarmCommonOpts): Promise<void> {
  const cfg = await readBestEffortConfig();
  const swarmConfig: SwarmConfig | undefined = cfg?.agents?.defaults?.swarm;

  const roles = listSwarmRoles(swarmConfig);
  const teams = swarmConfig?.teams ? Object.keys(swarmConfig.teams).toSorted() : [];
  const memPct = getMemoryUsagePercent();

  // Check gateway health
  let gatewayReachable = false;
  let gatewayVersion: string | undefined;
  try {
    const health = await callGateway<{ version?: string }>({
      url: opts.url,
      token: opts.token,
      method: "health",
      params: {},
      timeoutMs: 5000,
    });
    gatewayReachable = true;
    gatewayVersion = health?.version ? String(health.version) : undefined;
  } catch {
    gatewayReachable = false;
  }

  const result: SwarmStatusResult = {
    gateway: { reachable: gatewayReachable, version: gatewayVersion },
    memory: { usedPercent: memPct },
    roles,
    teams,
  };

  if (opts.json) {
    defaultRuntime.log(JSON.stringify(result, null, 2));
    return;
  }

  const rich = isRich();

  defaultRuntime.log(theme.heading("Swarm Status"));
  defaultRuntime.log("");

  // Gateway
  const gwStatus = gatewayReachable
    ? colorize(rich, theme.success, "reachable")
    : colorize(rich, theme.error, "unreachable");
  const gwLine = gatewayVersion ? `${gwStatus} (v${gatewayVersion})` : gwStatus;
  defaultRuntime.log(`  Gateway:  ${gwLine}`);

  // Memory
  const memColor = memPct > 90 ? theme.error : memPct > 75 ? theme.warn : theme.success;
  defaultRuntime.log(`  Memory:   ${colorize(rich, memColor, `${memPct}%`)}`);
  defaultRuntime.log("");

  // Roles
  if (roles.length > 0) {
    defaultRuntime.log(theme.heading("Configured Roles"));
    const cfg2 = loadConfig();
    const swarm = cfg2?.agents?.defaults?.swarm;
    const columns: TableColumn[] = [
      { key: "role", header: "Role", minWidth: 12 },
      { key: "model", header: "Model", flex: true },
      { key: "thinking", header: "Thinking", minWidth: 10 },
    ];
    const rows = roles.map((name) => {
      const role = swarm?.roles?.[name];
      const model =
        typeof role?.model === "string"
          ? role.model
          : role?.model && typeof role.model === "object" && "primary" in role.model
            ? (role.model.primary ?? "")
            : "";
      return { role: name, model, thinking: role?.thinking ?? "" };
    });
    defaultRuntime.log(
      renderTable({ columns, rows, width: getTerminalTableWidth(), border: "none" }),
    );
  } else {
    defaultRuntime.log(
      theme.muted("  No roles configured. Add roles in agents.defaults.swarm.roles"),
    );
  }

  defaultRuntime.log("");

  // Teams
  if (teams.length > 0) {
    defaultRuntime.log(theme.heading("Configured Teams"));
    for (const name of teams) {
      const team = swarmConfig?.teams?.[name];
      const desc = team?.description ? ` — ${team.description}` : "";
      const memberCount = team?.members?.length ?? 0;
      defaultRuntime.log(
        `  ${colorize(rich, theme.accent, name)}${desc} (${memberCount} member${memberCount === 1 ? "" : "s"})`,
      );
    }
  } else {
    defaultRuntime.log(
      theme.muted("  No teams configured. Add teams in agents.defaults.swarm.teams"),
    );
  }
}
