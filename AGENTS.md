# AGENTS.md — Evelyn workspace

Standing instructions for AI agents working in `E:\Evelyn`. Keep changes small, local, and reversible. Do not edit files in `deepseek-harness/` unless the user explicitly asks for an upstream modification.

## Layout

- `PHASE.md` — the nine-phase programme. Work on one phase at a time; record what changed.
- `deepseek-harness/` — DeepSeek Harness source, now tracked directly in this repository (its former git history is backed up outside the workspace). It has its own `node_modules` from pnpm, ignored by Git. `npm run dev` at the workspace root starts the source Host with native file watchers and opens the browser; bundle rebuilds are pushed to the page over the client HMR stream. `npm run dev:fast` skips the initial build.
- `evelyn/` — the Evelyn workspace: module owners for phases 01–09, provider templates, verification scripts, tests, and local logs.
- `brand/` — Evelyn logo/favicon artwork. Product UI is rebranded to Evelyn; `node scripts/rebrand.mjs` reapplies the string changes if upstream files are updated.
- For an index of the harness source, use `git ls-files deepseek-harness` and `git grep -n '/api' -- deepseek-harness/packages`.

## How to read the codebase

1. Get the file inventory with `git ls-files deepseek-harness` and locate API paths with `git grep -n '/api' -- deepseek-harness/packages`. Paths are relative to the workspace root.
2. Read `deepseek-harness/README.md` and `deepseek-harness/docs/architecture.md` before changing anything under `packages/`.
3. DeepSeek Harness is an all-plugin Cordis system. Start from the owning package: `packages/<group>/<pkg>/README.md`, then `src/index.ts`. Find the owner with the `ctx.<name>` key in `docs/capability-seams.md`.
4. Read source files in `deepseek-harness/` directly. For UI work, `apps/web/src/main.ts` is the browser entry; client shell code lives under `packages/client/web/src/` and feature UI under `packages/client/ui-*/src/`.
5. For HTTP entry points, use `git grep -n '/api' -- deepseek-harness/packages`. Browser-to-Host calls are Remote methods marked `@Remote` / `@RemoteScope` and travel through `/api/remote.mux`.
6. Follow the turn flow in `docs/agent-lifecycle.md` when changing agent behaviour. New behaviour belongs on a documented extension point, not in `agent-loop`.
7. Follow the model boundary: every model-visible input must be reconstructable from the session log.

## Rules

- Never commit credentials. Use `.env.example` / environment variables; `evelyn/.env` and `evelyn/logs/` are gitignored.
- Prefer existing harness packages and extension points over reimplementing functionality. The reusable-component inventory is in `evelyn/docs/phase-0-foundation.md`.
- Keep `evelyn/src/<phase>-*/` as the owner for that phase's code. Add plugins through profile patches in `evelyn/config/` instead of modifying upstream packages.
- Use the published `@deepseek-ai/dsh` CLI for verification. Upstream source changes are not part of this workspace's build path.
- Run `npm test`, `npm run verify:env`, and `npm run smoke:dsh` in `evelyn/` after any change to the workspace scaffold.
- Report only checks you actually ran, and state clearly when no live model call was made.

## Quick reference

```sh
npm run dev                 # source host + native watchers + browser, HMR-style bundle reloads
npm run dev:fast            # same, but skip the initial full build
git ls-files deepseek-harness
git show HEAD:deepseek-harness/packages/core/agent-loop/src/index.ts
npm test
npm --prefix evelyn run verify:env
npm --prefix evelyn run smoke:dsh
```
