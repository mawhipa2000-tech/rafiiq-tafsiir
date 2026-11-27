import { it, expect, describe } from "vitest";
import { COURSE_ITEMS, COURSE_TOTAL, EXAMS, HIZB_GROUPS, LESSON_COUNT, lessonHizb } from "./lessons";
import { hizbLabel, juzLabel, juzOfHizb } from "./portion";

it("has lessons 1–149 then 4 exams", () => {
  expect(COURSE_TOTAL).toBe(153);
  expect(COURSE_ITEMS[148]?.id).toBe("L149");
  expect(EXAMS.map((x) => x.id)).toEqual(["E1", "E2", "E3", "E4"]);
});

describe("lessons map onto hizbs", () => {
  it("spreads the 149 lessons over all 60 hizbs", () => {
    expect(HIZB_GROUPS).toHaveLength(60);
    expect(HIZB_GROUPS[0]?.hizb).toBe(1);
    expect(HIZB_GROUPS[59]?.hizb).toBe(60);
    expect(HIZB_GROUPS.reduce((n, g) => n + g.lessons.length, 0)).toBe(LESSON_COUNT);
  });
  it("every hizb has at least one lesson", () => {
    expect(HIZB_GROUPS.filter((g) => g.lessons.length === 0)).toEqual([]);
  });
  it("no lesson is listed twice", () => {
    const ids = HIZB_GROUPS.flatMap((g) => g.lessons.map((l) => l.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("the first lesson is in Hizb 1 and the last in Hizb 60", () => {
    expect(lessonHizb(1)).toBe(1);
    expect(lessonHizb(2)).toBe(1);
    expect(lessonHizb(3)).toBe(2);
    expect(lessonHizb(149)).toBe(60);
    expect(HIZB_GROUPS[0]?.lessons[0]?.id).toBe("L1");
    expect(HIZB_GROUPS[59]?.lessons.at(-1)?.id).toBe("L149");
  });
  it("keeps odd input inside 1–60", () => {
    expect(lessonHizb(0)).toBe(1);
    expect(lessonHizb(-5)).toBe(1);
    expect(lessonHizb(9999)).toBe(60);
  });
});

describe("hizb and juz labels", () => {
  it("names a hizb and its juz", () => {
    expect(hizbLabel(5)).toBe("Hizb 5");
    expect(juzOfHizb(5)).toBe(3);
    expect(juzOfHizb(1)).toBe(1);
    expect(juzOfHizb(60)).toBe(30);
    expect(juzLabel(3)).toBe("Juz 3");
  });
  it("labels in Somali and Arabic too", () => {
    expect(hizbLabel(5, "so")).toBe("Xisbi 5");
    expect(hizbLabel(60, "ar")).toBe("الحزب 60");
    expect(juzLabel(30, "ar")).toBe("الجزء 30");
  });
});
