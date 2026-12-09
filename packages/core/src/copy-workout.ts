import type { Workout } from "./types";

/**
 * A copy of a workout on another day. What was actually done is copied when there is one (that's
 * usually the useful part of an old workout), else the plan. Results, splits, effort, pain, notes
 * and the injury link stay with the original.
 * - Today or later: a planned workout to do again.
 * - A past day: logged as completed with those details (copying a session you did then too).
 */
export function copyOf(w: Workout, toDate: string, today: string, id: string, now: string): Workout {
  const { splits: _splits, ...rest } = w.actual ?? w.planned ?? {};
  void _splits;
  const details = Object.keys(rest).length ? rest : undefined;
  const past = !!today && toDate < today;
  return {
    id,
    date: toDate,
    startTime: w.startTime,
    startZone: w.startZone,
    type: w.type,
    title: w.title,
    autoTitle: w.autoTitle,
    location: w.location,
    sport: w.sport,
    sportName: w.sportName,
    sportSession: w.sportSession,
    danceStyle: w.danceStyle,
    danceStyleName: w.danceStyleName,
    danceSession: w.danceSession,
    routineId: w.routineId,
    routineName: w.routineName,
    status: past ? "completed" : "planned",
    planned: details,
    ...(past ? { actual: details } : {}),
    createdAt: now,
    updatedAt: now,
  };
}
