import { describe, expect, it } from "vitest";
import type { SwarmConfig } from "../../config/types.swarm.js";
import { listSwarmRoles, resolveModelForSpawn, resolveSwarmRole } from "./resolve-role.js";

const testConfig: SwarmConfig = {
  roles: {
    research: { model: "google/gemini-2.5-pro", thinking: "medium" },
    implement: { model: "qwen/qwen3-max" },
    fast: { model: "google/gemini-2.5-flash" },
    structured: { model: { primary: "anthropic/claude-sonnet-4-6", fallbacks: ["openai/gpt-4o"] } },
  },
  teams: {
    morning: {
      description: "Morning briefing",
      members: [
        { task: "Check emails", role: "fast" },
        { task: "Summarize data", role: "research" },
      ],
    },
  },
};

describe("resolveSwarmRole", () => {
  it("resolves a known role", () => {
    const result = resolveSwarmRole(testConfig, "research");
    expect(result).toEqual({
      model: "google/gemini-2.5-pro",
      thinking: "medium",
      runTimeoutSeconds: undefined,
    });
  });

  it("resolves role with string model", () => {
    const result = resolveSwarmRole(testConfig, "implement");
    expect(result).toEqual({
      model: "qwen/qwen3-max",
      thinking: undefined,
      runTimeoutSeconds: undefined,
    });
  });

  it("resolves role with object model (primary)", () => {
    const result = resolveSwarmRole(testConfig, "structured");
    expect(result).toEqual({
      model: "anthropic/claude-sonnet-4-6",
      thinking: undefined,
      runTimeoutSeconds: undefined,
    });
  });

  it("returns undefined for unknown role", () => {
    expect(resolveSwarmRole(testConfig, "nonexistent")).toBeUndefined();
  });

  it("returns undefined when config is undefined", () => {
    expect(resolveSwarmRole(undefined, "research")).toBeUndefined();
  });

  it("returns undefined when roles is empty", () => {
    expect(resolveSwarmRole({}, "research")).toBeUndefined();
  });
});

describe("listSwarmRoles", () => {
  it("lists all role names sorted", () => {
    const roles = listSwarmRoles(testConfig);
    expect(roles).toEqual(["fast", "implement", "research", "structured"]);
  });

  it("returns empty array for undefined config", () => {
    expect(listSwarmRoles(undefined)).toEqual([]);
  });

  it("returns empty array when no roles defined", () => {
    expect(listSwarmRoles({})).toEqual([]);
  });
});

describe("resolveModelForSpawn", () => {
  it("explicit model takes highest priority", () => {
    const model = resolveModelForSpawn({
      explicitModel: "openai/gpt-4o",
      role: "research",
      swarmConfig: testConfig,
      subagentModel: "fallback/model",
    });
    expect(model).toBe("openai/gpt-4o");
  });

  it("role model takes priority over subagent default", () => {
    const model = resolveModelForSpawn({
      role: "research",
      swarmConfig: testConfig,
      subagentModel: "fallback/model",
    });
    expect(model).toBe("google/gemini-2.5-pro");
  });

  it("falls back to subagent default model", () => {
    const model = resolveModelForSpawn({
      subagentModel: "fallback/model",
    });
    expect(model).toBe("fallback/model");
  });

  it("returns undefined when nothing is configured", () => {
    const model = resolveModelForSpawn({});
    expect(model).toBeUndefined();
  });

  it("handles unknown role, falls back to subagent default", () => {
    const model = resolveModelForSpawn({
      role: "nonexistent",
      swarmConfig: testConfig,
      subagentModel: "fallback/model",
    });
    expect(model).toBe("fallback/model");
  });
});
