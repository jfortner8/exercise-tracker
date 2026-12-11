import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BenchmarkDef, BenchmarkResult, Workout } from "@et/core/types";

// An in-memory stand-in for the database.
const db = vi.hoisted(() => ({ benchmarks: [] as BenchmarkDef[], results: [] as BenchmarkResult[] }));
vi.mock("@/lib/db/repo", () => ({
  listBenchmarks: async () => db.benchmarks,
  saveBenchmark: async (_sub: string, b: BenchmarkDef) => void db.benchmarks.push(b),
  listResults: async (_sub: string, id: string) => db.results.filter((r) => r.benchmarkId === id),
  saveResult: async (_sub: string, r: BenchmarkResult) => void db.results.push(r),
  replaceResult: async (_sub: string, old: BenchmarkResult, next: BenchmarkResult) => {
    db.results = db.results.map((r) => (r === old ? next : r));
  },
}));
vi.mock("@/lib/leaderboard", () => ({ syncLeaderboard: async () => {} }));
vi.mock("./sync", () => ({ syncAfterChange: async () => {} }));

const { recordFromSplits } = await import("./benchmarks");

const run: Workout = {
  id: "W1",
  date: "2026-12-08",
  type: "run",
  title: "Long run",
  status: "completed",
  actual: { distanceM: 11000, splits: { unit: "km", sec: [310, 300, 300, 300, 300, 300, 300, 300, 300, 300, 290] } },
  createdAt: "",
  updatedAt: "",
};

describe("recordFromSplits", () => {
  beforeEach(() => {
    db.benchmarks = [];
    db.results = [];
  });

  it("tracks the benchmark and records the fastest stretch, linked to the workout", async () => {
    await recordFromSplits("u", run, ["run-5k", "run-10k"]);
    expect(db.benchmarks.map((b) => b.catalogKey).sort()).toEqual(["run-10k", "run-5k"]);
    const five = db.results.find((r) => r.benchmarkId === db.benchmarks.find((b) => b.catalogKey === "run-5k")!.id)!;
    expect(five).toMatchObject({ date: "2026-12-08", value: 1490, workoutId: "W1", notes: "From splits, km 7–11" });
    expect(db.results.find((r) => r.value === 2990)?.notes).toBe("From splits, km 2–11");
  });

  it("updates the result already linked to the workout instead of adding another", async () => {
    await recordFromSplits("u", run, ["run-5k"]);
    const faster = { ...run, actual: { ...run.actual!, splits: { unit: "km" as const, sec: [280, 280, 280, 280, 280] } } };
    await recordFromSplits("u", faster, ["run-5k"]);
    expect(db.benchmarks).toHaveLength(1);
    expect(db.results).toHaveLength(1);
    expect(db.results[0]).toMatchObject({ value: 1400, notes: "From splits, km 1–5" });
  });

  it("refuses a benchmark the splits don't cover", async () => {
    await expect(recordFromSplits("u", run, ["run-half"])).rejects.toThrow(/don't cover/);
    expect(db.results).toEqual([]);
  });
});
