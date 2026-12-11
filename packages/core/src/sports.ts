import type { Workout } from "./types";

export interface SportSession {
  key: string;
  label: string; // "Match"
  plural: string; // "matches"
}

export type SportCategoryKey =
  | "racquet"
  | "court"
  | "field"
  | "bat-ball"
  | "ice-wheels"
  | "combat"
  | "individual"
  | "performance"
  | "health"
  | "other";

/** Category headings for browsing the sport list, in the order they're shown. */
export const SPORT_CATEGORIES: { key: SportCategoryKey; label: string }[] = [
  { key: "racquet", label: "Racquet" },
  { key: "court", label: "Court" },
  { key: "field", label: "Field & team" },
  { key: "bat-ball", label: "Bat & ball" },
  { key: "ice-wheels", label: "Ice & wheels" },
  { key: "combat", label: "Combat" },
  { key: "individual", label: "Individual" },
  { key: "performance", label: "Performance" },
  { key: "health", label: "Health" },
];

export interface Sport {
  key: string;
  label: string;
  emoji: string;
  category: SportCategoryKey;
  /** Other names people search for or type: "ping pong" for table tennis. */
  aliases?: string[];
  sessions: SportSession[];
}

const session = (label: string, plural?: string): SportSession => ({
  key: label.toLowerCase(),
  label,
  plural: plural ?? `${label.toLowerCase()}s`,
});
const MATCH = session("Match", "matches");
const GAME = session("Game");
const PRACTICE = session("Practice");

/**
 * Sports offered when a workout's type is "sport". "other" takes a typed-in name.
 * Keys are stored on workouts: never rename or remove one. To add a sport, add a line here;
 * the website serves this list to the phone at /api/v1/sports/catalog.
 */
export const SPORTS: Sport[] = [
  { key: "soccer", label: "Soccer", emoji: "⚽", category: "field", aliases: ["football", "futbol", "futsal", "footy"], sessions: [MATCH, PRACTICE] },
  { key: "basketball", label: "Basketball", emoji: "🏀", category: "court", aliases: ["hoops", "bball"], sessions: [GAME, PRACTICE] },
  { key: "roller-derby", label: "Roller derby", emoji: "🛼", category: "ice-wheels", aliases: ["derby"], sessions: [session("Bout"), PRACTICE] },
  { key: "tennis", label: "Tennis", emoji: "🎾", category: "racquet", sessions: [MATCH, PRACTICE] },
  { key: "volleyball", label: "Volleyball", emoji: "🏐", category: "court", aliases: ["beach volleyball"], sessions: [MATCH, PRACTICE] },
  { key: "american-football", label: "American football", emoji: "🏈", category: "field", aliases: ["football", "gridiron"], sessions: [GAME, PRACTICE] },
  { key: "flag-football", label: "Flag football", emoji: "🏈", category: "field", sessions: [GAME, PRACTICE] },
  { key: "baseball", label: "Baseball", emoji: "⚾", category: "bat-ball", sessions: [GAME, PRACTICE] },
  { key: "softball", label: "Softball", emoji: "🥎", category: "bat-ball", sessions: [GAME, PRACTICE] },
  { key: "hockey", label: "Hockey", emoji: "🏒", category: "ice-wheels", aliases: ["ice hockey"], sessions: [GAME, PRACTICE] },
  { key: "rugby", label: "Rugby", emoji: "🏉", category: "field", aliases: ["footy"], sessions: [MATCH, session("Training", "trainings")] },
  { key: "ultimate", label: "Ultimate", emoji: "🥏", category: "field", aliases: ["ultimate frisbee", "frisbee"], sessions: [GAME, PRACTICE] },
  { key: "badminton", label: "Badminton", emoji: "🏸", category: "racquet", sessions: [MATCH, PRACTICE] },
  { key: "table-tennis", label: "Table tennis", emoji: "🏓", category: "racquet", aliases: ["ping pong"], sessions: [MATCH, PRACTICE] },
  { key: "lacrosse", label: "Lacrosse", emoji: "🥍", category: "field", sessions: [GAME, PRACTICE] },
  { key: "cricket", label: "Cricket", emoji: "🏏", category: "bat-ball", sessions: [MATCH, session("Nets", "nets sessions")] },
  {
    key: "combat",
    label: "Boxing / martial arts",
    emoji: "🥊",
    category: "combat",
    aliases: ["boxing", "martial arts", "mma", "bjj", "jiu jitsu", "karate", "judo", "taekwondo", "kickboxing", "muay thai", "wrestling"],
    sessions: [session("Bout"), session("Sparring", "sparring sessions"), session("Class", "classes")],
  },
  { key: "golf", label: "Golf", emoji: "⛳", category: "individual", sessions: [session("Round"), session("Range", "range sessions")] },
  { key: "climbing", label: "Climbing", emoji: "🧗", category: "individual", aliases: ["bouldering", "rock climbing"], sessions: [session("Session"), session("Competition")] },
  { key: "color-guard", label: "Color guard", emoji: "🚩", category: "performance", aliases: ["winter guard"], sessions: [PRACTICE, GAME, session("Competition")] },
  {
    key: "physical-therapy",
    label: "Physical therapy",
    emoji: "🩺",
    category: "health",
    aliases: ["pt", "physio", "physiotherapy", "rehab"],
    sessions: [session("Appointment"), session("Home exercises", "home exercise sessions")],
  },
  {
    key: "pickleball",
    label: "Pickleball",
    emoji: "🥒", // there's no pickleball emoji, and 🏓 is table tennis
    category: "racquet",
    aliases: ["pickle ball", "dinking"],
    sessions: [MATCH, session("Open play", "open play sessions"), PRACTICE],
  },
  { key: "squash", label: "Squash", emoji: "🎾", category: "racquet", sessions: [MATCH, PRACTICE] },
  { key: "padel", label: "Padel", emoji: "🎾", category: "racquet", aliases: ["paddle tennis"], sessions: [MATCH, PRACTICE] },
  { key: "racquetball", label: "Racquetball", emoji: "🎾", category: "racquet", sessions: [MATCH, PRACTICE] },
  { key: "field-hockey", label: "Field hockey", emoji: "🏑", category: "field", sessions: [GAME, PRACTICE] },
  { key: "other", label: "Other", emoji: "🏅", category: "other", sessions: [GAME, PRACTICE] },
];

