import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { HandHeart } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { verifyDonation } from "@/lib/donate.functions";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/donate")({
  validateSearch: (s: Record<string, unknown>) => ({ sid: typeof s["sid"] === "string" ? s["sid"] : "" }),
  head: () => ({
    meta: [
      { title: "Thank you for your donation — Rafiq at-Tafsir" },
      { name: "description", content: "Confirmation of your donation supporting Rafiq at-Tafsir." },
      { property: "og:title", content: "Thank you — Rafiq at-Tafsir" },
      { property: "og:description", content: "Confirmation of your donation supporting Rafiq at-Tafsir." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DonatePage,
});

function DonatePage() {
  const { sid } = Route.useSearch();
  const { user, loading } = useAuth();
  const { t } = useT();
  const verify = useServerFn(verifyDonation);
  const [state, setState] = useState<"checking" | "paid" | "failed">("checking");
  useEffect(() => {
    if (loading || !user) return;
    if (!sid) { setState("failed"); return; }
    verify({ data: { sid } }).then((r) => setState(r.paid ? "paid" : "failed")).catch(() => setState("failed"));
  }, [sid, user, loading, verify]);
  return (
    <main className="grid min-h-screen place-items-center pattern-dots p-6">
      <div className="max-w-md rounded-2xl bg-card p-8 text-center shadow-soft">
        <HandHeart className="mx-auto size-12 text-accent" />
        <h1 className="mt-4 text-2xl font-bold">
          {state === "checking" ? t("donate.checking") : state === "paid" ? t("donate.thanks") : t("donate.failed")}
        </h1>
        <Link to="/circles" className="mt-6 inline-block text-primary underline">{t("circle.back")}</Link>
      </div>
    </main>
  );
}
