import { describe, expect, it } from "vitest";
import type { Workout } from "./types";
import {
  calendarResults,
  clockEntry,
  formatStartTime,
  parseStartTimeInput,
  clockEntryError,
  describeDuration,
  improvementPct,
  describeIntervals,
  displayStatus,
  formatDurationInput,
  formatMinutesInput,
  parseMinutesInput,
  isMissedDay,
  weekAdherence,
  epley1RM,
  formatClock,
  formatDuration,
  intervalTotalSec,
  monthGridRange,
  parseClock,
  personalBest,
  repeatDates,
  ymd,
  todayIn,
  userZone,
} from "./domain";

describe("intervals", () => {
  it("matches the spreadsheet's hand-computed totals", () => {
    // "Seventeen 126/30 intervals (44'12" total)"
    expect(formatDuration(intervalTotalSec({ reps: 17, workSec: 126, restSec: 30 })!)).toBe(`44'12"`);
    // "5min WU, six 126/60 intervals, 5min CD" -> 18'36" of intervals + 10'
    expect(
      intervalTotalSec({ reps: 6, workSec: 126, restSec: 60, warmupSec: 300, cooldownSec: 300 }),
    ).toBe(300 + 1116 + 300);
  });
  it("returns undefined when empty", () => {
    expect(intervalTotalSec({})).toBeUndefined();
    expect(intervalTotalSec(undefined)).toBeUndefined();
  });
});

describe("clock parsing", () => {
  it("parses common formats", () => {
    expect(parseClock("25:31")).toBe(1531);
    expect(parseClock("1:02:05")).toBe(3725);
    expect(parseClock("42.5")).toBe(42.5);
    expect(parseClock(`44'12"`)).toBe(2652);
    expect(parseClock("abc")).toBeNaN();
    expect(parseClock("")).toBeNaN();
  });
  it("round trips", () => {
    expect(formatClock(1531)).toBe("25:31");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(42.5)).toBe("0:42.5");
    expect(formatClock(42.53)).toBe("0:42.53");
    expect(formatClock(102.53)).toBe("1:42.53");
    expect(parseClock(formatClock(42.53))).toBe(42.53);
  });
});

describe("clock entry (digits fill from the right)", () => {
  // Types each character in turn, as a phone keypad would.
  const type = (keys: string, start = "") => [...keys].reduce((shown, k) => clockEntry(shown + k, shown), start);
  const backspace = (shown: string) => clockEntry(shown.slice(0, -1), shown);

  it("adds the colons as you type", () => {
    expect(type("5")).toBe("0:05");
    expect(type("53")).toBe("0:53");
    expect(type("531")).toBe("5:31");
    expect(type("2531")).toBe("25:31");
    expect(type("10231")).toBe("1:02:31");
    expect(type("123456")).toBe("12:34:56");
  });
  it("caps at six digits and drops leading zeros", () => {
    expect(type("1234567")).toBe("12:34:56");
    expect(type("0005")).toBe("0:05");
  });
  it("takes tenths and hundredths after a dot or comma", () => {
    expect(type("42.")).toBe("0:42.");
    expect(type("42.53")).toBe("0:42.53");
    expect(type("42.539")).toBe("0:42.53");
    expect(type("42,5")).toBe("0:42.5");
    expect(type(".5")).toBe("0:00.5");
  });
  it("backspace removes the last digit", () => {
    expect(backspace("25:31")).toBe("2:53");
    expect(backspace("0:05")).toBe("");
    expect(backspace("0:42.5")).toBe("0:42.");
    expect(backspace("0:42.")).toBe("0:42");
  });
  it("deleting an added colon deletes a digit instead of sticking", () => {
    expect(clockEntry("2531", "25:31")).toBe("2:53");
  });
  it("ignores typed or pasted colons", () => {
    expect(clockEntry("25:31")).toBe("25:31");
    expect(clockEntry("1:02:05")).toBe("1:02:05");
    expect(type(":")).toBe("");
  });
  it("flags impossible seconds and minutes", () => {
    expect(clockEntryError(type("2575"))).toBe("Seconds must be under 60");
    expect(clockEntryError(type("17500"))).toBe("Minutes must be under 60");
    expect(clockEntryError("75:00")).toBeNull();
    expect(clockEntryError("25:31")).toBeNull();
  });
});

