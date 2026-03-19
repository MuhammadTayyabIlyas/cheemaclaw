import type { Command } from "commander";
import { theme } from "../../terminal/theme.js";
import { addGatewayClientOptions } from "../gateway-rpc.js";
import { formatHelpExamples } from "../help-format.js";
import { handleSwarmCliError } from "./shared.js";

export function registerSwarmStatusCommand(swarm: Command) {
  addGatewayClientOptions(
    swarm
      .command("status")
      .description("Show swarm status: gateway health, memory, configured roles and teams")
      .option("--json", "Output JSON", false)
      .addHelpText(
        "after",
        () =>
          `\n${theme.heading("Examples:")}\n${formatHelpExamples([
            ["openclaw swarm status", "Show swarm overview."],
            ["openclaw swarm status --json", "Machine-readable output."],
          ])}`,
      )
      .action(async (opts) => {
        try {
          const { swarmStatusCommand } = await import("../../commands/swarm/status.js");
          await swarmStatusCommand(opts);
        } catch (err) {
          handleSwarmCliError(err);
        }
      }),
  );
}
