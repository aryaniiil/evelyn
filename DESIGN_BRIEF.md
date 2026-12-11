# Evelyn — redesign brief: provider & model setup

For the designer. This is the exact current design language (do not reinvent
it) and the exact interaction flow to design (copied from OpenCodex/`ocx`,
whose proxy already powers Evelyn's BYOK routing). Backend/API contract is
fixed at the bottom — design within it.

---

## 1. Product snapshot

- **Evelyn** is a personal desktop AI agent (Tauri + Next.js UI, Python
  backend, OpenAI Codex SDK runtime). Home screen → Chat workspace.
- **This redesign covers one job:** connecting model providers and picking
  models. Today that flow is a leftover from an older LiteLLM-based backend
  and feels brute-forced. The replacement UX copies OpenCodex's dashboard:
  preset catalog → focused form (only fields that provider needs) → test →
  fetch models → tick to keep → save.
- User: a technical individual running local/premium endpoints, pasting API
  keys, custom OpenAI-compatible endpoints (e.g. CrowLLM), local servers.
  Keys are stored locally only; the UI must always say so.

## 2. Current theme — must match exactly

Strictly **monochrome**: black / white / gray only. No color accents, no
gradients, no glows, no shadows between shell zones. Separation comes from
surface tone, not lines.

### Color tokens (CSS variables, `ui/frontend/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--void` | `#000000` | Outer canvas |
| `--rail` | `#0d0d0f` | Sidebar rail, top bar |
| `--main` | `#121214` | Main workspace |
| `--panel` | `#18181b` | Cards, composer, command box |
| `--raised` | `#202024` | Active nav, hovered rows, user bubbles |
| `--hover` | `#26262b` | Stronger hover |
| `--white` | `#ffffff` | Primary labels, primary button fill |
| `--bone` | `#f0f0f0` | Body copy |
| `--ash` | `#a1a4a5` | Secondary text, inactive nav |
| `--iron` | `#6e727a` | Metadata, tiny mono labels |
| separators | `rgba(255,255,255,.045)` / `rgba(255,255,255,.025)` | Only faint internal lines |

Primary action = **white fill, black text** (e.g. "New chat", send button).
Status dots are white/gray. The only sanctioned exceptions: the tiny green
`#3ad389` online dot and violet `#9281f7` for developer identifiers
(paths/IDs) in mono — keep both rare.

### Typography

- UI: **Inter** — 13px base, 14px body, 12px secondary. Sentence case
  everywhere (no all-caps except tiny mono group labels).
- Display: **Instrument Serif** 32px — Home greeting only.
- Mono: **JetBrains Mono** 10–11px — dates, counts, model ids, endpoints,
  key hints (`sk-1…7890` style), status.
- Tabular numerals for counts/durations.

### Shape, spacing, motion

- Spacing scale 4/8/12/16/20/24/32. Shell zones touch with **no gap and no
  rounded seam**; shell corners are square (0px). Controls 8px radius;
  cards/composer 16px; code cards 12px.
- Icons: **Lucide React only**, 14–18px, ash → white on hover. No icon fonts,
  no images-as-icons (provider logos are real brand tiles on white squares).
- Motion: quiet fades/slides only (160–420ms, ease-out; staggered sidebar-in;
  3-dot think animation while streaming). Hover = tonal lift only — never
  border brightening, shadow, or movement.
- Scrollbars: thin, `rgba(255,255,255,.14)`.

### Hard rules (existing product rules — please respect)

- Never `window.confirm`/`window.alert` — destructive actions use an in-app
  confirm dialog (red confirm button is the one allowed color moment).
- No card-in-card nesting; tone + spacing define hierarchy.
- Feedback is in-app notices/banners, never console-only messages.

## 3. Current screens (context)

- **Home** (default): mono date, serif greeting, one command box, quiet
  activity list. Max width 760px.
- **Chat**: 264px conversation rail (wordmark, white "New chat", search,
  threads grouped by workspace, profile footer) + main pane (54px header with
  hamburger/window title/workspace pill; transcript; pinned composer with
  model picker + white send button). Assistant = avatar + name + mono model
  chip + markdown/code cards + collapsible Thinking block + activity cards.
  User = right-aligned raised bubble.
- **Model picker** (in composer): portal popover, search field, providers
  first (configured on top, white status dot), models listed only under
  configured providers, "Configure models" footer. Clicking an unconfigured
  provider opens setup.
- **Settings**: left sub-nav (Models / Profile / Workspace / About) + content
  panel. Chat also has a modal version of Models (`ChatSettingsDialog`):
  provider list → focused per-provider form.
- **Workspace picker**: modal folder browser (drives, shortcuts, path input,
  "Use this folder" / "Set as default").

## 4. What's broken in the current model/provider flow (to replace)

Backend is fine; the UX concepts are LiteLLM-era:

1. **Model catalog comes from LiteLLM's registry** (`evelyn/models.py`:
   `litellm_catalog()` L292, `models_for_provider()` L331,
   `litellm_base_url()` L356, `fetch_provider_models()` L381). The picker
   shows stale registry ids, capped at 40/provider, filtered by digit/length
   heuristics — not what the provider actually serves.