describe("personal bests", () => {
  it("lower is better for times", () => {
    const pb = personalBest({ metricKind: "time", direction: "lower" }, [
      { value: 1600 },
      { value: 1531 },
      { value: 1700 },
    ]);
    expect(pb?.value).toBe(1531);
  });
  it("higher is better for reps", () => {
    const pb = personalBest({ metricKind: "reps", direction: "higher" }, [{ value: 8 }, { value: 12 }]);
    expect(pb?.value).toBe(12);
  });
  it("weight×reps uses Epley e1RM", () => {
    expect(epley1RM(100, 1)).toBe(100);
    expect(epley1RM(100, 10)).toBeCloseTo(133.33, 1);
    const pb = personalBest({ metricKind: "weight_reps", direction: "higher" }, [
      { value: 110, reps: 1 }, // 110
      { value: 100, reps: 8 }, // 126.7
    ]);
    expect(pb?.reps).toBe(8);
  });
});

describe("status", () => {
  it("flags past planned workouts as needs review", () => {
    expect(displayStatus({ type: "run", status: "planned", date: "2026-11-10" }, "2026-11-16")).toBe("needs_review");
    expect(displayStatus({ type: "run", status: "planned", date: "2026-11-16" }, "2026-11-16")).toBe("planned");
    expect(displayStatus({ type: "run", status: "completed", date: "2026-11-10" }, "2026-11-16")).toBe("completed");
  });
});

describe("month grid", () => {
  it("starts on Monday and covers whole weeks", () => {
    const { start, end } = monthGridRange(new Date(2026, 10, 1), 1); // Nov 2026
    expect(ymd(start)).toBe("2026-10-26");
    expect(ymd(end)).toBe("2026-12-06");
  });
  it("supports Sunday start", () => {
    const { start } = monthGridRange(new Date(2026, 10, 1), 0);
    expect(ymd(start)).toBe("2026-11-01");
  });
});

describe("units", () => {
  it("migrates the old single setting and allows mixed units", async () => {
    const { normalizeUnits, formatDistance, kgToDisplay } = await import("./domain");
    expect(normalizeUnits("imperial")).toEqual({ distance: "mi", weight: "lb" });
    expect(normalizeUnits("metric")).toEqual({ distance: "km", weight: "kg" });
    const mixed = normalizeUnits({ distance: "km", weight: "lb" });
    expect(formatDistance(5000, mixed)).toBe("5.00 km");
    expect(Math.round(kgToDisplay(100, mixed))).toBe(220);
  });
});

