import { useSyncExternalStore } from "react";
import type { Workout } from "@et/core/types";

/*
 * The workout being moved or copied to another day, if any. Moving is set by a long press on the
 * calendar or "Move…" in the day sheet; copying by "Copy…" in the day sheet. The calendar's next
 * tap on a day says where it goes. Only one at a time: starting one ends the other.
 */
let moving: Workout | null = null;
let copying: Workout | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function setMoving(w: Workout | null) {
  moving = w;
  if (w) copying = null;
  notify();
}

export function setCopying(w: Workout | null) {
  copying = w;
  if (w) moving = null;
  notify();
}

export const useMoving = () => useSyncExternalStore(subscribe, () => moving);
export const useCopying = () => useSyncExternalStore(subscribe, () => copying);
