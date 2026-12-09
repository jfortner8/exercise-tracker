import { api, field } from "@/lib/api";
import { saveWorkout } from "@/lib/services/workouts";
import type { RepeatInput, WorkoutInput } from "@et/core/schemas";

/**
 * POST /api/v1/workouts — create or edit a workout.
 * Body: { workout: WorkoutInput, repeat?: RepeatInput, saveAsRoutine?: { name }, recordSplits?: string[] }.
 * recordSplits: built-in benchmark keys to record from what was done's splits (see @et/core/splits).
 * Editing: set workout.id and workout.originalDate (its current date); a new date moves it.
 */
export const POST = api(({ sub, body }) =>
  saveWorkout(sub, field<WorkoutInput>(body, "workout")!, field<RepeatInput>(body, "repeat"), field<{ name: string }>(body, "saveAsRoutine"),
    field<string[]>(body, "recordSplits"),
  ),
);