describe("intentional days", () => {
  const w = (p: Partial<Workout> & Pick<Workout, "date">): Workout => ({
    id: Math.random().toString(36),
    type: "run",
    title: "Run",
    status: "planned",
    createdAt: "",
    updatedAt: "",
    ...p,
  });

  it("counts a planned rest day as done once its day arrives", () => {
    expect(displayStatus({ status: "planned", type: "rest", date: "2026-11-10" }, "2026-11-16")).toBe("completed");
    expect(displayStatus({ status: "planned", type: "rest", date: "2026-11-16" }, "2026-11-16")).toBe("completed");
    expect(displayStatus({ status: "planned", type: "rest", date: "2026-11-17" }, "2026-11-16")).toBe("planned");
    expect(displayStatus({ status: "planned", type: "run", date: "2026-11-10" }, "2026-11-16")).toBe("needs_review");
  });

  it("only treats empty past days after the start date, outside injuries, as missed", () => {
    const today = "2026-11-16";
    expect(isMissedDay("2026-11-12", today, "2026-11-10", [], false)).toBe(true);
    expect(isMissedDay("2026-11-09", today, "2026-11-10", [], false)).toBe(false); // before start
    expect(isMissedDay("2026-11-12", today, "2026-11-10", [], true)).toBe(false); // injured
    expect(isMissedDay("2026-11-16", today, "2026-11-10", [], false)).toBe(false); // today
    expect(isMissedDay("2026-11-18", today, "2026-11-10", [], false)).toBe(false); // future
    expect(isMissedDay("2026-11-12", today, null, [], false)).toBe(false); // no entries yet
    expect(isMissedDay("2026-11-12", today, "2026-11-10", [{}], false)).toBe(false); // has a workout
  });

  it("summarizes a week against the plan", () => {
    const today = "2026-11-15";
    const ws = [
      w({ date: "2026-11-09", status: "completed" }),
      w({ date: "2026-11-10", status: "planned", type: "rest" }),
      w({ date: "2026-11-11", status: "completed", originalDate: "2026-11-10" }),
      w({ date: "2026-11-12", status: "substituted" }),
      w({ date: "2026-11-12", status: "skipped" }),
      w({ date: "2026-11-13", status: "missed" }),
      w({ date: "2026-11-14", status: "planned" }), // needs review: not on track, not counted
      // 15th: empty and today -> not missed yet, and not counted until it's on track
    ];
    const byDay = new Map<string, Workout[]>();
    for (const x of ws) byDay.set(x.date, [...(byDay.get(x.date) ?? []), x]);
    const days = ["2026-11-09", "2026-11-10", "2026-11-11", "2026-11-12", "2026-11-13", "2026-11-14", "2026-11-15"];
    expect(weekAdherence(days, byDay, today, "2026-11-09", () => false)).toEqual({
      onTrack: 4,
      elapsed: 6,
      asPlanned: 1,
      rest: 1,
      moved: 1,
      substituted: 1,
      skipped: 1,
      missed: 1,
    });
  });
});

describe("minutes input", () => {
  it("reads plain minutes and clock styles", () => {
    expect(parseMinutesInput("45")).toBe(45 * 60);
    expect(parseMinutesInput("87.5")).toBe(87 * 60 + 30);
    expect(parseMinutesInput("87:45")).toBe(87 * 60 + 45);
    expect(parseMinutesInput("1:27:45")).toBe(5265);
    expect(parseMinutesInput(`44'12"`)).toBe(44 * 60 + 12);
    expect(parseMinutesInput("1:30")).toBe(90); // two parts = minutes:seconds
    expect(parseMinutesInput("  ")).toBeUndefined();
  });

  it("reads units: 1h, 30m, 1h30, 90s", () => {
    expect(parseMinutesInput("1h")).toBe(3600);
    expect(parseMinutesInput("30m")).toBe(1800);
    expect(parseMinutesInput("30 min")).toBe(1800);
    expect(parseMinutesInput("1h30")).toBe(5400);
    expect(parseMinutesInput("1H 30M")).toBe(5400);
    expect(parseMinutesInput("1h 27m 45s")).toBe(5265);
    expect(parseMinutesInput("52m37")).toBe(52 * 60 + 37);
    expect(parseMinutesInput("1.5h")).toBe(5400);
    expect(parseMinutesInput("90s")).toBe(90);
    expect(parseMinutesInput("2 hours")).toBe(7200);
  });

  it("reads two parts as hours:minutes for a workout's length", () => {
    expect(parseMinutesInput("1:30", "hm")).toBe(5400);
    expect(parseMinutesInput("1:0:0", "hm")).toBe(3600);
    expect(parseMinutesInput("45", "hm")).toBe(2700);
    expect(parseMinutesInput("1:75", "hm")).toBeNaN();
  });

  it("formats a Duration field back so it reads the same way", () => {
    for (const sec of [2700, 5400, 3600, 52 * 60 + 37, 5265, 45]) {
      expect(parseMinutesInput(formatDurationInput(sec), "hm")).toBe(sec);
    }
    expect(formatDurationInput(5400)).toBe("1:30");
    expect(formatDurationInput(52 * 60 + 37)).toBe("52m 37s");
    expect(formatDurationInput(undefined)).toBe("");
  });

  it("rejects what it can't read instead of guessing", () => {
    expect(parseMinutesInput("87:75")).toBeNaN();
    expect(parseMinutesInput("abc")).toBeNaN();
    expect(parseMinutesInput("1:2:3:4")).toBeNaN();
    expect(parseMinutesInput("30m 1h")).toBeNaN(); // units out of order
    expect(parseMinutesInput("1h 2h")).toBeNaN();
    expect(parseMinutesInput("30mm")).toBeNaN();
    expect(parseMinutesInput("$30M")).toBeNaN();
  });

  it("formats back and describes", () => {
    expect(formatMinutesInput(45 * 60)).toBe("45");
    expect(formatMinutesInput(5265)).toBe("87:45");
    expect(formatMinutesInput(undefined)).toBe("");
    expect(describeDuration(5265)).toBe("1 h 27 min 45 s");
    expect(describeDuration(90)).toBe("1 min 30 s");
    expect(describeDuration(45 * 60)).toBe("45 min");
  });
});