2. **Fetch is checkbox-after-the-fact**: paste key → "Fetch models" mixes
   live `/models` results with registry fallback in one list, then saving
   silently rewrites `model_selection` and the default model.
3. **Custom models are a separate concept** (`custom/<uuid>` entries with
   their own form in two places: full Settings screen and chat dialog), so
   the same endpoint can be added twice with different ids.
4. **No connection test** before saving — a wrong key/endpoint only fails
   later, mid-chat, as a raw upstream error.

## 5. Target flow to design (copy OpenCodex/`ocx`)

OpenCodex dashboard flow (`vendor/opencodex/gui` — `AddProviderModal`,
`Providers.tsx`, `Models.tsx`) and CLI (`ocx provider add/list/remove/
set-default`). Adapt it to Evelyn's single-user, settings-as-source-of-truth
model:

**Add provider** (modal, two steps):
1. **Catalog step**: searchable preset list grouped by tier (Accounts / Free /
   Local / Paid), each row: brand logo tile, label, one-line note, status
   dot. Search matches label/id (and exact adapter). "Custom /
   OpenAI-compatible" preset at the end.
2. **Form step** (only fields that provider needs):
   - Setup guide (collapsible): "Get an API key" link to the provider's
     dashboard URL + preset note.
   - Provider name (prefilled from preset, editable for custom).
   - Adapter (preset-fixed normally; selectable for custom).
   - Endpoint: choice pills when the preset has regions/plans
     (e.g. Token plan / Pay-as-you-go / Custom), else a single base-URL field.
   - "Allow private network" checkbox — only when the endpoint is
     loopback/LAN (Ollama, LM Studio, custom local servers).
   - API key (password field; optional for local/free presets, with the
     green hint box copy pattern). Never shown back — masked hint after save.
   - **Test connection** button → inline result (latency + model count or
     the upstream error) before saving.
3. **Save** → provider appears connected; then **Fetch models** populates a
   checkbox list (search filter, All/None, selected count); ticking models
   and saving makes them selectable in the chat model picker immediately
   (gateway hot-reloads; no restart).

**Models page** (per provider): search field, visibility toggles per model,
selected-count summary, "new models arrived" discovery state, custom-model
add/edit dialog (model id, display name, optional context window,
capabilities) for ids the provider doesn't list.

**Remove**: disconnect button on the provider row → in-app confirm dialog
(red) → provider + its custom models removed, selection cleaned.

**States to design** (every flow): empty (no providers connected),
loading/skeleton rows, testing…, fetching…, fetch failed (with upstream
message + retry), connected (masked key hint + source: settings/env),
test-ok with latency, no-models-returned, save-saved confirmation notice,
destructive confirm (disconnect / remove model).

## 6. API contract (fixed — design within these shapes)

Base: `http://127.0.0.1:8787` (`ui/frontend/lib/api.ts`).

| Purpose | Endpoint | Shape |
|---|---|---|
| Catalog + providers | `GET /api/models` → `GET /api/settings` | `ModelInfo[]`, `ProviderInfo[]` (id, name, kind, configured, requires_key, key_hint, key_source, base_url, api_base, model_count, logo_url, has_logo, hint) |
| Save/remove provider key+endpoint | `PUT/DELETE /api/providers/{id}` | `{api_key?, base_url?}` → `ProviderInfo` |
| Fetch live models | `POST /api/providers/{id}/models/fetch` | `{api_key?, base_url?}` → `{models:[{id,name}], source:'live'|'registry', api_base}` |
| Model selection + default | `PATCH /api/settings` | `{model_selection: {providerId: [modelId]}, default_model}` |
| Custom models | `POST/DELETE /api/models/custom` | `{name, model, provider, api_base, api_key}` → `CustomModelInfo` |
| Codex sign-in (keep as-is) | `GET /api/codex/status`, `POST /api/codex/login/device`, `POST /api/codex/login/api-key`, `POST /api/codex/logout` | device-code pending UI with 3s polling |
| Workspaces | `GET /api/workspaces`, `GET /api/folders?path=`, `POST /api/workspaces/open` | folder browser |

Streaming chat contract (unchanged): SSE events `meta | token | thinking |
activity | done | error`.

Implementation notes for whoever builds it: components live in
`ui/frontend/components/chat/` (dialogs/pickers) and `ui/frontend/screens/`
(Settings); shadcn primitives stay in `components/ui/`; tokens are the CSS
variables above (Tailwind arbitrary values like `bg-[#17171a]` are also in
use — match them, don't invent new grays). Provider logos are real brand
images on white tiles, served at `/api/providers/{id}/logo`, with
initials fallback.
