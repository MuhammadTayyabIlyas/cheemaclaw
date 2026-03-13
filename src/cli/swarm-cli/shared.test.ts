import { describe, expect, it, vi } from "vitest";

// Mock globals and runtime before importing shared
vi.mock("../../globals.js", () => ({
  danger: (msg: string) => msg,
}));

const mockExit = vi.fn();
const mockError = vi.fn();
const mockLog = vi.fn();

vi.mock("../../runtime.js", () => ({
  defaultRuntime: {
    log: (...args: unknown[]) => mockLog(...args),
    error: (...args: unknown[]) => mockError(...args),
    exit: (code: number) => {
      mockExit(code);
      throw new Error(`exit(${code})`);
    },
  },
}));

import { handleSwarmCliError, printSwarmJson } from "./shared.js";

describe("handleSwarmCliError", () => {
  it("logs error message and exits with code 1", () => {
    mockExit.mockClear();
    mockError.mockClear();

    expect(() => handleSwarmCliError(new Error("test error"))).toThrow("exit(1)");
    expect(mockError).toHaveBeenCalledWith("test error");
    expect(mockExit).toHaveBeenCalledWith(1);
  });

  it("handles non-Error objects", () => {
    mockExit.mockClear();
    mockError.mockClear();

    expect(() => handleSwarmCliError("string error")).toThrow("exit(1)");
    expect(mockError).toHaveBeenCalledWith("string error");
  });
});

describe("printSwarmJson", () => {
  it("prints formatted JSON", () => {
    mockLog.mockClear();

    printSwarmJson({ key: "value", count: 42 });
    expect(mockLog).toHaveBeenCalledWith(JSON.stringify({ key: "value", count: 42 }, null, 2));
  });

  it("handles arrays", () => {
    mockLog.mockClear();

    printSwarmJson([1, 2, 3]);
    expect(mockLog).toHaveBeenCalledWith(JSON.stringify([1, 2, 3], null, 2));
  });

  it("handles null", () => {
    mockLog.mockClear();

    printSwarmJson(null);
    expect(mockLog).toHaveBeenCalledWith("null");
  });
});
