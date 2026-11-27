import logoLight from "@/assets/logo-rafiq-light.png";
import logoDark from "@/assets/logo-rafiq.png";

/**
 * The Rafiq at-Tafsir logo: a gold mihrab arch around an open book, the Arabic
 * name below it and the English name under that.
 *
 * `variant` picks the ink colour for the surface it sits on:
 * - "light" — pale lettering, for the deep green headers and the splash
 * - "dark"  — deep green lettering, for parchment surfaces
 */
export function BrandMark({
  variant = "light",
  className = "",
}: {
  variant?: "light" | "dark";
  className?: string;
}) {
  return (
    <img
      src={variant === "light" ? logoLight : logoDark}
      alt="Rafiq at-Tafsir — رفيق التفسير"
      className={className}
      draggable={false}
    />
  );
}
