import type { Command } from "commander";
import { theme } from "../../terminal/theme.js";
import { addGatewayClientOptions } from "../gateway-rpc.js";
import { formatHelpExamples } from "../help-format.js";
import { handleSwarmCliError } from "./shared.js";

export function registerSwarmTeamCommand(swarm: Command) {
  addGatewayClientOptions(
    swarm
      .command("team")
      .description("Run a named team preset or list available teams")
      .argument("[name]", "Team preset name to run")
      .option("--list", "List available team presets", false)
      .option("--wait", "Wait for all team members to complete", false)
      .option("--json", "Output JSON", false)
      .addHelpText(
        "after",
        () =>
          `\n${theme.heading("Examples:")}\n${formatHelpExamples([
            ["openclaw swarm team morning", "Run the morning team preset."],
            ["openclaw swarm team --list", "List all configured teams."],
            ["openclaw swarm team morning --wait --json", "Run team and wait for JSON results."],
          ])}`,
      )
      .action(async (name, opts) => {
        try {
          const { swarmTeamCommand } = await import("../../commands/swarm/team.js");
          await swarmTeamCommand(name, opts);
        } catch (err) {
          handleSwarmCliError(err);
        }
      }),
  );
}
