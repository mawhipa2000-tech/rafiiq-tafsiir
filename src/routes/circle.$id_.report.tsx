import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Flame } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Progress } from "@/components/ui/progress";
import { TOTAL_UNITS, lastDays, quarterLabel, streak, todayKey } from "@/lib/portion";
import { useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const DAYS = 30;

export const Route = createFileRoute("/circle/$id_/report")({
  head: () => ({
    meta: [
      { title: "Circle report — Rafiq at-Tafsir" },
      { name: "description", content: "Streaks, completed days and overall tafsir progress for each member of your circle." },
      { property: "og:title", content: "Circle report — Rafiq at-Tafsir" },
      { property: "og:description", content: "Streaks, completed days and overall tafsir progress for your circle." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const { t, lang } = useT();
  const days = lastDays(DAYS);

  const { data } = useQuery({
    queryKey: ["report", id, days[days.length - 1]],
    enabled: !!user,
    queryFn: async () => {
      const [c, m, p] = await Promise.all([
        supabase.from("circles").select("name").eq("id", id).single(),
        supabase.from("circle_members").select("user_id, current_page").eq("circle_id", id),
        supabase.from("progress").select("user_id, day, completed_at").eq("circle_id", id).gte("day", days[0]!),
      ]);
      if (c.error) throw c.error;
      const ids = (m.data ?? []).map((x) => x.user_id);
      const prof = await supabase.from("profiles").select("id, display_name").in("id", ids);
      const names = Object.fromEntries((prof.data ?? []).map((x) => [x.id, x.display_name]));
      return { name: c.data.name, members: m.data ?? [], progress: p.data ?? [], names };
    },
  });

  if (loading || (user && !data)) return <div className="min-h-screen bg-hero" />;
  if (!user || !data) return <div className="p-10 text-center"><Link to="/" className="text-primary underline">{t("auth.signIn")}</Link></div>;

  // Who finished first each day
  const firsts: Record<string, string> = {};
  for (const r of [...data.progress].sort((a, b) => a.completed_at.localeCompare(b.completed_at))) firsts[r.day] ??= r.user_id;

  const rows = data.members.map((m) => {
    const mine = data.progress.filter((p) => p.user_id === m.user_id).map((p) => p.day);
    const done = Math.max(0, m.current_page - 1);
    return {
      id: m.user_id,
      name: data.names[m.user_id] ?? t("circle.friend"),
      daysSet: new Set(mine),
      completed: mine.length,
      streak: streak(mine),
      firsts: Object.values(firsts).filter((u) => u === m.user_id).length,
      pct: Math.round((done / TOTAL_UNITS) * 100),
      next: quarterLabel(Math.min(m.current_page, TOTAL_UNITS), lang),
    };
  }).sort((a, b) => b.completed - a.completed || b.streak - a.streak);

  const groupRate = rows.length ? Math.round((data.progress.length / (rows.length * DAYS)) * 100) : 0;
  const today = todayKey();

  return (
    <main className="min-h-screen pattern-dots">
      <header className="bg-hero px-6 pb-20 pt-8 text-primary-foreground">
        <div className="mx-auto max-w-3xl">
          <Link to="/circle/$id" params={{ id }} className="inline-flex items-center gap-1 text-sm opacity-80 hover:opacity-100">
            <ArrowLeft className="size-4 rtl:rotate-180" /> {data.name}
          </Link>
          <LanguageSwitcher className="float-end" />
          <h1 className="mt-6 text-4xl font-bold">{t("report.title")}</h1>
          <p className="mt-1 opacity-80">{t("report.sub", { days: DAYS, n: groupRate })}</p>
        </div>
      </header>

      <div className="mx-auto -mt-12 max-w-3xl space-y-4 px-6 pb-16">
        {rows.map((r) => (
          <section key={r.id} className="rounded-2xl bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold">{r.name}{r.id === user.id && t("circle.you")}</h2>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-accent-foreground">
                <Flame className="size-4 text-accent" /> {t("report.streak", { n: r.streak })}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              <Stat label={t("report.daysDone")} value={`${r.completed}/${DAYS}`} />
              <Stat label={t("report.firsts")} value={String(r.firsts)} />
              <Stat label={t("report.ofTafsir")} value={`${r.pct}%`} />
            </div>
            <Progress value={r.pct} className="mt-4" />
            <p className="mt-1 text-xs text-muted-foreground">{t("report.next", { next: r.next })}</p>
            <div className="mt-4 grid grid-cols-[repeat(15,minmax(0,1fr))] gap-1" aria-label="Daily completion, last 30 days">
              {days.map((d) => (
                <span key={d} title={d}
                  className={`aspect-square rounded-sm ${r.daysSet.has(d) ? (firsts[d] === r.id ? "bg-accent" : "bg-primary") : "bg-muted"} ${d === today ? "ring-1 ring-ring" : ""}`} />
              ))}
            </div>
          </section>
        ))}
        <p className="text-center text-xs text-muted-foreground">{t("report.legend")}</p>
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <p className="text-lg font-bold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
