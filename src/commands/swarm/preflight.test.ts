import { describe, expect, it, vi } from "vitest";
import { getMemoryUsagePercent, runSwarmPreflight } from "./preflight.js";

// Mock os module
vi.mock("node:os", () => ({
  default: {
    totalmem: () => 8_000_000_000,
    freemem: () => 2_000_000_000,
  },
}));

// Mock gateway call
vi.mock("../../gateway/call.js", () => ({
  callGateway: vi.fn(async () => ({ version: "1.0.0" })),
}));

describe("getMemoryUsagePercent", () => {
  it("returns the memory usage percentage", () => {
    const pct = getMemoryUsagePercent();
    // 6GB used / 8GB total = 75%
    expect(pct).toBe(75);
  });
});

describe("runSwarmPreflight", () => {
  it("passes when memory is below threshold and gateway is reachable", async () => {
    const result = await runSwarmPreflight({ maxMemoryPercent: 90, requireGateway: true });
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("fails when memory exceeds threshold", async () => {
    const result = await runSwarmPreflight({ maxMemoryPercent: 50, requireGateway: false });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatch(/Memory usage 75% exceeds limit 50%/);
  });

  it("fails when gateway is unreachable", async () => {
    const { callGateway } = await import("../../gateway/call.js");
    (callGateway as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("unreachable"));

    const result = await runSwarmPreflight({ maxMemoryPercent: 90, requireGateway: true });
    expect(result.ok).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toBe("Gateway is not reachable");
  });

  it("skips gateway check when requireGateway is false", async () => {
    const result = await runSwarmPreflight({ maxMemoryPercent: 90, requireGateway: false });
    expect(result.ok).toBe(true);
  });

  it("uses defaults when config is undefined", async () => {
    // default maxMemoryPercent=90 (75% < 90 = passes), requireGateway=true (mock returns ok)
    const result = await runSwarmPreflight(undefined);
    expect(result.ok).toBe(true);
  });
});
