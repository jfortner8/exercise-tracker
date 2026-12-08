import { describe, expect, it } from "vitest";
import { currentStreak, streakLabel } from "./streak";
import type { Injury, Workout } from "./types";

const w = (date: string, status: Workout["status"], type: Workout["type"] = "run") => ({ date, status, type });
const none = new Set<string>();
const today = "2026-12-08";

describe("currentStreak", () => {
  it("counts workouts, rest days, results and injury days, each as 1", () => {
    const injury: Pick<Injury, "startDate" | "endDate" | "status"> = { startDate: "2026-12-04", endDate: "2026-12-05", status: "healed" };
    const ws = [w("2026-12-08", "completed"), w("2026-12-07", "planned", "rest"), w("2026-12-06", "partial"), w("2026-12-02", "completed")];
    // 8 run, 7 rest, 6 partial, 5 and 4 injured, 3 a result, 2 a run; 1 is empty and ends it.
    expect(currentStreak(ws, [injury], new Set(["2026-12-03"]), today, "2026-11-01")).toEqual({ days: 7, complete: true });
  });

  it("doesn't break on today before it's done", () => {
    const ws = [w("2026-12-08", "planned"), w("2026-12-07", "completed"), w("2026-12-06", "completed")];
    expect(currentStreak(ws, [], none, today, "2026-11-01").days).toBe(2);
  });

  it("breaks on a missed or skipped day", () => {
    expect(currentStreak([w("2026-12-08", "completed"), w("2026-12-07", "skipped"), w("2026-12-06", "completed")], [], none, today, "2026-11-01").days).toBe(1);
    expect(currentStreak([w("2026-12-07", "planned"), w("2026-12-06", "completed")], [], none, today, "2026-11-01").days).toBe(0);
  });

  it("an open injury keeps counting up to today", () => {
    const open = { startDate: "2026-12-06", status: "active" as const };
    expect(currentStreak([], [open], none, today, "2026-11-01").days).toBe(3);
  });

  it("says when it ran out of loaded days", () => {
    const ws = [w("2026-12-08", "completed"), w("2026-12-07", "completed")];
    expect(currentStreak(ws, [], none, today, "2026-12-07")).toEqual({ days: 2, complete: false });
  });

  it("labels", () => {
    expect(streakLabel(5)).toBe("5 day streak 🔥");
    expect(streakLabel(0)).toBe("No streak yet... Let's get back to it!");
  });
});