/** The catalog entry for a key, or undefined if this build doesn't know it. */
export const sportMeta = (key?: string) => SPORTS.find((s) => s.key === key);

const OTHER = sportMeta("other")!;

/** "Pickle-ball " → "pickleball": how typed names and aliases are compared. */
export const normalizeSportName = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** A slug key as stored on a workout: what the schema accepts. */
export const SPORT_KEY_RE = /^[a-z0-9-]{1,40}$/;

/** "roller-derby" → "Roller derby": a name for a key this build doesn't know. */
const keyLabel = (key: string) => (key.charAt(0).toUpperCase() + key.slice(1)).replace(/-/g, " ");

type SportFields = Pick<Workout, "sport" | "sportName" | "sportSession">;

/**
 * The listed sport this typed name is, if any. Only the sport's own name counts, not its aliases:
 * someone who typed "MMA" wants to keep seeing "MMA", not "Boxing / martial arts".
 */
export function sportByName(name?: string, sports: Sport[] = SPORTS): Sport | undefined {
  const n = name ? normalizeSportName(name) : "";
  return n ? sports.find((s) => s.key !== "other" && normalizeSportName(s.label) === n) : undefined;
}

/**
 * Folds an "Other" sport whose typed name is a listed sport into that sport, so workouts logged
 * as "Other: Pickleball" before pickleball was listed count as pickleball. Other fields pass through.
 */
export function resolveSport<T extends SportFields>(w: T): T {
  if (w.sport !== "other") return w;
  const s = sportByName(w.sportName);
  // The session stays: one logged under Other (game, practice) still reads after the sport is listed.
  return s ? { ...w, sport: s.key, sportName: s.label } : w;
}

/**
 * The workout's session: one its sport offers, or one of Other's (game, practice), which it may
 * have been logged with before the sport was listed.
 */
export function sportSessionOf(w: SportFields): SportSession | undefined {
  if (!w.sportSession) return undefined;
  const find = (s?: Sport) => s?.sessions.find((x) => x.key === w.sportSession);
  return find(sportInfo(w)) ?? find(OTHER);
}

/**
 * What to show for a workout's sport: the catalog entry, or for a key this build doesn't know
 * (a sport added since), a stand-in named from the stored name, with "Other"'s sessions.
 */
export function sportInfo(w: Pick<Workout, "sport" | "sportName">): Sport | undefined {
  if (!w.sport) return undefined;
  const r = resolveSport(w);
  const known = sportMeta(r.sport);
  if (known) return known;
  return { ...OTHER, key: r.sport!, label: r.sportName?.trim() || keyLabel(r.sport!) };
}

/** "Soccer", the typed name for "other", or the stored name for a sport this build doesn't know. */
export function sportName(w: SportFields): string | undefined {
  if (!w.sport) return undefined;
  const r = resolveSport(w);
  if (r.sport === "other") return r.sportName?.trim() || "Other sport";
  return sportInfo(r)?.label;
}