describe("describeIntervals", () => {
  it("keeps seconds on warm-up and cool-down instead of rounding", () => {
    expect(describeIntervals({ reps: 20, workSec: 180, restSec: 60, cooldownSec: 465 })).toBe(`20× 180/60 + 7'45" CD`);
    expect(describeIntervals({ reps: 6, workSec: 126, restSec: 60, warmupSec: 300, cooldownSec: 300 })).toBe(
      "5′ WU + 6× 126/60 + 5′ CD",
    );
  });
});

describe("calendarResults", () => {
  it("flags results that set a PB at the time and keeps only the range", () => {
    const tenK = { id: "b10", name: "10K run", category: "cardio", metricKind: "time", direction: "lower", createdAt: "" } as const;
    const results = [
      { id: "r1", benchmarkId: "b10", date: "2026-10-01", value: 3300 },
      { id: "r2", benchmarkId: "b10", date: "2026-11-12", value: 3150 }, // new PB, inside the 11K
      { id: "r3", benchmarkId: "b10", date: "2026-11-14", value: 3200 }, // slower: not a PB
    ];
    const out = calendarResults([tenK], results, "2026-11-01", "2026-11-30");
    expect(out.map((r) => [r.id, r.isPb, r.benchmarkName])).toEqual([
      ["r2", true, "10K run"],
      ["r3", false, "10K run"],
    ]);
  });
});

describe("benchmark results count as training", () => {
  it("a day with only a benchmark result is on track, not missed", () => {
    const days = ["2026-11-14", "2026-11-15"];
    const a = weekAdherence(days, new Map(), "2026-11-16", "2026-11-01", () => false, (d) => d === "2026-11-15");
    expect(a).toMatchObject({ onTrack: 1, elapsed: 2, missed: 1 }); // the 14th is still missed
  });
});

describe("improvementPct", () => {
  const fiveK = [
    { date: "2026-05-01", score: 1680 }, // 28:00
    { date: "2026-08-10", score: 1620 }, // 27:00
    { date: "2026-11-01", score: 1530 }, // 25:30
  ];
  it("compares the PB now with the PB as it stood at the start of the window", () => {
    expect(improvementPct(fiveK, "lower", "2026-08-16")).toBeCloseTo(5.556, 2); // 27:00 -> 25:30
    expect(improvementPct(fiveK, "lower", "2026-05-16")).toBeCloseTo(8.929, 2); // 28:00 -> 25:30
    expect(improvementPct(fiveK, "lower", "2026-11-10")).toBe(0); // no new PB since
  });
  it("needs a result from before the window", () => {
    expect(improvementPct(fiveK, "lower", "2026-04-01")).toBeUndefined();
  });
  it("treats higher-is-better the other way round", () => {
    expect(improvementPct([{ date: "2026-01-01", score: 100 }, { date: "2026-06-01", score: 110 }], "higher", "2026-02-01")).toBeCloseTo(10);
  });
});

