import { describe, expect, it } from "vitest";
import { copyOf } from "./copy-workout";
import type { Workout } from "./types";

const old: Workout = {
  id: "a",
  date: "2026-11-02",
  type: "run",
  title: "Tempo run",
  location: "Track",
  status: "completed",
  planned: { durationSec: 2700 },
  actual: { durationSec: 3000, distanceM: 8000, avgHeartRate: 150 },
  rpe: 7,
  notes: "felt good",
  injuryId: "i1",
  painLevel: 2,
  originalDate: "2026-11-01",
  seriesId: "s",
  createdAt: "x",
  updatedAt: "x",
} as Workout;

describe("copyOf", () => {
  it("plans what was actually done on a later day", () => {
    const c = copyOf(old, "2026-12-10", "2026-12-08", "b", "now");
    expect(c).toMatchObject({ id: "b", date: "2026-12-10", status: "planned", title: "Tempo run", location: "Track", planned: old.actual });
    expect(c.actual).toBeUndefined();
  });

  it("today counts as later", () => {
    expect(copyOf(old, "2026-12-08", "2026-12-08", "b", "now").status).toBe("planned");
  });

  it("logs it as done on a past day", () => {
    expect(copyOf(old, "2026-12-01", "2026-12-08", "b", "now")).toMatchObject({ status: "completed", actual: old.actual });
  });

  it("falls back to the plan, and leaves the original's results and links behind", () => {
    const c = copyOf({ ...old, actual: undefined }, "2026-12-10", "2026-12-08", "b", "now");
    expect(c.planned).toEqual(old.planned);
    for (const k of ["rpe", "notes", "injuryId", "painLevel", "originalDate", "seriesId", "reason"]) expect(c).not.toHaveProperty(k);
  });

  it("leaves the splits with the original", () => {
    const run = { ...old, actual: { distanceM: 5000, splits: { unit: "km" as const, sec: [300, 300, 300, 300, 300] } } };
    expect(copyOf(run, "2026-12-01", "2026-12-08", "N", "now").actual).toEqual({ distanceM: 5000 });
    expect(copyOf({ ...run, actual: { splits: run.actual.splits } }, "2026-12-20", "2026-12-08", "N", "now").planned).toBeUndefined();
  });
});
