import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

// Fixed donation amount in USD.
export const DONATION_USD = 0.5;
const GATEWAY = "https://api.sifalopay.com/gateway/";
const CHECKOUT = "https://pay.sifalo.com/checkout/";

export const startDonation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { origin: string }) => ({ origin: z.string().url().parse(input.origin) }))
  .handler(async ({ data, context }): Promise<{ ok: true; url: string } | { ok: false; error: string }> => {
    const user = process.env["SIFALO_API_USER"];
    const key = process.env["SIFALO_API_KEY"];
    if (!user || !key) return { ok: false, error: "Donations are not set up yet." };
    const orderId = `don-${context.userId.slice(0, 8)}-${Date.now()}`;
    try {
      const res = await fetch(GATEWAY, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Basic ${btoa(`${user}:${key}`)}` },
        body: JSON.stringify({
          amount: DONATION_USD.toFixed(2), gateway: "checkout", currency: "USD", channel: "web",
          order_id: orderId, return_url: `${data.origin}/donate`, url: data.origin,
        }),
      });
      const body = (await res.json()) as { key?: string; token?: string; response?: string };
      if (!body.key || !body.token) {
        console.error("Sifalo start failed", res.status, body);
        return { ok: false, error: "Could not open the payment page. Please try again." };
      }
      return { ok: true, url: `${CHECKOUT}?key=${encodeURIComponent(body.key)}&token=${encodeURIComponent(body.token)}` };
    } catch (e) {
      console.error("Sifalo start error", e);
      return { ok: false, error: "Could not reach the payment service." };
    }
  });

export const verifyDonation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { sid: string }) => ({ sid: z.string().min(1).max(200).parse(input.sid) }))
  .handler(async ({ data }): Promise<{ paid: boolean }> => {
    try {
      const res = await fetch(`${GATEWAY}verify.php`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sid: data.sid }),
      });
      const body = (await res.json()) as { code?: string | number; status?: string };
      return { paid: String(body.code) === "601" || String(body.status).toLowerCase() === "success" };
    } catch (e) {
      console.error("Sifalo verify error", e);
      return { paid: false };
    }
  });
