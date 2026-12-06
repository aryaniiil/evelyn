# Phase 0 — Foundation: implementation record

Status: foundation scaffolding complete; installation and smoke verification recorded below.
Upstream reference: `deepseek-ai/deepseek-harness` (MIT, TypeScript) checked out at `E:\Evelyn\deepseek-harness` as a sparse, blobless `master` checkout at commit `da0d9842537f4ce472691d53ad9467eaa5a0b0a8` (2026-12-05). Recreate with `git clone --filter=blob:none --no-checkout --depth 1 https://github.com/deepseek-ai/deepseek-harness.git`, then set `.git/info/sparse-checkout` to the root/docs/package-manifest patterns used here and check out `master`.
Workspace: `E:\Evelyn\evelyn` (git repository, branch `develop`).

## What was done

| Phase 0 task | Result |
|---|---|
| Clone the official DeepSeek Harness repository | Sparse checkout at `../deepseek-harness`; full checkout is ~480 MB and timed out on this connection, so blobs are fetched on demand. Root docs, all top-level docs, and package manifests are present. |
| Inspect architecture, plugin system, agent loop, model adapters | Summarized below from `docs/architecture.md`, `docs/agent-lifecycle.md`, `docs/capability-seams.md`, and package READMEs. |
| Identify reusable packages | Inventory below, mapped to phases 01–09 of `PHASE.md`. |
| Install dependencies and verify the default agent works | Published `@deepseek-ai/dsh` CLI installed in the workspace; smoke checks recorded in `Verification`. |
| Configure multi-model providers, API keys and prompt caching | `../.env.example` and `config/providers.example.yml` provide environment-driven routes; no real keys are stored. |
| Inspect computer-use, browser-use, shell, SSH, background-job capabilities | Capability matrix below. |
| Set up Git, logging, testing and debugging infrastructure | Git repo on `develop`, `logs/`, `scripts/verify-environment.mjs`, `scripts/smoke-test.mjs`, `tests/foundation.test.mjs`. |
| Establish a modular Evelyn workspace and development branch | `src/` modules 01–09 with owning READMEs; `config/`, `docs/`, `scripts/`, `tests/`. |

## Harness architecture (the foundation we build on)

- **Cordis** is the plugin framework. Services, typed events, and reversible effects are contributed by plugins into a shared context; every product part — model adapter, tool registry, session log, agent loop — is a replaceable plugin. There is no privileged core to patch.
- **Profiles and bundles** compose the boot tree in ordered layers: profile bundles → profile `cordis.patch.yml` → home patch → `--patch` overlays. Shipped profiles are `web`, `headless`, `sdk`, `sdk-minimal`, `acp`; `dsh-base` is the shared first layer for most of them. `dsh --profile web --dump-config` prints the resulting tree.
- **Agent loop** (`@deepseek-ai/dsh-agent-loop`) implements a replaceable `Agent` service. A turn contains zero or more steps; one step is one model request plus its tool calls. Extension points are `agent/pre-step`, `agent/request`, `agent/turn-stopping`, `llm/stream`, and `tools/*` waterfalls (waterfall listeners must call `next()`).
- **Session log** is authoritative: "model-visible means logged". `deriveMessages()` projects model history from durable `session/event` records; live UI uses `agent/assistant-stream`.
- **Capability seams** have three roles — Service Definition, Service Provider, Consumer — and are swappable by configuration (`ctx.llm`, `ctx.tools`, `ctx.shell`, `ctx.fs`, `ctx.sandbox`, `ctx.ssh`, `ctx.computerUse`, `ctx.browserUse`, `ctx.jobs`, `ctx.subagents`, `ctx.compaction`, …).
- **Model adapters** register on `ctx.llm`. `@deepseek-ai/dsh-llm` owns the provider-neutral message/chunk vocabulary; `dsh-llm-deepseek` implements the direct Messages wire (plus DSH session-log and plugin-inventory extensions); `dsh-llm-pi-ai` exposes many OpenAI-compatible and native routes; `dsh-llm-retry` re-runs failed requests at the failed-step extension point.

## Reusable component inventory

These are existing packages to reuse rather than rebuild. Paths are relative to the upstream checkout.

