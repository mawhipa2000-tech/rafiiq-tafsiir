<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Circle membership checks go through the security-definer `public.is_member` function; joining uses the `join_circle` RPC so invite codes are never readable by non-members.
- Portions are counted in quarter-hizb units; the `daily_pages`, `current_page`, `from_page`, `to_page` columns hold quarter-hizb counts/indexes (1–240). Math lives in `src/lib/portion.ts` (tested) so the UI and rules stay in one place.
- AI calls go through Lovable AI Gateway (Responses API) via `src/lib/ai-gateway.server.ts`, invoked only from authenticated server functions so the key and prompts stay server-side.
- The app shell in `src/routes/__root.tsx` mounts the opening splash (`src/components/SplashScreen.tsx`) and the home-screen install offer (`src/components/InstallPrompt.tsx`); keep both mounted, and keep the offer's placement rule in `src/lib/install-offer.ts` (tested) instead of inline in the component.
- PWA install assets live in `public/` (`manifest.webmanifest`, `icons/`, `apple-touch-icon.png`); the manifest's `background_color` and `theme_color` must keep matching the splash background so the install splash reads as one screen.
- The brand logo is rendered only through `src/components/BrandMark.tsx`, which picks the ink variant for the surface it sits on (pale lettering for the deep green headers and splash, deep green lettering for parchment); size it with a width class so flex layouts cannot stretch it out of proportion.
- Interface text comes from the en/so/ar dictionaries in `src/lib/i18n.ts` via `useT()` (the chosen language is saved per device and sets page direction); portion labels take the language as an argument, so new UI strings must be added to all three dictionaries.
- `/` is the public home page for visitors; signed-in users are sent to `/circles`, which lists their groups.
