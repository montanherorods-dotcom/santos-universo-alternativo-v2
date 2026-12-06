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

- Simulator logic lives in pure functions in src/sim/engine.ts (state mutated on a structuredClone in src/sim/store.tsx, persisted to localStorage); UI in src/components/sim only renders/dispatches — keeps rules testable in src/test/engine.test.ts.
- Match reports retain `subs` as actual appearances and add optional `bank`; normalize legacy reports at read boundaries to preserve existing JSON/localStorage statistics without a destructive migration.
- Player availability is an optional roster status with available as the default; report ordering and selection use engine helpers to keep UI and persisted rules consistent.
- Render athlete nationalities through the shared CountryBadge presentation component; keep stored country identifiers unchanged to preserve backups and simulation logic.
- Timed injuries/absences use optional Player.statusDates, decremented in revealNext for every calendar date; legacy statuses without a count stay indefinite so old backups keep working.