| Component | Role | Reuse in Evelyn phases |
|---|---|---|
| `@deepseek-ai/cordis` + vendored loader/include plugins (`vendor/`) | Plugin composition, effects, topology | All phases — extension mechanism |
| `packages/core/agent`, `packages/core/agent-loop` | Agent registry, default turn/step driver | 03, 08 — replace hooks, not the loop |
| `packages/core/session`, `core/session-store`, `session/session-persistence-jsonl`, `session/query-sqlite` | Durable append-only session log, store, query | 01 (episodic base), 06, 09 |
| `packages/core/system-prompt`, `core/tools` | Prompt assembly and scoped tool execution | 01 (context assembly), 03, 08 |
| `packages/llm/llm`, `llm/llm-deepseek`, `llm/llm-pi-ai`, `llm/llm-retry`, `llm/token-meter` | Adapter seam, official + multi-provider routes, retries, usage | 08 — model routing and cost telemetry |
| `packages/compaction/*`, `packages/context/*`, `packages/session/session-projection` | Context compaction, working directory, agent instructions, projections | 01, 08 — context management |
| `packages/identity/identity`, `packages/settings`, `packages/credentials`, `packages/account/deepseek-auth` | Anonymous identity, settings, credential seam | 01 — identity plumbing; user profile must be added |
| `packages/boot/app-boot`, `boot/plugin-manager`, `boot/hmr`, `bundle/*` | Profile loading, plugin management, overlays, hot reload | All phases — modularity and deployment |
| `packages/shell/*`, `packages/subprocess/*`, `packages/fs/*`, `packages/terminal/*`, `packages/sandbox/*`, `packages/ssh/*` | Command execution, PTY, filesystem, process confinement, SSH execution | 02, 03, 06 — computer operations |
| `packages/computer-use/*`, `packages/cua/*`, `packages/browser-use/*` | Computer-use and browser-use provider seams with experimental drivers | 02 — mouse/keyboard, screenshots, browsing |
| `packages/jobs/*`, `packages/schedule/*`, `packages/workflow/*`, `packages/webhook/*` | Background jobs, scheduled messages, workflows, webhooks | 06, 07 — automation substrate |
| `packages/subagent/*`, `packages/team/*`, `packages/preset/*`, `packages/experimental/worktree` | Delegation, shared task board, presets, worktrees | 03 — parallel engineering |
| `packages/client/*`, `packages/host/*`, `packages/sdk/*`, `packages/api/*` | Web GUI, Host, JSON-RPC SDK, API gateway | 05 — remote command surface |
| `packages/telemetry/*`, `packages/test-support/*`, `scripts/`, `vitest*.config.ts` | OTel telemetry, test fixtures, gates, generators | 09 — observability and validation |

Original license notice: upstream is MIT; keep its `LICENSE` and `THIRD_PARTY_NOTICES.md` with any vendored code.

## Missing capabilities (build in later phases)

| Phase | Gap relative to `PHASE.md` |
|---|---|
| 01 Identity | No persistent user profile (name/email/skills/preferences), no Evelyn personality engine, no episodic/semantic memory with attribution, confidence, expiry, correction or deletion. `dsh-identity` is anonymous Harness identity, not a user model. `dsh-persona` and `AGENTS.md` loading are starting points only. |
| 02 Computer intelligence | Provider seams exist but drivers are marked experimental; Windows native CUA coverage, desktop application control, clipboard/document operations, visual error detection and recovery, and human approval UX need validation and Evelyn-specific wiring. |
| 03 Engineering | Core tools exist (`bash`, `fs`, `lsp`, `todo`, `plan`, worktree, forge). Multi-file patch management, autonomous test generation, code review/refactor workflows and repo-specific instruction policy need Evelyn-level orchestration. |
| 04 Security research | No Ghidra, JADX, Frida, Burp Suite, OWASP ZAP, Semgrep, Trivy or Nmap integration; sandbox exists but security reporting and authorised-scope enforcement must be built. |
| 05 Communication | Web GUI and SDK exist; no mobile app, push approvals, voice I/O, device presence, or remote desktop session. Experimental IM connectors (Lark/QQ) are not a phone command interface. |
| 06 Infrastructure | Local execution and SSH exist; no local daemon, cloud ECS/Fargate execution, S3 workspace/artifact storage, PostgreSQL memory/task state, routing by device availability, or interrupted-task handoff. |
| 07 Automation | Scheduling/workflow/webhook primitives exist; no email/calendar, document generation, project/deadline tracking, or recurring personal-assistant workflows. |
| 08 Intelligence | No dynamic model routing policy, capability evaluation, persistent operational learning, or controlled plugin installation beyond the existing plugin manager/market; prompt caching is configurable but not yet optimised. |
| 09 Final integration | No cross-device memory consistency, local-to-cloud handoff, custom backup/disaster recovery, or Evelyn-specific acceptance suite. |

## Provider and prompt-cache configuration

- Keys live in environment variables, never in Git: copy `.env.example` to `.env` and fill only the routes you use. `verify:env` reports which variables are set without printing their values.
- Official DeepSeek route: the installed web profile already mounts `@deepseek-ai/dsh-llm-deepseek-api-key` with `apiKeyEnv` defaulting to `DEEPSEEK_API_KEY`; the overlay makes that explicit. The adapter sends DSH attribution, plugin-inventory, and session-log wire extensions to eligible endpoints. The source-tree-only `dsh-deepseek-auth` package is not in the published CLI.
- Additional routes: mount `dsh-llm-pi-ai` with a `providers` map; each key is the provider route name used by `ctx.llm` and the agent's model selection. `apiKeyEnv` resolves the credential per request through `ctx.credentials`.
- Prompt caching: pi-ai profiles expose `cacheRetention` (`none` | `short` | `long`) and `compat.cacheControlFormat` / `compat.promptCacheKeyMode` (`enabled` | `disabled` | `auto`) / `compat.supportsLongCacheRetention`. These are provider-specific wire switches; start with `short` and measure before enabling long retention. DeepSeek's official adapter does not implement the provider-neutral cache knobs.
- Validation: an unregistered provider fails with `NO_ADAPTER`, a malformed key with `INVALID_CREDENTIAL`, and a bad config key fails at plugin load. Do not add silent fallbacks.

