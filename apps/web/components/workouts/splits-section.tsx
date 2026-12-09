"use client";

import { useState } from "react";
import { formatClock } from "@et/core/domain";
import { splitBenchmarks, splitRange } from "@et/core/splits";
import type { Workout } from "@et/core/types";
import { draftSplits, splitsError, type DetailsDraft } from "@et/core/workout-draft";
import { Textarea, cx } from "../ui";

/**
 * What was done's splits, folded away until wanted. Once typed, it lists the built-in benchmarks
 * the splits give an exact time for (the fastest 5K stretch of a 7 km run…) and asks which to
 * record; the ticked ones are saved with the workout, linked to it.
 */
export function SplitsSection({
  value,
  onChange,
  type,
  record,
  onRecord,
}: {
  value: DetailsDraft;
  onChange: (d: DetailsDraft) => void;
  type: Workout["type"];
  /** Catalog keys of the benchmarks to record when the workout saves. */
  record: string[];
  onRecord: (keys: string[]) => void;
}) {
  const [open, setOpen] = useState(!!value.splits.trim());
  const splits = draftSplits(value);
  const error = splitsError(value);
  const found = splitBenchmarks(type, splits);
  const unit = value.splitUnit === "mi" ? "mile" : "km";
  const toggle = (key: string) => onRecord(record.includes(key) ? record.filter((k) => k !== key) : [...record, key]);

  return (
    <div className="rounded-lg border border-border p-3">
      <button
        type="button"
        className="flex w-full items-center justify-between text-sm font-medium"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        Splits
        <span className="text-xs font-normal text-muted">
          {splits ? `${splits.sec.length} × ${value.splitUnit}` : open ? "Hide" : "Add"}
        </span>
      </button>
      {open && (
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted">Whole {unit} splits in order. Leave out a partial last one.</span>
            <div className="inline-flex shrink-0 rounded-lg border border-border p-0.5" role="group" aria-label="Split length">
              {(["km", "mi"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={value.splitUnit === u}
                  onClick={() => onChange({ ...value, splitUnit: u })}
                  className={cx("rounded-md px-2.5 py-0.5 text-xs", value.splitUnit === u ? "bg-accent text-accent-fg" : "text-muted hover:bg-surface-2")}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
          <Textarea
            value={value.splits}
            onChange={(e) => onChange({ ...value, splits: e.target.value })}
            placeholder="5:12 5:08 5:01 4:58 …"
            aria-label={`Splits, one per ${unit}`}
            aria-invalid={!!error || undefined}
            autoComplete="off"
            spellCheck={false}
            className={cx("min-h-16 tabular-nums", error && "border-danger")}
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          {found.length > 0 && (
            <fieldset className="space-y-1.5 rounded-lg bg-surface-2/40 p-2.5">
              <legend className="sr-only">Record a benchmark</legend>
              <p className="text-xs font-medium text-muted">Record a benchmark from these splits?</p>
              {found.map((b) => (
                <label key={b.key} className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={record.includes(b.key)} onChange={() => toggle(b.key)} className="size-4 accent-[var(--accent)]" />
                  <span className="tabular-nums">
                    {b.name}: <span className="font-semibold">{formatClock(b.sec)}</span>{" "}
                    <span className="text-muted">({splitRange(splits!.unit, b.from, b.to)})</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
      )}
    </div>
  );
}
