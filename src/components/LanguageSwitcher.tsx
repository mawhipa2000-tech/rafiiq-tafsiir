import { Languages } from "lucide-react";
import { LANGS, setLang, useT, type Lang } from "@/lib/i18n";

/** Compact language picker for the deep green headers. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { t, lang } = useT();
  return (
    <label className={`inline-flex items-center gap-1.5 text-sm opacity-90 ${className}`}>
      <Languages className="size-4" aria-hidden="true" />
      <span className="sr-only">{t("lang.label")}</span>
      <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}
        className="cursor-pointer rounded-md border border-primary-foreground/30 bg-transparent px-2 py-1 text-sm text-primary-foreground [&>option]:text-foreground">
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
