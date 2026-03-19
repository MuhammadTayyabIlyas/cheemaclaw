import { danger } from "../../globals.js";
import { defaultRuntime } from "../../runtime.js";

/**
 * Handle errors from swarm CLI commands.
 */
export function handleSwarmCliError(err: unknown): never {
  const message = err instanceof Error ? err.message : String(err);
  defaultRuntime.error(danger(message));
  return defaultRuntime.exit(1) as never;
}

/**
 * Print JSON output for swarm commands.
 */
export function printSwarmJson(value: unknown): void {
  defaultRuntime.log(JSON.stringify(value, null, 2));
}
