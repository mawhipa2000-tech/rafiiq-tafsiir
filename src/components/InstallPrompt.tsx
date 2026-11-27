import { useEffect, useState } from "react";
import { useLocation } from "@tanstack/react-router";
import { Download, Share, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { showInstallOffer } from "@/lib/install-offer";
import { useT } from "@/lib/i18n";

/**
 * Offers "add to home screen" once per device.
 *
 * Android/Chrome fires `beforeinstallprompt`, which we can trigger ourselves.
 * iOS Safari never fires it, so there we explain the Share → Add to Home Screen
 * route instead. The bar is dismissed on install, on close, or once it has
 * already been shown on this device.
 */

const DISMISS_KEY = "installPromptDismissed";

type PromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export function InstallPrompt() {
  const { t } = useT();
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  const path = useLocation({ select: (l) => l.pathname });
  const { user } = useAuth();

  // The offer never lands on the sign-in card: see showInstallOffer.
  const offerAllowed = showInstallOffer(path, !!user);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY)) return;
    const nav = navigator as Navigator & { standalone?: boolean };
    if (window.matchMedia("(display-mode: standalone)").matches || nav.standalone) return;
    setHidden(false);

    if (
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream
    ) {
      setIos(true);
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (hidden || !offerAllowed || (!prompt && !ios)) return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setHidden(true);
  }

  async function install() {
    if (prompt) {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") toast.success(t("install.adding"));
      dismiss();
      return;
    }
    toast(t("install.ios"), {
      description: t("install.iosSub"),
    });
  }

  return (
    <div className="relative z-40 flex items-center justify-center gap-2 bg-hero px-4 py-2 text-primary-foreground">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-foreground/10">
        {prompt ? <Download className="size-3.5" /> : <Share className="size-3.5" />}
      </span>
      <button
        onClick={install}
        className="text-xs font-medium underline-offset-4 hover:underline sm:text-sm"
      >
        {t("install.cta")}
      </button>
      <button
        onClick={dismiss}
        aria-label={t("install.dismiss")}
        className="grid size-6 shrink-0 place-items-center rounded-full text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
