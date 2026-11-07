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

- No backend: all data (audio Blobs + metadata) lives in IndexedDB via `src/lib/sound-db.ts`; never call an online API for normal app use — the app must work fully offline.
- Store the real file bytes (`file.arrayBuffer()` → Blob), never file paths or object URLs — picker files on Android are temporary.
- All playback goes through the single engine in `src/lib/player.ts` so one sound plays at a time and STOP ALL stops everything.
- Service worker comes from vite-plugin-pwa (generateSW, `outDir: dist/client` because published static files are served from there) and is registered only by `src/lib/pwa.ts`, which refuses dev/iframe/preview hosts — keeps the Lovable preview free of stale caches.
- Pages use NetworkFirst caching; `src/lib/pwa.ts` pre-warms every app page so any screen opens offline — add new routes to its page list.
- Fonts are bundled via @fontsource (not Google Fonts links) so they are precached for offline use.
