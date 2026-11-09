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

## Project rules
- All patient/diagnostic data is mock data in `src/lib/retina-data.ts`, shared app-wide via `RetinaProvider` (`src/lib/retina-store.tsx`) mounted in `__root.tsx`; no backend so the terminal works out of the box.
- Sign-in is a mock session in `RetinaProvider` (kept in sessionStorage); signed-in pages live under the pathless `_clinic` layout, which guards the session and owns the header/step tracker and page-transition wrapper.
- Report tabs are driven by the `tab` search param so each tab is linkable.
- Risk tier is always derived from `classifyRisk` (peak disease probability) so banners, badges and records stay consistent; tests live in `src/lib/retina-data.test.ts`.
