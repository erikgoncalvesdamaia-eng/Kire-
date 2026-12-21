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

## KIRE Connect rules
- All DB access goes through server functions in src/lib/connect.functions.ts using supabaseAdmin; tables have RLS with no client policies, so the browser never touches tables directly.
- Event processing (validation, idempotency by event_id, mapping, logging) lives only in src/lib/bridge.server.ts, shared by the simulator and /api/public/events so both paths behave identically.
- /api/public/events authenticates by SHA-256 hash of the Bearer key in api_keys; raw keys are shown once and never stored.
- Field transforms are pure functions in src/lib/mapper.ts, covered by src/test/mapper.test.ts.
- UI is dark-only; colors come from tokens in src/styles.css.
- Sign-in is Google via Lovable Cloud; AuthGate in __root shows the login screen when signed out, and every panel server function uses requireAccess (src/lib/access-middleware.ts), which requires a row in user_roles; roles are assigned by email in the assign_role_by_email DB trigger. Routes have no loaders and pages render only after the browser session loads, because the session lives only in the browser.