/** "Soccer match", "Roller derby practice", or just "Soccer" without a session. */
export function sportCategory(w: SportFields): string | undefined {
  const name = sportName(w);
  if (!name) return undefined;
  const s = sportSessionOf(w);
  return s ? `${name} ${s.label.toLowerCase()}` : name;
}

/** Listed sports matching a search, best first: label starts, then word starts, then aliases. */
export function searchSports(query: string, sports: Sport[] = SPORTS): Sport[] {
  const q = normalizeSportName(query);
  const listed = sports.filter((s) => s.key !== "other");
  if (!q) return listed;
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const rank = (s: Sport) => {
    if (normalizeSportName(s.label).startsWith(q)) return 0;
    if (words(s.label).some((w) => w.startsWith(q))) return 1;
    if (s.aliases?.some((a) => normalizeSportName(a).startsWith(q) || words(a).some((w) => w.startsWith(q)))) return 2;
    if (normalizeSportName(s.label).includes(q)) return 3;
    return -1;
  };
  return listed
    .map((s) => ({ s, r: rank(s) }))
    .filter((x) => x.r >= 0)
    .sort((a, b) => a.r - b.r || a.s.label.localeCompare(b.s.label))
    .map((x) => x.s);
}

/** Listed sports by category, for browsing when nothing is typed. */
export function sportsByCategory(sports: Sport[] = SPORTS, categories: { key: string; label: string }[] = SPORT_CATEGORIES) {
  return categories.map((c) => ({
    ...c,
    sports: sports.filter((s) => s.category === c.key).sort((a, b) => a.label.localeCompare(b.label)),
  })).filter((c) => c.sports.length);
}

export interface SportTally {
  key: string;
  label: string;
  emoji: string;
  total: number;
  sessions: { label: string; plural: string; count: number }[];
  unspecified: number;
  lastDate: string;
  thisYear: number;
}

const COUNTED = new Set(["completed", "partial"]);

/** The tally key a workout counts under: the sport, or "other:<name>" for a typed-in sport. */
export function sportTallyKey(w: SportFields): string | undefined {
  if (!w.sport) return undefined;
  const r = resolveSport(w);
  return r.sport === "other" ? `other:${normalizeSportName(sportName(r)!)}` : r.sport;
}

/** Per-sport counts of completed sessions, most played first. "Other" sports group by name. */
export function sportTallies(workouts: Workout[], year: string): SportTally[] {
  const map = new Map<string, SportTally>();
  for (const raw of workouts) {
    if (raw.type !== "sport" || !raw.sport || !COUNTED.has(raw.status)) continue;
    const w = resolveSport(raw);
    const meta = sportInfo(w)!;
    const key = sportTallyKey(w)!;
    let t = map.get(key);
    if (!t) {
      t = {
        key,
        label: sportName(w)!,
        emoji: meta.emoji,
        total: 0,
        sessions: meta.sessions.map((s) => ({ label: s.label, plural: s.plural, count: 0 })),
        unspecified: 0,
        lastDate: w.date,
        thisYear: 0,
      };
      map.set(key, t);
    }
    t.total++;
    if (w.date.startsWith(year)) t.thisYear++;
    if (w.date > t.lastDate) t.lastDate = w.date;
    const i = meta.sessions.findIndex((s) => s.key === w.sportSession);
    if (i >= 0) t.sessions[i].count++;
    else t.unspecified++;
  }
  return [...map.values()].sort((a, b) => b.total - a.total || b.lastDate.localeCompare(a.lastDate));
}

export interface YourSport {
  /** Pass to the picker: a listed key, or "other" with `name`. */
  sport: string;
  name?: string;
  label: string;
  emoji: string;
}

/**
 * The sports this person has logged, most played first then most recent: the picker's top row.
 * Counts every logged or planned sport workout, not just completed ones, since a planned game is a choice too.
 */
export function yourSports(workouts: Workout[], limit = 6): YourSport[] {
  const map = new Map<string, YourSport & { n: number; last: string }>();
  for (const raw of workouts) {
    if (raw.type !== "sport" || !raw.sport) continue;
    const w = resolveSport(raw);
    const key = sportTallyKey(w)!;
    const cur = map.get(key);
    if (cur) {
      cur.n++;
      if (w.date > cur.last) cur.last = w.date;
      continue;
    }
    const info = sportInfo(w)!;
    map.set(key, {
      sport: w.sport!,
      name: w.sport === "other" ? sportName(w) : undefined,
      label: sportName(w)!,
      emoji: info.emoji,
      n: 1,
      last: w.date,
    });
  }
  return [...map.values()]
    .sort((a, b) => b.n - a.n || b.last.localeCompare(a.last))
    .slice(0, limit)
    .map(({ n: _n, last: _l, ...s }) => s);
}
