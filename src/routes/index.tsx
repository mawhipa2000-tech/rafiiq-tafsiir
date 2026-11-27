import { createFileRoute, Navigate } from "@tanstack/react-router";
import { BookOpen, Crown, Flame, Heart, Share2, Users } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { AuthCard } from "@/components/AuthCard";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rafiq at-Tafsir — Daily tafsir with friends" },
      { name: "description", content: "Create a tafsir circle, read a daily portion, and see who finishes first." },
      { property: "og:title", content: "Rafiq at-Tafsir — Daily tafsir with friends" },
      { property: "og:description", content: "Create a tafsir circle, read a daily portion, and see who finishes first." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-hero" />;
  if (!user) return <Landing />;
  return <Navigate to="/circles" replace />;
}

const STEPS = [
  { icon: Users, title: "home.s1t", text: "home.s1" },
  { icon: Share2, title: "home.s2t", text: "home.s2" },
  { icon: BookOpen, title: "home.s3t", text: "home.s3" },
] as const;
const PERKS = [
  { icon: Crown, title: "home.p1t", text: "home.p1" },
  { icon: Heart, title: "home.p2t", text: "home.p2" },
  { icon: Flame, title: "home.p3t", text: "home.p3" },
] as const;

function Landing() {
  const { t } = useT();
  const toAuth = () => document.getElementById("join")?.scrollIntoView({ behavior: "smooth" });
  return (
    <main className="min-h-screen bg-background">
      <section className="bg-hero px-6 py-16 text-primary-foreground sm:py-24">
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
          <LanguageSwitcher className="self-end" />
          <BrandMark variant="light" className="w-36 h-auto" />
          <h1 className="text-4xl font-bold leading-tight sm:text-6xl">{t("home.title")}</h1>
          <p className="max-w-xl text-lg opacity-80">
            {t("home.sub")}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="secondary" onClick={toAuth}>{t("home.start")}</Button>
            <Button size="lg" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10" onClick={toAuth}>{t("home.invite")}</Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-center text-3xl font-semibold">{t("home.how")}</h2>
        <ol className="mt-10 grid gap-6 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-card p-6 shadow-soft">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground"><s.icon className="h-5 w-5" /></span>
                <span className="text-sm font-semibold text-muted-foreground">{t("home.step", { n: i + 1 })}</span>
              </div>
              <h3 className="mt-4 text-xl font-semibold">{t(s.title)}</h3>
              <p className="mt-2 text-muted-foreground">{t(s.text)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-muted/40 px-6 py-16">
        <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
          {PERKS.map((p) => (
            <div key={p.title} className="text-center">
              <p.icon className="mx-auto h-8 w-8 text-accent" />
              <h3 className="mt-3 text-lg font-semibold">{t(p.title)}</h3>
              <p className="mt-1 text-muted-foreground">{t(p.text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="join" className="flex flex-col items-center gap-6 px-6 py-16">
        <h2 className="text-center text-3xl font-semibold">{t("home.join")}</h2>
        <AuthCard defaultMode="up" />
      </section>
    </main>
  );
}