## Capability inspection summary

- **Computer use:** `ctx.computerUse` seam with experimental `cua-driver-mcp` and `cua-driver-native` providers; `dsh-cua` owns permission controls and program environments. Providers own their tools; the seam has no common action API.
- **Browser use:** `ctx.browserUse` seam with experimental Playwright-MCP, Chrome DevTools-MCP, and Stagehand-native providers; each provider owns its tools and browser resources per live session.
- **Shell / filesystem:** `ctx.shell` backends (`bash-local`, `pwsh-local`, sandbox variants), `ctx.subprocess`, `ctx.fs` providers (local, sandbox, SSH), persistent terminal registry, and `ctx.sandbox` with Windows ACL support. Human approval through `ctx.approval` / permission presets.
- **SSH:** `ctx.ssh` connection owner with `fs-ssh`, `subprocess-ssh`, `sandbox-ssh`, and `environment-ssh` providers.
- **Background jobs:** `ctx.jobs` with `jobs-local`, `job_*` tools, scheduling, and workflow engines (`dsh-workflow`, `dsh-workflow-ptc`).

## Verification

Run from `E:\Evelyn\evelyn`:

```sh
npm run verify:env
npm run inspect:packages
npm run smoke:dsh
npm test
```

Results are written to `logs/environment.json`, `logs/packages.json`, and `logs/smoke.json`; a summary is recorded here after the run.

| Check | Result |
|---|---|
| Node ≥ 24.9 | Pass — Node v24.18.0 |
| `@deepseek-ai/dsh` installed | Pass — `0.2.2-rc.5`, Node engine `>=24.9.0` |
| `dsh --version` | Pass — prints `0.2.2-rc.5` |
| `dsh --help` | Pass — profiles `web`, `headless`, `sdk`, `acp`; `--patch` and `--dump-config` available |
| `dsh --profile web --dump-config` | Pass — composed tree boots on paper: `dsh-base` + `dsh-web-app`, DeepSeek official and pi-ai adapters, sandbox/approval, jobs, session persistence, tools |
| `dsh --profile web --patch ./config/providers.example.yml --dump-config` | Pass — overlay applies cleanly: DeepSeek key ref, two pi-ai routes with cache settings, default model selection |
| Installed capability packages | 328 `@deepseek-ai` packages: computer-use 3, shell 20, jobs 11, LLM 11; browser-use 0 and SSH 0 in the published CLI |
| `npm test` | Pass — 4 foundation tests |
| Web UI run (`dsh web --no-open`) | Pass — server listened on `127.0.0.1:3080`, token-authenticated page returned HTTP 200 (`title=DeepSeek Harness`), then stopped |
| Live API turn (`DEEPSEEK_API_KEY`) | Skipped — placeholder-only credential policy |

### Codebase map and checkout cleanup

A generated codebase map was produced (25,279 tracked files, 103 API path literals, 73 Remote declarations) and then removed at the user's request. Use `git -C deepseek-harness ls-files` and `git -C deepseek-harness grep` to recreate an index when needed.

The upstream checkout is user-managed: code directories are present, while documentation, guidelines, and build-meta files have been removed locally by the user. Do not restore those files; read them from git with `git -C deepseek-harness show HEAD:<path>` when needed. Root `AGENTS.md` explains the reading order and rules.

`npm run dev` at `E:\Evelyn` now runs the source checkout's `dev:web` script: `pnpm --dir deepseek-harness run dev:web -- --no-open`. pnpm 11.28.5 is installed and the workspace dependencies are installed in `deepseek-harness/node_modules`. Verified: token-authenticated request returned HTTP 200, and touching `apps/web/index.html` triggered a new Vite watch rebuild. The page title in source mode is `DSH Local Build`; reload the browser after a rebuild. `npm run dev:published` remains available for the prebuilt CLI if needed.

### Known limitations of this installation

- `npm install` reported blocked install scripts for `koffi`, `node-pty`, `protobufjs`, and `@deepseek-ai/dsh-subprocess-local` (npm 11 allow-scripts policy). The CLI, help, and config dump work without them, but native PTY/subprocess helpers may need `npm approve-scripts --allow-scripts-pending` before Phase 2 terminal work.
- The published CLI does not include the experimental browser-use drivers (`playwright-mcp`, `chrome-devtools-mcp`, `stagehand`) or SSH providers; those exist only in the source repository and must be installed as out-of-tree plugins when phases 02 and 06 need them.
- No live model request was made: no API key was supplied, and no credential is stored in the workspace. Set `DEEPSEEK_API_KEY` in the environment for a live headless turn.
