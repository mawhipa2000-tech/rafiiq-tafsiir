import { describe, expect, it } from "vitest";
import { weekStart, weeklyAwards } from "./weekly";

const r = (user_id: string, day: string, t = "08:00") => ({ user_id, day, completed_at: `${day}T${t}:00Z` });

describe("weekly awards", () => {
  it("weeks start on Monday", () => expect(weekStart("2026-11-29")).toBe("2026-11-23"));
  it("top three get 4, 3, 2 coins and coins add up across weeks", () => {
    const rows = [
      r("a", "2026-11-09"), r("a", "2026-11-10"), r("a", "2026-11-11"),
      r("b", "2026-11-09", "09:00"), r("b", "2026-11-10", "09:00"),
      r("c", "2026-11-09", "10:00"), r("d", "2026-11-10", "10:00"),
      r("b", "2026-11-16"), r("a", "2026-11-16", "09:00"),
      r("a", "2026-11-23"), // current week: not counted yet
    ];
    const w = weeklyAwards(rows, "2026-11-26");
    expect(w.top.map((p) => [p.user_id, p.coins])).toEqual([["b", 4], ["a", 3]]);
    expect(w.coins).toEqual({ a: 7, b: 7, c: 2 });
  });
});
