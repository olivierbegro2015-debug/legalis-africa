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

## Application rules

- Keep reusable site layouts and catalogue data outside route files so public pages share consistent content and navigation.
- Store client missions in Lovable Cloud with owner-scoped RLS; clients may request and read missions but cannot approve professional states.
- Keep the new application separate from external platforms; enable integrations only against approved contracts rather than simulated connections.
- Read and update client profile fields through authenticated owner-scoped server functions; keep privilege-bearing roles out of profiles.
- The SANKOFA availability check reads only its public health endpoint; never label health availability as an activated data synchronization.
- Generate mission references and receipt/status events through database triggers so every write path receives the same durable audit trail without periodic polling.
- Receive SANKOFA webhooks only after HMAC verification, timestamp/header/schema validation; store metadata once by delivery ID and do not synchronize unmapped client records.

- Keep the homepage portal entry grounded in implemented account features; never depict fictitious client balances, performance metrics, testimonials, or enabled integrations. This prevents reference artwork from becoming false product claims.
- Mission summaries live in their own reviewer-only table; AI output is saved as a draft and only a user holding the reviewer role (in `user_roles`, granted from the confirmed-email allowlist) can confirm it. This keeps AI text from ever standing in for professional validation.
- Generate a mission summary only from a user action (request submission or the reviewer's regenerate button), never on a schedule or page view, and never let its failure block saving the request.
- French is the reference language: components render text through `t("Phrase française")` from `useT()`, and the other languages live in `src/lib/i18n/<lang>.json` keyed by the French sentence. A new sentence needs an entry in every language file (a test checks the files stay aligned), so untranslated text falls back to French instead of breaking.
- The page language is decided once in the root route (`currentLang`): visitor's saved choice, then official language of their country, then browser language, then French. Server and browser must use that same value, so never read the language from storage inside a component.
- The reviewer triage page stays in French only: it is an internal tool for the firm, not a client page.
- A language can be asked for in the address with `?lang=xx`; that is the per-language page search engines index (canonical, hreflang and sitemap all use it). Keep language out of the path so existing links stay valid.
- Offline: `vite-plugin-pwa` worker, registered only by `src/lib/offline.ts` on the published site (never previews); pages network-first.
- Clients change a request only through column-limited updates (description, status) that the database allows while it is "à qualifier"; messages and documents are append-only. This keeps the firm's audit trail intact whatever screen writes.
- Client files go to the private `mission-documents` bucket under `<user id>/<mission id>/`, sent only by `/api/documents/$id`, which re-checks the caller's bearer token and row-level access on every request; never hand out signed links, since a link keeps working after access is withdrawn.
- The orientation assistant keeps no history: the page holds one conversation in memory and sends it, bounded (12 messages, 1,500 characters each), to `/api/assistant`. The owner chose one conversation with nothing stored. Only a signed-in client may call it: the route checks the bearer token itself, because each answer has a cost (owner's choice).
- The firm's legal identity and contact details live only in `src/lib/legal.ts`; the footer and legal pages read them from there, so a number or registration detail is changed in one place.
- Messages and documents are append-only at the grant level too (no UPDATE/DELETE for `authenticated`, nothing for `anon`), so a policy mistake alone cannot open them.
- Trigger functions (`create_client_profile`, `log_mission_event`, `assign_reviewer_role`) have EXECUTE revoked from PUBLIC/anon/authenticated; a new trigger function gets the same revoke, since triggers fire without it.
- `has_role` answers only for the caller (`_user_id = auth.uid()`), so it cannot be used to look up someone else's role; policies always pass `auth.uid()`.
- The assistant route sends the model one user message built by `assistantInput`; client-reported assistant turns are quoted as data, never sent with the assistant role.
- A monthly control is a request folder (`service_slug` `controle-mensuel`) plus a `monthly_controls` row and its items, created only by the definer function `open_monthly_control_for`; this reuses messages, documents and history instead of a second document channel.
- The month's campaign is opened on demand by `ensure_monthly_controls` when the client or the firm loads their list (idempotent, one per client and month), not by a scheduled job: nothing runs when nobody looks.
- A monthly report reaches the client only when a reviewer publishes it (`validated_by` must be the caller); no draft report is stored, and clients have read-only access to controls and items.
- Client dashboard figures and the diagnostic estimate come from pure functions (`portal-dashboard.ts`, `diagnostic.ts`) over real rows and catalogue prices; never hard-code counts or scores.
- Ecosystem listings (`ecosystem.ts`) never imply data exchange.
- `legal_files`: owner-written, reviewer read-only; dates from `annualMeeting` (`legal-file.ts`), labelled indicative.
- `/contact` takes `objet`/`entreprise` search values to prefill; normal qualification still applies.
- Signed contracts: append-only, own API route.
- Migrations: `REVOKE ALL` before grants.
- Contract signatures: server-written only (server hash); users SELECT only.
- Governance rules: pure, in `governance.ts`.
- Governance drafts: on demand, French, unstored.
- Attendance sheets: saved whole via invoker RPC `save_attendance`.
- Indexable pages are listed once in `src/lib/public-pages.ts`; the root head (canonical, hreflang, og:url, noindex) and the sitemap both read it, always on the firm's domain, so a new public page is added there and anything unlisted is noindex.
- `createMission` returns the already-saved request when the same one is sent again within `DUPLICATE_WINDOW_MINUTES` (`isRepeatedRequest`), so a double send never opens a second folder or alert.
