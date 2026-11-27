import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Check, Crown, Heart, Share2, BarChart3 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { PortionPicker } from "@/components/PortionPicker";
import { Progress } from "@/components/ui/progress";
import { TOTAL_UNITS as TOTAL_PAGES, amountLabel, portionFor, rangeLabel, rankFinishers, todayKey } from "@/lib/portion";
import { useT } from "@/lib/i18n";
import { LessonTicks } from "@/components/LessonTicks";
import { WeeklyAwards } from "@/components/WeeklyAwards";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const Route = createFileRoute("/circle/$id")({
  head: () => ({
    meta: [
      { title: "Today's portion — Rafiq at-Tafsir" },
      { name: "description", content: "See who in your circle has finished today's tafsir portion." },
      { property: "og:title", content: "Today's portion — Rafiq at-Tafsir" },
      { property: "og:description", content: "See who in your circle has finished today's tafsir portion." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CirclePage,
});

function CirclePage() {
  const { id } = Route.useParams();
  const { user, loading } = useAuth();
  const qc = useQueryClient();
  const { t, lang } = useT();
  const day = todayKey();

  const { data } = useQuery({
    queryKey: ["circle", id, day],
    enabled: !!user,
    refetchInterval: 15000,
    queryFn: async () => {
      const [c, m, p, ch] = await Promise.all([
        supabase.from("circles").select("*").eq("id", id).single(),
        supabase.from("circle_members").select("*").eq("circle_id", id),
        supabase.from("progress").select("*").eq("circle_id", id).eq("day", day),
        supabase.from("cheers").select("*").eq("circle_id", id).eq("day", day),
      ]);
      if (c.error) throw c.error;
      const ids = (m.data ?? []).map((x) => x.user_id);
      const prof = await supabase.from("profiles").select("id, display_name").in("id", ids);
      const names = Object.fromEntries((prof.data ?? []).map((x) => [x.id, x.display_name]));
      return { circle: c.data, members: m.data ?? [], progress: p.data ?? [], cheers: ch.data ?? [], names };
    },
  });

  if (loading || !data) return <div className="min-h-screen bg-hero" />;
  if (!user) return <div className="p-10 text-center"><Link to="/" className="text-primary underline">{t("auth.signIn")}</Link></div>;

  const { circle, members, progress, cheers, names } = data;
  const me = members.find((m) => m.user_id === user.id);
  const mine = progress.find((p) => p.user_id === user.id);
  const portion = portionFor(mine ? mine.from_page : me?.current_page ?? 1, circle.daily_pages);
  const finishers = rankFinishers(progress);
  const pending = members.filter((m) => !progress.some((p) => p.user_id === m.user_id));
  const refresh = () => qc.invalidateQueries({ queryKey: ["circle", id] });

  async function markDone() {
    if (!me) return;
    const { error } = await supabase.from("progress").insert({
      circle_id: id, user_id: user!.id, day, from_page: portion.from, to_page: portion.to,
    });
    if (error) { toast.error(error.message); return; }
    await supabase.from("circle_members").update({ current_page: Math.min(portion.to + 1, TOTAL_PAGES) })
      .eq("circle_id", id).eq("user_id", user!.id);
    toast.success(finishers.length === 0 ? t("circle.first") : t("circle.complete"));
    refresh();
  }

  async function cheer(to: string) {
    const { error } = await supabase.from("cheers").insert({ circle_id: id, from_user: user!.id, to_user: to, day });
    if (error) { toast.error(t("circle.already")); return; }
    refresh();
  }

  return (
    <main className="min-h-screen pattern-dots">
      <header className="bg-hero px-6 pb-20 pt-8 text-primary-foreground">
        <div className="mx-auto max-w-3xl">
          <Link to="/circles" className="inline-flex items-center gap-1 text-sm opacity-80 hover:opacity-100"><ArrowLeft className="size-4 rtl:rotate-180" /> {t("circle.back")}</Link>
          <Link to="/circle/$id/report" params={{ id }} className="float-end inline-flex items-center gap-1 text-sm opacity-80 hover:opacity-100"><BarChart3 className="size-4" /> {t("circle.report")}</Link>
          <LanguageSwitcher className="float-end me-4" />
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <h1 className="text-4xl font-bold">{circle.name}</h1>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={async () => {
                const url = `${window.location.origin}/join/${circle.invite_code}`;
                const text = t("circle.inviteText", { name: circle.name });
                if (navigator.share) { try { await navigator.share({ title: circle.name, text, url }); return; } catch { /* cancelled */ } }
                await navigator.clipboard.writeText(url);
                toast.success(t("circle.copied"));
              }}>
                <Share2 /> {t("circle.invite")}
              </Button>
              <a className="inline-flex items-center gap-1.5 rounded-md border border-primary-foreground/30 px-3 text-sm"
                href={`https://wa.me/?text=${encodeURIComponent(`${t("circle.inviteText", { name: circle.name })}: ${typeof window !== "undefined" ? window.location.origin : ""}/join/${circle.invite_code}`)}`}
                target="_blank" rel="noreferrer">WhatsApp</a>
              <span className="inline-flex items-center gap-1 text-sm opacity-80">{t("circle.code")} <b className="tracking-widest text-accent">{circle.invite_code}</b></span>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto -mt-12 max-w-3xl space-y-6 px-6 pb-16">
        <section className="rounded-2xl bg-card p-6 shadow-soft">
          <p className="text-sm uppercase tracking-wider text-muted-foreground">{t("circle.yourPortion")}</p>
          <p className="mt-1 text-2xl font-bold">{rangeLabel(portion.from, portion.to, lang)}</p>
          <p className="text-sm text-muted-foreground">{t("circle.today", { amount: amountLabel(circle.daily_pages, lang) })}</p>
          <Progress value={((mine ? mine.to_page : (me?.current_page ?? 1) - 1) / TOTAL_PAGES) * 100} className="mt-4" />
          <p className="mt-2 text-xs text-muted-foreground">
            {t("circle.pct", { n: Math.round(((mine ? mine.to_page : (me?.current_page ?? 1) - 1) / TOTAL_PAGES) * 100) })}
          </p>
          {mine ? (
            <p className="mt-5 inline-flex items-center gap-2 font-medium text-primary"><Check className="size-5" /> {t("circle.done")}</p>
          ) : (
            <Button size="lg" className="mt-5" onClick={markDone}>{t("circle.finish")}</Button>
          )}
        </section>

        <WeeklyAwards circleId={id} userId={user.id} names={names} />

        <LessonTicks circleId={id} userId={user.id} names={names} />

        <PortionPicker circleId={id} current={circle.daily_pages} isOwner={circle.owner_id === user.id} onChanged={refresh} />

        <section className="rounded-2xl bg-card p-6 shadow-soft">
          <h2 className="text-xl font-semibold">{t("circle.finished")}</h2>
          {finishers.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{t("circle.nobody")}</p>}
          <ol className="mt-4 space-y-2">
            {finishers.map((f, i) => {
              const count = cheers.filter((c) => c.to_user === f.user_id).length;
              const cheered = cheers.some((c) => c.to_user === f.user_id && c.from_user === user.id);
              return (
                <li key={f.id} className={`flex items-center gap-3 rounded-xl p-3 ${i === 0 ? "bg-accent/20 ring-1 ring-accent" : "bg-muted"}`}>
                  <span className="grid size-9 place-items-center rounded-full bg-card font-bold">
                    {i === 0 ? <Crown className="size-5 text-accent" /> : i + 1}
                  </span>
                  <div className="flex-1">
                    <p className="font-semibold">{names[f.user_id] ?? t("circle.friend")}{f.user_id === user.id && t("circle.you")}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(f.completed_at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" })} · {rangeLabel(f.from_page, f.to_page, lang)}
                    </p>
                  </div>
                  {f.user_id !== user.id ? (
                    <Button size="sm" variant={cheered ? "secondary" : "outline"} disabled={cheered} onClick={() => cheer(f.user_id)}>
                      <Heart className={cheered ? "fill-current" : ""} /> {count}
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground"><Heart className="size-4" /> {count}</span>
                  )}
                </li>
              );
            })}
          </ol>
          {pending.length > 0 && (
            <p className="mt-5 text-sm text-muted-foreground">
              {t("circle.still", { names: pending.map((m) => names[m.user_id] ?? t("circle.friend")).join(lang === "ar" ? "، " : ", ") })}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}
