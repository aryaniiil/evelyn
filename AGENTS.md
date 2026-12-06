# AGENTS.md — Evelyn workspace

Standing instructions for AI agents working in `E:\Evelyn`. Keep changes small, local, and reversible. Do not edit files in `deepseek-harness/` unless the user explicitly asks for an upstream modification.

## Layout

- `PHASE.md` — the nine-phase programme. Work on one phase at a time; record what changed.
- `deepseek-harness/` — upstream DeepSeek Harness source checkout (separate git repository, own `node_modules` installed with pnpm). `npm run dev` at the workspace root runs its `dev:web` script with source watchers; edits under `apps/web/` or `packages/client/` trigger a Vite rebuild every few seconds. Do not change its git configuration or dependencies without telling the user.
- `evelyn/` — the Evelyn workspace: module owners for phases 01–09, provider templates, verification scripts, tests, and local logs.
- `brand/` — Evelyn logo/favicon artwork. Product UI is rebranded to Evelyn; `node scripts/rebrand.mjs` reapplies the string changes if upstream files are updated.
- The generated codebase map was removed at the user's request. Recreate it with `git -C deepseek-harness ls-files` and `git -C deepseek-harness grep` when an index is needed.

## How to read the codebase

1. Get the file inventory with `git -C deepseek-harness ls-files` and locate API paths with `git -C deepseek-harness grep -n '/api' HEAD -- packages`. Paths are relative to `deepseek-harness/`.
2. Read `deepseek-harness/README.md` and `deepseek-harness/docs/architecture.md` before changing anything under `packages/`.
3. DeepSeek Harness is an all-plugin Cordis system. Start from the owning package: `packages/<group>/<pkg>/README.md`, then `src/index.ts`. Find the owner with the `ctx.<name>` key in `docs/capability-seams.md`.
4. Read source files in `deepseek-harness/` directly. For UI work, `apps/web/src/main.ts` is the browser entry; client shell code lives under `packages/client/web/src/` and feature UI under `packages/client/ui-*/src/`.
5. For HTTP entry points, use `git -C deepseek-harness grep -n '/api' HEAD -- packages`. Browser-to-Host calls are Remote methods marked `@Remote` / `@RemoteScope` and travel through `/api/remote.mux`.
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
npm run dev                 # launch source dev server + watchers on 127.0.0.1:3080
npm run dev:fast            # same, but skip the initial full build
git -C deepseek-harness ls-files
git -C deepseek-harness show HEAD:packages/core/agent-loop/src/index.ts
npm test
npm --prefix evelyn run verify:env
npm --prefix evelyn run smoke:dsh
```
