import { HandHeart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";

// The owner's own Sifalo Pay payment link for the $0.50 donation.
const DONATE_LINK = "https://sifalo.co/weqa";

export function DonateBox() {
  const { t } = useT();
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl bg-card p-5 shadow-soft">
      <span className="grid size-12 place-items-center rounded-xl bg-accent/20 text-accent"><HandHeart /></span>
      <div className="flex-1 min-w-48">
        <h3 className="text-lg font-semibold">{t("donate.title")}</h3>
        <p className="text-sm text-muted-foreground">{t("donate.sub")}</p>
      </div>
      <Button asChild>
        <a href={DONATE_LINK} target="_blank" rel="noreferrer">{t("donate.btn")}</a>
      </Button>
    </section>
  );
}
