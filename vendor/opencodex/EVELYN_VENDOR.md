# Evelyn vendored copy of opencodex

- Upstream: https://github.com/lidge-jun/opencodex
- Vendored commit: `239bfd4806d02ca832568c09a893be70cd8c67a6` (package `@bitkyc08/opencodex` v2.100.0)
- The nested `.git` directory was removed so this copy tracks as plain files
  in the Evelyn repository. `node_modules/` and built GUI output stay ignored
  via this directory's own `.gitignore`; run `bun install` here before use.

## Local modifications (Evelyn only)

1. `src/server/evelyn-reload.ts` (new) — loopback-only
   `POST /__evelyn/reload` handler: adopts every provider from the on-disk
   `config.json` into the live routing config (add/update/delete), refreshes
   derived registries and clears per-provider caches. Evelyn's Python gateway
   rewrites `config.json` and calls this endpoint instead of restarting the
   proxy when the user edits keys/models in Evelyn Settings.
2. `src/server/index/serve-options.ts` — one-line dispatch of
   `POST /__evelyn/reload` to the handler above (kept on existing lines so the
   upstream 2000-line file ratchet is unchanged).

Everything else is verbatim upstream at the commit above. To re-vendor:
clone upstream fresh, copy over the two modified/added files, re-apply, and
update the commit hash here.
