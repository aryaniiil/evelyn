# Module owners

Each module owns one phase from `PHASE.md`. Start with a README describing its contract, then add plugins as Cordis packages mounted by a profile overlay in `config/`.

| Directory | Phase | Responsibility |
|---|---|---|
| `01-identity/` | 01 | Evelyn personality, user profile, episodic and semantic memory |
| `02-computer/` | 02 | Mouse/keyboard, screenshots, browser, desktop, terminal, window and clipboard operations |
| `03-engineering/` | 03 | Repository exploration, patching, debugging, tests, Git, review |
| `04-security/` | 04 | Static/dynamic analysis, authorised security testing, verification reports |
| `05-communication/` | 05 | Mobile chat, voice, attachments, streaming, approvals |
| `06-infrastructure/` | 06 | Local daemon, cloud execution, storage, routing, recovery |
| `07-automation/` | 07 | Email/calendar, schedules, documents, research, event triggers |
| `08-intelligence/` | 08 | Model routing, evaluation, context compression, plugin governance |
| `09-integration/` | 09 | Acceptance tests, security audit, backup, deployment |

A module may reuse any component listed in `docs/phase-0-foundation.md`; do not fork upstream code into a module when an extension point exists.
