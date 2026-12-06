# Evelyn workspace

Foundation for the Evelyn autonomous agent, built on [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness).

- `docs/phase-0-foundation.md` — Phase 0 implementation record, reusable-component inventory, and capability gaps.
- `config/providers.example.yml` — multi-model provider and prompt-cache overlay template.
- `.env.example` — credential variable names; copy to `.env` and never commit real keys.
- `src/` — modular module owners for phases 01–09.
- `scripts/` — environment verification and dsh smoke checks.
- `tests/` — Node's built-in test runner.
- `logs/` — local run output (gitignored).
- `../deepseek-harness/` — upstream reference checkout (sparse, separate git repo).

## Commands

```sh
npm install
npm run verify:env
npm run inspect:packages
npm run smoke:dsh
npm test
```

The published `@deepseek-ai/dsh` CLI is used for the working installation; the source checkout is kept for architecture inspection. Use `--patch` overlays to add Evelyn plugins rather than editing upstream files.