describe("repeatDates", () => {
  const dow = (s: string) => new Date(`${s}T12:00:00`).getDay();
  it("Wed + Fri for 12 weeks is 24 workouts on those days", () => {
    const d = repeatDates("2026-11-18", [3, 5], 1, 12, 1); // a Wednesday
    expect(d).toHaveLength(24);
    expect(d[0]).toBe("2026-11-18");
    expect(d[1]).toBe("2026-11-20");
    expect(d.at(-1)).toBe("2027-02-05");
    expect(d.every((x) => [3, 5].includes(dow(x)))).toBe(true);
  });
  it("skips the start date when its weekday isn't chosen", () => {
    expect(repeatDates("2026-11-17", [3], 1, 2, 1)).toEqual(["2026-11-18", "2026-11-25"]); // starts on a Tuesday
  });
  it("one weekday for one week is one workout", () => {
    expect(repeatDates("2026-11-18", [3], 1, 1, 1)).toEqual(["2026-11-18"]);
  });
  it("crosses month and year ends", () => {
    expect(repeatDates("2026-12-28", [1], 1, 2, 1)).toEqual(["2026-12-28", "2027-01-04"]);
  });
  it("every other week uses alternate calendar weeks", () => {
    const d = repeatDates("2026-11-16", [1, 3, 5], 2, 12, 1); // a Monday
    expect(d).toHaveLength(18);
    expect(d.slice(0, 4)).toEqual(["2026-11-16", "2026-11-18", "2026-11-20", "2026-11-30"]);
  });
  it("counts calendar weeks by the user's week start", () => {
    // Starting Saturday, Sun-start weeks: Sat is week 0, the next Sun is week 1 (skipped every other week).
    expect(repeatDates("2026-11-21", [0, 6], 2, 2, 0)).toEqual(["2026-11-21", "2026-11-29"]);
  });
});

describe("formatStartTime", () => {
  it("uses AM/PM by default", () => {
    expect(formatStartTime("06:30")).toBe("6:30 AM");
    expect(formatStartTime("00:05")).toBe("12:05 AM");
    expect(formatStartTime("18:05")).toBe("6:05 PM");
  });
  it("uses a 24-hour clock when asked", () => {
    expect(formatStartTime("06:30", "24h")).toBe("06:30");
    expect(formatStartTime("18:05", "24h")).toBe("18:05");
  });
});

describe("parseStartTimeInput", () => {
  it("reads 24-hour and AM/PM times however they're typed", () => {
    expect(parseStartTimeInput("18:30")).toBe("18:30");
    expect(parseStartTimeInput("6:30 pm")).toBe("18:30");
    expect(parseStartTimeInput("6.30PM")).toBe("18:30");
    expect(parseStartTimeInput("630")).toBe("06:30");
    expect(parseStartTimeInput("1830")).toBe("18:30");
    expect(parseStartTimeInput("7")).toBe("07:00");
    expect(parseStartTimeInput("7am")).toBe("07:00");
    expect(parseStartTimeInput("12am")).toBe("00:00");
    expect(parseStartTimeInput("12pm")).toBe("12:00");
    expect(parseStartTimeInput("")).toBe("");
  });
  it("refuses what isn't a time", () => {
    for (const bad of ["24:00", "7:60", "13pm", "0am", "abc", "7:3"]) expect(parseStartTimeInput(bad)).toBeNull();
  });
});

describe("userZone and todayIn", () => {
  it("prefers where the browser is now, then the profile's zone, then UTC", () => {
    expect(userZone("Asia/Tokyo", "America/New_York")).toBe("Asia/Tokyo");
    expect(userZone(undefined, "America/New_York")).toBe("America/New_York");
    expect(userZone("Not/AZone", "America/New_York")).toBe("America/New_York");
    expect(userZone("a;b=c", undefined)).toBe("UTC");
    expect(userZone(undefined, undefined)).toBe("UTC");
  });
  it("is still the same day on a US evening after UTC midnight", () => {
    const now = new Date("2026-11-23T01:30:00Z"); // Sunday 8:30 PM in New York
    expect(todayIn("UTC", now)).toBe("2026-11-23");
    expect(todayIn(userZone(undefined, "America/New_York"), now)).toBe("2026-11-22");
    expect(todayIn(userZone("Asia/Tokyo", "America/New_York"), now)).toBe("2026-11-23");
  });
});
