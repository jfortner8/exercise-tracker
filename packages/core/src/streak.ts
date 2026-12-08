import { addDays, format, parseISO } from "date-fns";
import { injuriesOn, isOnTrack } from "./domain";
import type { Injury, Workout } from "./types";

const prev = (d: string) => format(addDays(parseISO(d), -1), "yyyy-MM-dd");

/**
 * Days in a row that count, ending today. A day counts when it's on track (a workout done, a rest
 * day, or a benchmark result logged) or covered by an injury: each adds 1, nothing is frozen.
 * Today adds once it counts; until then it doesn't break the streak (the day isn't over).
 *
 * `from` is the earliest day the caller loaded. When the streak runs all the way back to it,
 * `complete` is false and the caller should load earlier days and ask again.
 */
export function currentStreak(
  workouts: Pick<Workout, "status" | "date" | "type">[],
  injuries: Pick<Injury, "startDate" | "endDate" | "status">[],
  resultDates: Set<string>,
  today: string,
  from: string,
): { days: number; complete: boolean } {
  const byDay = new Map<string, Pick<Workout, "status" | "date" | "type">[]>();
  for (const w of workouts) byDay.set(w.date, [...(byDay.get(w.date) ?? []), w]);
  const counts = (d: string) =>
    resultDates.has(d) || (byDay.get(d) ?? []).some((w) => isOnTrack(w, today)) || injuriesOn(injuries, d, today).length > 0;

  let days = 0;
  for (let d = today; d >= from; d = prev(d)) {
    if (counts(d)) days++;
    else if (d !== today) return { days, complete: true };
  }
  return { days, complete: false };
}

/** "12 day streak 🔥", or the nudge when there's none. */
export const streakLabel = (days: number) => (days > 0 ? `${days} day streak 🔥` : "No streak yet... Let's get back to it!");
