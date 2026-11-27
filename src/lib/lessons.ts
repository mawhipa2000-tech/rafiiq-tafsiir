/** Course items: lessons 1–149, then 4 exams. Ids match the lesson_ticks.item check. */
export const LESSON_COUNT = 149;
export const EXAM_COUNT = 4;
export const HIZB_COUNT = 60;

export const COURSE_ITEMS = [
  ...Array.from({ length: LESSON_COUNT }, (_, i) => ({ id: `L${i + 1}`, kind: "lesson" as const, n: i + 1 })),
  ...Array.from({ length: EXAM_COUNT }, (_, i) => ({ id: `E${i + 1}`, kind: "exam" as const, n: i + 1 })),
];
export const COURSE_TOTAL = COURSE_ITEMS.length;

/** Which hizb (1–60) a lesson covers: the 149 lessons are spread over the whole Qur'an. */
export function lessonHizb(n: number) {
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(HIZB_COUNT, Math.max(1, Math.ceil((n * HIZB_COUNT) / LESSON_COUNT)));
}

export type HizbGroup = { hizb: number; lessons: { id: string; n: number }[] };

/** Lessons bucketed by the hizb they cover, so the list reads as hizb after hizb. */
export const HIZB_GROUPS: HizbGroup[] = Array.from({ length: HIZB_COUNT }, (_, i) => ({
  hizb: i + 1,
  lessons: COURSE_ITEMS.filter((x) => x.kind === "lesson" && lessonHizb(x.n) === i + 1).map((x) => ({ id: x.id, n: x.n })),
}));

export const LESSONS = COURSE_ITEMS.filter((x) => x.kind === "lesson").map((x) => ({ id: x.id, n: x.n }));
export const EXAMS = COURSE_ITEMS.filter((x) => x.kind === "exam").map((x) => ({ id: x.id, n: x.n }));
