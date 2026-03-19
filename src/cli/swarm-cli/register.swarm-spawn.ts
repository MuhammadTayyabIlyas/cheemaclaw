import type { Command } from "commander";
import { theme } from "../../terminal/theme.js";
import { addGatewayClientOptions } from "../gateway-rpc.js";
import { formatHelpExamples } from "../help-format.js";
import { handleSwarmCliError } from "./shared.js";

export function registerSwarmSpawnCommand(swarm: Command) {
  addGatewayClientOptions(
    swarm
      .command("spawn")
      .description("Spawn a single agent with role-based model routing")
      .argument("<task>", "Task description for the agent")
      .option("--role <name>", "Role name to resolve model from swarm config")
      .option("--model <id>", "Direct model override (provider/model)")
      .option("--wait", "Wait for agent completion and print result", false)
      .option("--json", "Output JSON", false)
      .addHelpText(
        "after",
        () =>
          `\n${theme.heading("Examples:")}\n${formatHelpExamples([
            ['openclaw swarm spawn "Analyze logs"', "Spawn with default model."],
            [
              'openclaw swarm spawn "Research topic" --role research',
              "Spawn with role-based model.",
            ],
            [
              'openclaw swarm spawn "Write tests" --model anthropic/claude-sonnet-4-6',
              "Spawn with explicit model.",
            ],
            ['openclaw swarm spawn "Fix bug" --role fast --wait', "Wait for completion."],
          ])}`,
      )
      .action(async (task, opts) => {
        try {
          const { swarmSpawnCommand } = await import("../../commands/swarm/spawn.js");
          await swarmSpawnCommand(task, opts);
        } catch (err) {
          handleSwarmCliError(err);
        }
      }),
  );
}
