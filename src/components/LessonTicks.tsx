import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Progress } from "@/components/ui/progress";
import { COURSE_TOTAL, EXAMS, LESSONS } from "@/lib/lessons";
import { useT } from "@/lib/i18n";

export function LessonTicks({ circleId, userId, names }: { circleId: string; userId: string; names: Record<string, string> }) {
  const { t, lang } = useT();
  const qc = useQueryClient();
  const key = ["ticks", circleId];
  const { data = [] } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("lesson_ticks").select("user_id, item").eq("circle_id", circleId);
      if (error) throw error;
      return data;
    },
  });
  const mine = new Set(data.filter((r) => r.user_id === userId).map((r) => r.item));
  const counts = Object.entries(data.reduce<Record<string, number>>((a, r) => ({ ...a, [r.user_id]: (a[r.user_id] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1]);

  async function toggle(item: string) {
    const q = mine.has(item)
      ? supabase.from("lesson_ticks").delete().eq("circle_id", circleId).eq("user_id", userId).eq("item", item)
      : supabase.from("lesson_ticks").insert({ circle_id: circleId, user_id: userId, item });
    const { error } = await q;
    if (error) toast.error(error.message);
    qc.invalidateQueries({ queryKey: key });
  }

  return (
    <section className="rounded-2xl bg-card p-6 shadow-soft">
      <h2 className="text-xl font-semibold">{t("lessons.title")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("lessons.sub", { n: mine.size, total: COURSE_TOTAL })}</p>
      <Progress value={(mine.size / COURSE_TOTAL) * 100} className="mt-3" />

      <div className="mt-4 grid max-h-96 grid-cols-6 gap-2 overflow-y-auto pe-1">
        {LESSONS.map((l) => {
          const on = mine.has(l.id);
          return (
            <button key={l.id} type="button" onClick={() => toggle(l.id)} aria-pressed={on}
              aria-label={t("lessons.lesson", { n: l.n })}
              className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl text-sm font-medium ring-1 transition ${
                on ? "bg-primary text-primary-foreground ring-primary" : "bg-muted ring-border hover:ring-primary"}`}>
              {on && <Check className="size-3" />}{l.n}
            </button>
          );
        })}
      </div>

      <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">{t("lessons.exams")}</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMS.map((e) => {
          const on = mine.has(e.id);
          return (
            <button key={e.id} type="button" onClick={() => toggle(e.id)} aria-pressed={on}
              aria-label={t("lessons.exam", { n: e.n })}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium ring-1 transition ${
                on ? "bg-primary text-primary-foreground ring-primary" : "bg-accent/15 ring-accent hover:ring-primary"}`}>
              {on && <Check className="size-3" />}{t("lessons.exam", { n: e.n })}
            </button>
          );
        })}
      </div>

      {counts.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm">
          {counts.map(([uid, n]) => (
            <li key={uid} className="flex justify-between"><span>{names[uid] ?? t("circle.friend")}</span><span className="text-muted-foreground">{n}/{COURSE_TOTAL}</span></li>
          ))}
        </ul>
      )}
    </section>
  );
}
