import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PORTION_OPTIONS, amountLabel, clampPortion } from "@/lib/portion";
import { useT } from "@/lib/i18n";
import { suggestPortion, type PortionSuggestion } from "@/lib/suggest.functions";

export function PortionPicker({ circleId, current, isOwner, onChanged }: {
  circleId: string; current: number; isOwner: boolean; onChanged: () => void;
}) {
  const { t, lang } = useT();
  const suggest = useServerFn(suggestPortion);
  const [busy, setBusy] = useState(false);
  const [custom, setCustom] = useState("");
  const customValid = /^\d+$/.test(custom) && Number(custom) >= 1 && Number(custom) <= 240;
  const [s, setS] = useState<PortionSuggestion | null>(null);

  async function ask() {
    setBusy(true);
    try { setS(await suggest({ data: { circleId, lang } })); }
    catch { setS({ ok: false, error: t("picker.noSuggest") }); }
    setBusy(false);
  }

  async function choose(units: number) {
    const { error } = await supabase.from("circles").update({ daily_pages: units }).eq("id", circleId);
    if (error) { toast.error(error.message); return; }
    toast.success(t("picker.set", { amount: amountLabel(units, lang) }));
    onChanged();
  }

  const suggested = s?.ok ? s.units : null;

  return (
    <section className="rounded-2xl bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t("picker.title")}</h2>
        <Button size="sm" variant="outline" onClick={ask} disabled={busy}>
          <Sparkles /> {busy ? t("picker.thinking") : t("picker.suggest")}
        </Button>
      </div>
      {s && (
        <div className={`mt-4 rounded-xl p-4 text-sm ${s.ok ? "bg-accent/15 ring-1 ring-accent/50" : "bg-muted text-muted-foreground"}`}>
          {s.ok ? (<><p className="font-semibold">{t("picker.suggested", { amount: amountLabel(s.units, lang) })}</p><p className="mt-1">{s.reason}</p></>) : s.error}
        </div>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PORTION_OPTIONS.map((o) => (
          <Button key={o.units} variant={current === o.units ? "default" : "outline"} disabled={!isOwner}
            className={suggested === o.units && current !== o.units ? "ring-2 ring-accent" : ""}
            onClick={() => choose(o.units)}>
            {amountLabel(o.units, lang)}{suggested === o.units && " ✦"}
          </Button>
        ))}
      </div>
      {isOwner && (
        <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (customValid) { choose(clampPortion(Number(custom))); setCustom(""); } }}>
          <label htmlFor="custom-portion" className="text-sm text-muted-foreground">{t("picker.custom")}</label>
          <Input id="custom-portion" type="number" min={1} max={240} inputMode="numeric" placeholder="e.g. 3" value={custom}
            onChange={(e) => setCustom(e.target.value)} className="w-28" />
          <span className="text-sm text-muted-foreground">{!custom ? t("picker.unit") : customValid ? t("picker.equals", { amount: amountLabel(Number(custom), lang) }) : t("picker.invalid")}</span>
          <Button type="submit" size="sm" disabled={!customValid}>{t("picker.setBtn")}</Button>
        </form>
      )}
      {!PORTION_OPTIONS.some((o) => o.units === current) && (
        <p className="mt-3 text-sm">{t("picker.current", { amount: amountLabel(current, lang) })}</p>
      )}
      {!isOwner && <p className="mt-3 text-xs text-muted-foreground">{t("picker.ownerOnly")}</p>}
    </section>
  );
}
