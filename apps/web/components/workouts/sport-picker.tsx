"use client";

import { Search } from "lucide-react";
import { useId, useRef, useState } from "react";
import { searchSports, sportByName, sportInfo, sportName as nameOf, sportsByCategory, type YourSport } from "@et/core/sports";
import { cx, Input } from "../ui";

export interface SportChoice {
  sport: string;
  /** The typed name, for "other". */
  name?: string;
}

const chip = (on: boolean) =>
  cx(
    "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm",
    on ? "border-accent bg-accent/10 text-accent-ink" : "border-border text-text hover:border-accent/60",
  );

/**
 * Which sport: the person's own sports first, then a search over names and aliases, with the full
 * list by category while nothing is typed. A name that isn't listed becomes their own sport ("other").
 */
export function SportPicker({
  sport,
  sportName,
  yours = [],
  onChange,
}: {
  sport: string;
  sportName: string;
  yours?: YourSport[];
  onChange: (c: SportChoice) => void;
}) {
  const [open, setOpen] = useState(!sport);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  function pick(c: SportChoice) {
    // A typed name that is a listed sport picks that sport.
    const listed = c.sport === "other" ? sportByName(c.name) : undefined;
    onChange(listed ? { sport: listed.key } : c);
    setQuery("");
    setOpen(false);
  }

  if (sport && !open) {
    const info = sportInfo({ sport, sportName });
    return (
      <div className="flex items-center gap-2">
        <span className={chip(true)}>
          {info?.emoji} {nameOf({ sport, sportName })}
        </span>
        <button
          type="button"
          className="text-sm text-muted underline-offset-2 hover:text-text hover:underline"
          onClick={() => {
            setOpen(true);
            setTimeout(() => searchRef.current?.focus());
          }}
        >
          Change
        </button>
      </div>
    );
  }

  const q = query.trim();
  const matches = q ? searchSports(q) : [];
  const exact = q ? sportByName(q) : undefined;
  const isOn = (s: SportChoice) => s.sport === sport && (s.sport !== "other" || (s.name ?? "") === sportName);

  return (
    <div className="space-y-3">
      {yours.length > 0 && (
        <div>
          <div className="mb-1.5 text-xs font-medium text-muted">Your sports</div>
          <div className="flex flex-wrap gap-1.5">
            {yours.map((s) => (
              <button type="button" key={`${s.sport}:${s.name ?? ""}`} className={chip(isOn(s))} onClick={() => pick(s)}>
                {s.emoji} {s.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Enter picks the top match, or logs what was typed; it never submits the workout.
            e.preventDefault();
            if (!q) return;
            if (exact) pick({ sport: exact.key });
            else if (matches[0]) pick({ sport: matches[0].key });
            else pick({ sport: "other", name: q });
          }}
          placeholder={yours.length ? "Find another sport…" : "Search sports: tennis, ping pong, MMA…"}
          aria-label="Search sports"
          aria-controls={listId}
          maxLength={60}
          className="pl-8"
        />
      </div>
      <div id={listId} className="max-h-72 space-y-3 overflow-y-auto">
        {q ? (
          <div className="flex flex-wrap gap-1.5">
            {matches.map((s) => (
              <button type="button" key={s.key} className={chip(s.key === sport)} onClick={() => pick({ sport: s.key })}>
                {s.emoji} {s.label}
              </button>
            ))}
            {!exact && (
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full border border-dashed border-border px-3 py-1 text-sm text-muted hover:border-accent/60 hover:text-text"
                onClick={() => pick({ sport: "other", name: q })}
              >
                + Log “{q}” as your own sport
              </button>
            )}
          </div>
        ) : (
          sportsByCategory().map((c) => (
            <div key={c.key}>
              <div className="mb-1.5 text-xs font-medium text-muted">{c.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {c.sports.map((s) => (
                  <button type="button" key={s.key} className={chip(s.key === sport)} onClick={() => pick({ sport: s.key })}>
                    {s.emoji} {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
        {!q && <p className="text-xs text-muted">Not listed? Type its name above to log it as your own sport.</p>}
      </div>
      {sport && (
        <button type="button" className="text-sm text-muted hover:text-text" onClick={() => setOpen(false)}>
          Keep {nameOf({ sport, sportName })}
        </button>
      )}
    </div>
  );
}
