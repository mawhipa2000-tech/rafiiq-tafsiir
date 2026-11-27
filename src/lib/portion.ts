/** Portions are counted in quarter-hizbs (rubʿ al-hizb): 8 per juz, 4 per hizb, 240 in the Quran. */
export const TOTAL_UNITS = 240;

export const PORTION_OPTIONS = [
  { units: 1, label: "¼ hizb" },
  { units: 2, label: "½ hizb" },
  { units: 4, label: "1 hizb" },
  { units: 8, label: "1 juz" },
] as const;

type L = "en" | "so" | "ar";
const WORDS: Record<L, { hizb: string; juz: string; Juz: string; Hizb: string; end: string }> = {
  en: { hizb: "hizb", juz: "juz", Juz: "Juz", Hizb: "Hizb", end: "end" },
  so: { hizb: "xisbi", juz: "juz", Juz: "Juz", Hizb: "Xisbi", end: "dhammaad" },
  ar: { hizb: "حزب", juz: "جزء", Juz: "الجزء", Hizb: "الحزب", end: "نهاية" },
};

export function amountLabel(units: number, lang: L = "en") {
  const w = WORDS[lang];
  const frac = ["", "¼", "½", "¾"][units % 4];
  if (units % 8 === 0) return `${units / 8} ${w.juz}`;
  const whole = Math.floor(units / 4);
  return `${whole || ""}${frac} ${w.hizb}`;
}

/** Clamp an owner-entered custom portion to a whole number of quarters, 1–240. */
export function clampPortion(n: number) {
  if (!Number.isFinite(n)) return 1;
  return Math.min(TOTAL_UNITS, Math.max(1, Math.round(n)));
}

/** Today's portion for someone whose next unread quarter is `current`. */
export function portionFor(current: number, dailyUnits: number) {
  const from = Math.min(Math.max(1, current), TOTAL_UNITS);
  const to = Math.min(from + Math.max(1, dailyUnits) - 1, TOTAL_UNITS);
  return { from, to };
}

/** Juz that a hizb (1–60) sits in: 2 hizbs per juz. */
export function juzOfHizb(h: number) {
  return Math.ceil(Math.min(Math.max(1, h), 60) / 2);
}

/** e.g. hizb 5 -> "Hizb 5" */
export function hizbLabel(h: number, lang: L = "en") {
  return `${WORDS[lang].Hizb} ${Math.min(Math.max(1, h), 60)}`;
}

/** e.g. juz 3 -> "Juz 3" */
export function juzLabel(jz: number, lang: L = "en") {
  return `${WORDS[lang].Juz} ${jz}`;
}

/** e.g. quarter 9 -> "Juz 2 · Hizb 3 · ¼" */
export function quarterLabel(q: number, lang: L = "en") {
  const w = WORDS[lang];
  const juz = Math.ceil(q / 8);
  const hizb = Math.ceil(q / 4);
  const part = ["¼", "½", "¾", w.end][(q - 1) % 4];
  return `${w.Juz} ${juz} · ${w.Hizb} ${hizb} · ${part}`;
}

export function rangeLabel(from: number, to: number, lang: L = "en") {
  const arrow = lang === "ar" ? "←" : "→";
  return from === to ? quarterLabel(from, lang) : `${quarterLabel(from, lang)} ${arrow} ${quarterLabel(to, lang)}`;
}

/** Local calendar day as YYYY-MM-DD. */
export function todayKey(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function rankFinishers<T extends { completed_at: string }>(rows: T[]) {
  return [...rows].sort((a, b) => a.completed_at.localeCompare(b.completed_at));
}

/** Consecutive days completed ending today (or yesterday if today isn't done yet). */
export function streak(days: string[], today = todayKey()) {
  const set = new Set(days);
  const d = new Date(`${today}T12:00:00`);
  if (!set.has(today)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Last `n` calendar days, oldest first. */
export function lastDays(n: number, today = todayKey()) {
  const d = new Date(`${today}T12:00:00`);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d); x.setDate(d.getDate() - i); out.push(todayKey(x)); }
  return out;
}
