import { describe, it, expect } from "vitest";
import { portionFor, quarterLabel, rankFinishers } from "./portion";

describe("portion", () => {
  it("one hizb a day covers 4 quarters", () => {
    expect(portionFor(5, 4)).toEqual({ from: 5, to: 8 });
  });
  it("never goes past the last quarter (240)", () => {
    expect(portionFor(237, 8)).toEqual({ from: 237, to: 240 });
  });
  it("labels quarters by juz and hizb", () => {
    expect(quarterLabel(9)).toBe("Juz 2 · Hizb 3 · ¼");
    expect(quarterLabel(240)).toBe("Juz 30 · Hizb 60 · end");
  });
  it("ranks the earliest finisher first", () => {
    const r = rankFinishers([
      { id: "b", completed_at: "2026-11-25T10:00:00Z" },
      { id: "a", completed_at: "2026-11-25T06:00:00Z" },
    ]);
    expect(r[0]?.id).toBe("a");
  });
});

import { streak, lastDays } from "./portion";
describe("report", () => {
  it("counts a streak through today", () => {
    expect(streak(["2026-11-23", "2026-11-24", "2026-11-25"], "2026-11-25")).toBe(3);
  });
  it("keeps yesterday's streak alive before today is done", () => {
    expect(streak(["2026-11-23", "2026-11-24"], "2026-11-25")).toBe(2);
  });
  it("a missed day breaks the streak", () => {
    expect(streak(["2026-11-22", "2026-11-24"], "2026-11-25")).toBe(1);
  });
  it("lists the last 3 days oldest first", () => {
    expect(lastDays(3, "2026-12-01")).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
  });
});

import { amountLabel as al, clampPortion } from "./portion";
import { describe as d2, it as i2, expect as e2 } from "vitest";
d2("custom portions", () => {
  i2("labels custom amounts", () => { e2(al(3)).toBe("¾ hizb"); e2(al(6)).toBe("1½ hizb"); e2(al(16)).toBe("2 juz"); });
  i2("clamps to 1–240 quarters", () => { e2(clampPortion(0)).toBe(1); e2(clampPortion(500)).toBe(240); e2(clampPortion(2.6)).toBe(3); });
});
