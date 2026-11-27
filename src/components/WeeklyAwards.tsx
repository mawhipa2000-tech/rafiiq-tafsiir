import { useQuery } from "@tanstack/react-query";
import { Coins, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useT } from "@/lib/i18n";
import { weeklyAwards } from "@/lib/weekly";

const MEDALS = ["🥇", "🥈", "🥉"];

export function WeeklyAwards({ circleId, userId, names }: { circleId: string; userId: string; names: Record<string, string | null> }) {
  const { t } = useT();
  const { data } = useQuery({
    queryKey: ["weekly", circleId],
    queryFn: async () => {
      const { data, error } = await supabase.from("progress").select("user_id, day, completed_at").eq("circle_id", circleId);
      if (error) throw error;
      return weeklyAwards(data ?? []);
    },
  });
  if (!data) return null;
  const name = (id: string) => (names[id] ?? t("circle.friend")) + (id === userId ? t("circle.you") : "");
  const board = Object.entries(data.coins).sort((a, b) => b[1] - a[1]);

  return (
    <section className="rounded-2xl border border-accent/40 bg-card p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><Trophy className="size-5 text-accent" /> {t("weekly.title")}</h2>
      {data.top.length === 0 ? (
        <p className="mt-2 text-muted-foreground">{t("weekly.none")}</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">{t("weekly.sub", { week: data.lastWeek ?? "" })}</p>
          <ol className="mt-4 space-y-2">
            {data.top.map((p, i) => (
              <li key={p.user_id} className="flex items-center gap-3 rounded-xl bg-secondary/60 px-4 py-3">
                <span className="text-2xl">{MEDALS[i]}</span>
                <span className="flex-1 font-semibold">{name(p.user_id)}</span>
                <span className="text-sm text-muted-foreground">{t("weekly.days", { n: p.days })}</span>
                <span className="flex items-center gap-1 font-semibold text-primary"><Coins className="size-4 text-accent" />+{p.coins}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-center font-medium text-primary">{t("weekly.congrats")}</p>
        </>
      )}
      {board.length > 0 && (
        <div className="mt-5 border-t pt-4">
          <h3 className="flex items-center gap-2 font-semibold"><Coins className="size-4 text-accent" /> {t("weekly.total")}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {board.map(([id, c]) => (
              <li key={id} className="flex justify-between"><span>{name(id)}</span><span className="font-semibold">{t("weekly.coins", { n: c })}</span></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
