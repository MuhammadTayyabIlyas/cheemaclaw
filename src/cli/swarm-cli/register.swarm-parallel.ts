import type { Command } from "commander";
import { theme } from "../../terminal/theme.js";
import { addGatewayClientOptions } from "../gateway-rpc.js";
import { formatHelpExamples } from "../help-format.js";
import { handleSwarmCliError } from "./shared.js";

export function registerSwarmParallelCommand(swarm: Command) {
  addGatewayClientOptions(
    swarm
      .command("parallel")
      .description("Spawn multiple agents in parallel")
      .argument("<tasks...>", "Task descriptions (one per agent)")
      .option("--role <name>", "Role name applied to all agents")
      .option("--wait", "Wait for all agents to complete", false)
      .option("--json", "Output JSON", false)
      .addHelpText(
        "after",
        () =>
          `\n${theme.heading("Examples:")}\n${formatHelpExamples([
            [
              'openclaw swarm parallel "Task A" "Task B" "Task C"',
              "Spawn three agents in parallel.",
            ],
            [
              'openclaw swarm parallel "Fetch data" "Analyze logs" --role fast',
              "Use a shared role for all agents.",
            ],
            [
              'openclaw swarm parallel "Task 1" "Task 2" --wait --json',
              "Wait and get JSON results.",
            ],
          ])}`,
      )
      .action(async (tasks, opts) => {
        try {
          const { swarmParallelCommand } = await import("../../commands/swarm/parallel.js");
          await swarmParallelCommand(tasks, opts);
        } catch (err) {
          handleSwarmCliError(err);
        }
      }),
  );
}
