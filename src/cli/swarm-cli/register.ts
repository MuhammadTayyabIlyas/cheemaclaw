import type { Command } from "commander";
import { formatDocsLink } from "../../terminal/links.js";
import { theme } from "../../terminal/theme.js";
import { registerSwarmParallelCommand } from "./register.swarm-parallel.js";
import { registerSwarmSpawnCommand } from "./register.swarm-spawn.js";
import { registerSwarmStatusCommand } from "./register.swarm-status.js";
import { registerSwarmTeamCommand } from "./register.swarm-team.js";

export function registerSwarmCli(program: Command) {
  const swarm = program
    .command("swarm")
    .description("Multi-agent swarm orchestration")
    .addHelpText(
      "after",
      () =>
        `\n${theme.muted("Docs:")} ${formatDocsLink("/cli/swarm", "docs.openclaw.ai/cli/swarm")}\n`,
    );

  registerSwarmStatusCommand(swarm);
  registerSwarmSpawnCommand(swarm);
  registerSwarmParallelCommand(swarm);
  registerSwarmTeamCommand(swarm);
}
