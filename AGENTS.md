# AGENTS.md — Evelyn workspace

Standing instructions for AI agents working in `E:\Evelyn`. Keep changes small, local, and reversible. Do not edit files in `deepseek-harness/` unless the user explicitly asks for an upstream modification.

## Layout

- `PHASE.md` — the nine-phase programme. Work on one phase at a time; record what changed.
- `deepseek-harness/` — upstream DeepSeek Harness checkout (separate git repository). The user manages this tree; do not restore files, change sparse-checkout, or otherwise modify it. Code directories are present; documentation and guidelines have been removed by the user.
- `evelyn/` — the Evelyn workspace: module owners for phases 01–09, provider templates, verification scripts, tests, and local logs.
- The generated codebase map was removed at the user's request. Recreate it with `git -C deepseek-harness ls-files` and `git -C deepseek-harness grep` when an index is needed.

## How to read the codebase

1. Get the file inventory with `git -C deepseek-harness ls-files` and locate API paths with `git -C deepseek-harness grep -n '/api' HEAD -- packages`. Paths are relative to `deepseek-harness/`.
2. Read the upstream README and architecture doc before changing anything under `packages/`. They are no longer in the local tree; use `git -C deepseek-harness show HEAD:README.md` and `git -C deepseek-harness show HEAD:docs/architecture.md`.
3. DeepSeek Harness is an all-plugin Cordis system. Start from the owning package: `packages/<group>/<pkg>/README.md` if present, then `src/index.ts`. Find the owner with the `ctx.<name>` key in `docs/capability-seams.md` (read via `git show` when absent locally).
4. Read source files in `deepseek-harness/` directly. If a tracked file is absent because the user removed it, read it with `git -C deepseek-harness show HEAD:<path>`; do not restore it.
5. For HTTP entry points, look up the literal path in the map's endpoint table and jump to the listed `path:line` using `git show`. For browser-to-Host calls, use the Remote declaration table; those methods travel through `/api/remote.mux`.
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
npm run dev                 # launch DeepSeek Harness Web UI on 127.0.0.1:3080
git -C deepseek-harness ls-files
git -C deepseek-harness show HEAD:packages/core/agent-loop/src/index.ts
npm test
npm --prefix evelyn run verify:env
npm --prefix evelyn run smoke:dsh
```
