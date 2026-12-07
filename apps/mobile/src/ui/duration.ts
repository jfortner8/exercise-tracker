import { formatDurationInput, formatMinutesInput, parseMinutesInput } from "@et/core/domain";

/*
 * Between the form's duration text ("1:30", "52m 37s", "87:45") and the wheels' hours / minutes /
 * seconds. The workout's Duration reads two parts as h:mm ("hm"); warm-up and cool-down as m:ss.
 */

export type Hms = { h: number; m: number; s: number };
export type TwoPart = "ms" | "hm";

export function splitSec(sec: number): Hms {
  const t = Math.max(0, Math.round(sec));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

export const joinHms = ({ h, m, s }: Hms) => h * 3600 + m * 60 + s;

/** Seconds from the field's text; 0 when it's empty or can't be read. */
export function textToSec(text: string, twoPart: TwoPart): number {
  const v = parseMinutesInput(text, twoPart);
  return v == null || Number.isNaN(v) ? 0 : v;
}

/** The field's text for some seconds, written so the same field reads it back the same; "" for none. */
export function secToText(sec: number, twoPart: TwoPart): string {
  if (!sec) return "";
  return twoPart === "hm" ? formatDurationInput(sec) : formatMinutesInput(sec);
}

/** 0..n-1 */
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
