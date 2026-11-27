import { todayKey } from "./portion";

/** Coins for 1st, 2nd, 3rd place each finished week. */
export const WEEK_COINS = [4, 3, 2] as const;

export type Row = { user_id: string; day: string; completed_at: string };

/** Monday (YYYY-MM-DD) of the week containing `day`. */
export function weekStart(day: string) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return todayKey(d);
}

/** Top three of one week: most days read, then most times finished first that week. */
export function weekTop(rows: Row[], week: string) {
  const inWeek = rows.filter((r) => weekStart(r.day) === week);
  const stat = new Map<string, { days: number; firsts: number }>();
  const byDay = new Map<string, Row[]>();
  for (const r of inWeek) {
    const s = stat.get(r.user_id) ?? { days: 0, firsts: 0 };
    s.days++; stat.set(r.user_id, s);
    byDay.set(r.day, [...(byDay.get(r.day) ?? []), r]);
  }
  for (const list of byDay.values()) {
    const first = [...list].sort((a, b) => a.completed_at.localeCompare(b.completed_at))[0];
    if (first) stat.get(first.user_id)!.firsts++;
  }
  return [...stat.entries()]
    .sort((a, b) => b[1].days - a[1].days || b[1].firsts - a[1].firsts)
    .slice(0, 3)
    .map(([user_id, s], i) => ({ user_id, days: s.days, coins: WEEK_COINS[i] ?? 0 }));
}

/** Last finished week's top three, and every member's coins over all finished weeks. */
export function weeklyAwards(rows: Row[], today = todayKey()) {
  const current = weekStart(today);
  const weeks = [...new Set(rows.map((r) => weekStart(r.day)))].filter((w) => w < current).sort();
  const coins: Record<string, number> = {};
  for (const w of weeks) for (const p of weekTop(rows, w)) coins[p.user_id] = (coins[p.user_id] ?? 0) + p.coins;
  const last = weeks.at(-1);
  return { lastWeek: last, top: last ? weekTop(rows, last) : [], coins };
}
