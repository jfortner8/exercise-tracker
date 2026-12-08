import "server-only";
import { addDays, format, parseISO } from "date-fns";
import { calendarResults } from "@et/core/domain";
import { currentStreak } from "@et/core/streak";
import type { BenchmarkResult, Injury } from "@et/core/types";
import { listAllResults, listBenchmarks, listDays, listInjuries, listWorkouts } from "@/lib/db/repo";

const back = (d: string, n: number) => format(addDays(parseISO(d), -n), "yyyy-MM-dd");

/**
 * The streak ending today. Loads workouts 60 days at a time going back, only as far as the streak
 * reaches, so a long history isn't read every time.
 */
async function streakFor(sub: string, today: string, injuries: Injury[], results: BenchmarkResult[]) {
  const resultDates = new Set(results.map((r) => r.date));
  let from = back(today, 59);
  let workouts = await listWorkouts(sub, from, today);
  for (let i = 0; i < 40; i++) {
    const s = currentStreak(workouts, injuries, resultDates, today, from);
    if (s.complete) return s.days;
    const to = back(from, 1);
    from = back(from, 60);
    workouts = [...(await listWorkouts(sub, from, to)), ...workouts];
  }
  return currentStreak(workouts, injuries, resultDates, today, from).days;
}

/**
 * Everything a calendar range shows: workouts, day logs, injuries, the benchmark results in range
 * marked with whether each was a PB, and the current streak. Used by the website's calendar page
 * and by the app's GET /api/v1/calendar, so both see the same data.
 */
export async function calendarRange(sub: string, from: string, to: string, today: string) {
  const [workouts, days, injuries, benchmarks, allResults] = await Promise.all([
    listWorkouts(sub, from, to),
    listDays(sub, from, to),
    listInjuries(sub),
    listBenchmarks(sub),
    // All results (one small query): earlier history decides whether a result in view was a PB.
    listAllResults(sub),
  ]);
  const streak = await streakFor(sub, today, injuries, allResults);
  return { workouts, days, injuries, benchmarks, results: calendarResults(benchmarks, allResults, from, to), streak };
}
