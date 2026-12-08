import { api, field } from "@/lib/api";
import { copyWorkout } from "@/lib/services/workouts";

/**
 * POST /api/v1/workouts/:date/:id/copy — body { toDate }. A copy of the workout on that day:
 * planned for today or later, logged as done on a past day. → { date, id, status }
 */
export const POST = api<{ date: string; id: string }>(async ({ sub, params, body, today }) =>
  copyWorkout(sub, params.date, params.id, field<string>(body, "toDate") ?? "", await today()),
);
