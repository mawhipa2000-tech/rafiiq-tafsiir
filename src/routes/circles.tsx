import { createFileRoute, Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { BookOpen, Crown, Flame, LogOut, Plus, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PORTION_OPTIONS, amountLabel, quarterLabel, streak } from "@/lib/portion";
import { useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { DonateBox } from "@/components/DonateBox";

export const Route = createFileRoute("/circles")({
  head: () => ({
    meta: [
      { title: "Your circles — Rafiq at-Tafsir" },
      { name: "description", content: "All your tafsir circles: today's portion, where you are, and new circles to start or join." },
      { property: "og:title", content: "Your circles — Rafiq at-Tafsir" },
      { property: "og:description", content: "All your tafsir circles in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CirclesPage,
});

function CirclesPage() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-hero" />;
  if (!user) return <Navigate to="/" replace />;
  return <Circles userId={user.id} />;
}

function Circles({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { t, lang } = useT();
  // Finish an invite that started before sign-in (e.g. Google sign-in returns here).
  useEffect(() => {
    const pending = localStorage.getItem("pendingJoinCode");
    if (pending) navigate({ to: "/join/$code", params: { code: pending }, replace: true });
  }, [navigate]);
  const [name, setName] = useState("");
  const [pages, setPages] = useState(4);
  const [code, setCode] = useState("");

  const { data: circles = [] } = useQuery({
    queryKey: ["circles", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("circle_members")
        .select("current_page, circles(id, name, daily_pages, invite_code)")
        .eq("user_id", userId);
      if (error) throw error;
      return data;
    },
  });

  const ids = circles.map((c) => c.circles?.id).filter((x): x is string => !!x);
  const { data: stats } = useQuery({
    queryKey: ["circle-stats", ids],
    enabled: ids.length > 0,
    queryFn: async () => {
      const since = new Date(); since.setDate(since.getDate() - 90);
      const [{ data: prog }, { data: mem }] = await Promise.all([
        supabase.from("progress").select("circle_id, user_id, day").in("circle_id", ids).gte("day", since.toISOString().slice(0, 10)),
        supabase.from("circle_members").select("circle_id, user_id").in("circle_id", ids),
      ]);
      const uids = [...new Set((mem ?? []).map((m) => m.user_id))];
      const { data: profs } = await supabase.from("profiles").select("id, display_name").in("id", uids);
      const nameOf = new Map((profs ?? []).map((p) => [p.id, p.display_name]));
      const out: Record<string, { mine: number; top?: { name: string; streak: number } }> = {};
      for (const id of ids) {
        const members = (mem ?? []).filter((m) => m.circle_id === id);
        let top: { name: string; streak: number; days: number } | undefined;
        let mine = 0;
        for (const m of members) {
          const days = (prog ?? []).filter((p) => p.circle_id === id && p.user_id === m.user_id).map((p) => p.day);
          const s = streak(days);
          if (m.user_id === userId) mine = s;
          if (!top || s > top.streak || (s === top.streak && days.length > top.days)) {
            top = { name: nameOf.get(m.user_id) || "—", streak: s, days: days.length };
          }
        }
        out[id] = { mine, ...(top && top.days > 0 ? { top } : {}) };
      }
      return out;
    },
  });

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.from("circles").insert({ name, daily_pages: pages }).select().single();
    if (error) { toast.error(error.message); return; }
    const m = await supabase.from("circle_members").insert({ circle_id: data.id, user_id: userId });
    if (m.error) { toast.error(m.error.message); return; }
    qc.invalidateQueries({ queryKey: ["circles"] });
    navigate({ to: "/circle/$id", params: { id: data.id } });
  }

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase.rpc("join_circle", { _code: code });
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["circles"] });
    navigate({ to: "/circle/$id", params: { id: data } });
  }

  return (
    <main className="min-h-screen pattern-dots">
      <header className="bg-hero px-6 pb-16 pt-8 text-primary-foreground">
        <div className="mx-auto flex max-w-3xl items-center justify-between">
          <BrandMark variant="light" className="w-24 h-auto" />
          <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Button variant="ghost" size="sm" className="hover:bg-primary-foreground/10 hover:text-primary-foreground" onClick={async () => { qc.clear(); await supabase.auth.signOut(); navigate({ to: "/", replace: true }); }}>
            <LogOut className="rtl:rotate-180" /> {t("circles.signOut")}
          </Button>
          </div>
        </div>
        <h1 className="mx-auto mt-8 max-w-3xl text-4xl font-bold">{t("circles.title")}</h1>
      </header>
      <div className="mx-auto -mt-10 max-w-3xl space-y-6 px-6 pb-16">
        <div className="space-y-3">
          {circles.length === 0 && (
            <div className="rounded-2xl bg-card p-6 text-muted-foreground shadow-soft">{t("circles.empty")}</div>
          )}
          {circles.map((c) => c.circles && (
            <Link key={c.circles.id} to="/circle/$id" params={{ id: c.circles.id }}
              className="flex items-center gap-4 rounded-2xl bg-card p-5 shadow-soft transition hover:-translate-y-0.5">
              <span className="grid size-12 place-items-center rounded-xl bg-secondary text-primary"><BookOpen /></span>
              <div className="flex-1">
                <h3 className="text-xl font-semibold">{c.circles.name}</h3>
                <p className="text-sm text-muted-foreground">{t("circles.line", { amount: amountLabel(c.circles.daily_pages, lang), next: quarterLabel(c.current_page, lang) })}</p>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span className="flex items-center gap-1 text-primary"><Flame className="size-4 text-accent" /> {t("circles.streak", { n: stats?.[c.circles.id]?.mine ?? 0 })}</span>
                  {stats?.[c.circles.id]?.top && (
                    <span className="flex items-center gap-1 text-muted-foreground"><Crown className="size-4 text-accent" /> {t("circles.top", { name: stats[c.circles.id]!.top!.name, n: stats[c.circles.id]!.top!.streak })}</span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <form onSubmit={create} className="space-y-3 rounded-2xl bg-card p-5 shadow-soft">
            <h3 className="flex items-center gap-2 text-lg font-semibold"><Plus className="size-5" /> {t("circles.new")}</h3>
            <Input placeholder={t("circles.namePh")} required value={name} onChange={(e) => setName(e.target.value)} />
            <div className="space-y-1.5">
              <p className="text-sm text-muted-foreground">{t("circles.dailyPortion")}</p>
              <div className="grid grid-cols-4 gap-1.5">
                {PORTION_OPTIONS.map((o) => (
                  <Button key={o.units} type="button" size="sm" variant={pages === o.units ? "default" : "outline"} onClick={() => setPages(o.units)}>
                    {amountLabel(o.units, lang)}
                  </Button>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full">{t("circles.create")}</Button>
          </form>
          <form onSubmit={join} className="space-y-3 rounded-2xl bg-card p-5 shadow-soft">
            <h3 className="flex items-center gap-2 text-lg font-semibold"><Users className="size-5" /> {t("circles.join")}</h3>
            <Input placeholder={t("circles.codePh")} required value={code} onChange={(e) => setCode(e.target.value)} className="uppercase tracking-widest" />
            <Button type="submit" variant="secondary" className="w-full">{t("circles.joinBtn")}</Button>
          </form>
        </div>
        <DonateBox />
      </div>
    </main>
  );
}

