import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export type PortionSuggestion =
  | { ok: true; units: number; reason: string }
  | { ok: false; error: string };

export const suggestPortion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { circleId: string; lang?: "en" | "so" | "ar" }) => ({
    circleId: z.string().uuid().parse(input.circleId),
    lang: z.enum(["en", "so", "ar"]).catch("en").parse(input.lang),
  }))
  .handler(async ({ data, context }): Promise<PortionSuggestion> => {
    const { supabase } = context;
    const since = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const [c, m, p] = await Promise.all([
      supabase.from("circles").select("daily_pages, created_at").eq("id", data.circleId).single(),
      supabase.from("circle_members").select("user_id, current_page").eq("circle_id", data.circleId),
      supabase.from("progress").select("user_id, day, from_page, to_page").eq("circle_id", data.circleId).gte("day", since),
    ]);
    if (c.error || !c.data) return { ok: false, error: "Circle not found" };

    const members = m.data ?? [];
    const logs = p.data ?? [];
    const days = Math.max(1, Math.min(14, Math.ceil((Date.now() - new Date(c.data.created_at).getTime()) / 864e5)));
    const stats = members.map((mem, i) => {
      const mine = logs.filter((l) => l.user_id === mem.user_id);
      return {
        member: `Member ${i + 1}`,
        position_quarter: mem.current_page,
        days_completed: mine.length,
        quarters_read: mine.reduce((s, l) => s + (l.to_page - l.from_page + 1), 0),
      };
    });

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) return { ok: false, error: "AI is not configured" };

    try {
      const { streamText, Output } = await import("ai");
      const { createGatewayProvider } = await import("./ai-gateway.server");
      const provider = createGatewayProvider(apiKey);
      const result = streamText({
        model: provider.responses("openai/gpt-6-astra"),
        instructions:
          "You coach a small group of friends studying Quran tafsir together. Portions are measured in quarter-hizbs (8 per juz, 240 total). Choose a daily portion from exactly these options: 1 (¼ hizb), 2 (½ hizb), 4 (1 hizb), 8 (1 juz). Aim for a pace the whole group can sustain: if many members miss days, go smaller; if everyone finishes consistently, consider going bigger. Give a warm, encouraging one- or two-sentence reason addressed to the group, written in " + ({ en: "English", so: "Somali", ar: "Arabic" } as const)[data.lang] + ".",
        messages: [{
          role: "user",
          content: JSON.stringify({ current_daily_quarters: c.data.daily_pages, days_observed: days, members: stats }),
        }],
        output: Output.object({
          schema: z.object({ units: z.union([z.literal(1), z.literal(2), z.literal(4), z.literal(8)]), reason: z.string() }),
        }),
        providerOptions: {
          openai: { forceReasoning: true, reasoningEffort: "low", store: false, include: ["reasoning.encrypted_content"] },
        },
      });
      const out = await result.output;
      return { ok: true, units: out.units, reason: out.reason };
    } catch (e) {
      console.error("suggestPortion failed", e);
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 402) return { ok: false, error: "AI credits have run out. Add credits in Settings → Plans & credits." };
      if (status === 429) return { ok: false, error: "Too many requests — try again in a moment." };
      return { ok: false, error: "Couldn't get a suggestion right now." };
    }
  });
