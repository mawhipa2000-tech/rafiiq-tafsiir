import { useEffect, useState } from "react";

import { BrandMark } from "@/components/BrandMark";
import { useT } from "@/lib/i18n";

/**
 * Branded opening screen.
 *
 * It paints with the server-rendered shell, waits for the display fonts to be
 * ready (so the Arabic name never jumps), holds for a short beat, then fades
 * away. It only mounts once, at the root, so it appears on a cold open and
 * never between in-app navigations.
 */

const MIN_MS = 1600;
const FADE_MS = 550;
const FONT_WAIT_MS = 1200;

type Phase = "shown" | "fading" | "gone";

export function SplashScreen() {
  const { t } = useT();
  const [phase, setPhase] = useState<Phase>("shown");

  useEffect(() => {
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hold = reduce ? 500 : MIN_MS;
    const started = performance.now();
    let cancelled = false;

    const close = () => {
      if (cancelled) return;
      const left = Math.max(0, hold - (performance.now() - started));
      window.setTimeout(() => {
        if (cancelled) return;
        setPhase("fading");
        window.setTimeout(() => {
          if (!cancelled) setPhase("gone");
        }, reduce ? 0 : FADE_MS);
      }, left);
    };

    // Never let a slow font hold the screen shut.
    const fonts = document.fonts?.ready ?? Promise.resolve();
    Promise.race([fonts, new Promise((resolve) => window.setTimeout(resolve, FONT_WAIT_MS))]).then(
      () => {
        close();
      },
    );

    return () => {
      cancelled = true;
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      className="splash-root"
      data-state={phase}
      role="status"
      aria-live="polite"
      aria-label="Opening Rafiq at-Tafsir"
    >
      <div className="pattern-dots absolute inset-0 opacity-30" aria-hidden="true" />
      <div className="relative flex flex-col items-center gap-5 px-8 text-center">
        <BrandMark variant="light" className="splash-mark w-40 h-auto max-w-[46vw]" />
        <p className="splash-rise-2 text-xs font-medium uppercase tracking-[0.35em] text-primary-foreground/70">
          {t("tagline")}
        </p>
        <div className="splash-bar splash-rise-3" aria-hidden="true" />
      </div>
    </div>
  );
}
