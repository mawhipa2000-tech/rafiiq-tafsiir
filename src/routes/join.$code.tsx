import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { AuthCard } from "@/components/AuthCard";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const PENDING_JOIN_KEY = "pendingJoinCode";

export const Route = createFileRoute("/join/$code")({
  head: () => ({
    meta: [
      { title: "You're invited to a tafsir circle — Rafiq at-Tafsir" },
      { name: "description", content: "Join your friends' tafsir circle and read a daily portion together." },
      { property: "og:title", content: "You're invited to a tafsir circle" },
      { property: "og:description", content: "Join your friends and read a daily tafsir portion together." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { code } = Route.useParams();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { t } = useT();
  const [error, setError] = useState<string | null>(null);
  const tried = useRef(false);

  useEffect(() => {
    localStorage.setItem(PENDING_JOIN_KEY, code);
  }, [code]);

  useEffect(() => {
    if (!user || tried.current) return;
    tried.current = true;
    supabase.rpc("join_circle", { _code: code }).then(({ data, error: e }) => {
      localStorage.removeItem(PENDING_JOIN_KEY);
      if (e || !data) { setError(t("join.invalid")); return; }
      navigate({ to: "/circle/$id", params: { id: data }, replace: true });
    });
  }, [user, code, navigate, t]);

  return (
    <main className="grid min-h-screen bg-hero lg:grid-cols-2">
      <section className="flex flex-col justify-center gap-5 px-8 py-16 text-primary-foreground lg:px-16">
        <LanguageSwitcher className="self-start" />
        <BrandMark variant="light" className="w-44 h-auto" />
        <h1 className="text-4xl font-bold leading-tight lg:text-5xl">{t("join.title")}</h1>
        <ol className="space-y-2 text-lg opacity-85">
          <li>{t("join.s1")}</li>
          <li>{t("join.s2")}</li>
          <li>{t("join.s3")}</li>
        </ol>
      </section>
      <section className="flex items-center justify-center px-6 pb-16 lg:pb-0">
        {loading ? null : error ? (
          <div className="max-w-sm rounded-2xl bg-card p-6 text-center shadow-soft">
            <p>{error}</p>
            <Button className="mt-4" onClick={() => navigate({ to: "/circles" })}>{t("join.toCircles")}</Button>
          </div>
        ) : user ? (
          <div className="rounded-2xl bg-card p-6 shadow-soft">{t("join.joining")}</div>
        ) : (
          <AuthCard defaultMode="up" />
        )}
      </section>
    </main>
  );
}
