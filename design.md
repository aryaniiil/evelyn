# Evelyn UI design

This file describes the **current site UI only**: visual language, tokens, layout, components, screens, and interaction states. Runtime/API architecture lives elsewhere.

## Direction

Monochrome layered dark surfaces: only black, white and grays. The page is full-bleed and borderless between major zones. Separation comes from **tone**, not lines: the outer canvas is pure black, the navigation rail is slightly lighter, the workspace is lighter again, and panels/cards are lighter still. No gap, rounded seam, shadow, gradient, glow, or bright border between the sidebar and main content.

The chat workspace follows AionUi's dark layout: a conversation rail, a centered transcript and a composer with a model picker. Primary actions use a white fill with black text; status dots and availability markers are white/gray. No color accents anywhere in the active UI.

## Color tokens

| Token | Value | Role |
|---|---|---|
| `--void` | `#000000` | Outer canvas |
| `--surface-rail` | `#0d0d0f` | Sidebar rail, top bar |
| `--surface-main` | `#121214` | Main workspace |
| `--surface-panel` | `#18181b` | Command box, cards, context blocks, chat composer |
| `--surface-raised` | `#202024` | Active nav, hovered rows, buttons, user messages |
| `--surface-hover` | `#26262b` | Stronger hover |
| `--line` | `rgba(255,255,255,.045)` | Only the faintest internal separators |
| `--line-soft` | `rgba(255,255,255,.025)` | Soft separators inside lists |
| `--white` | `#ffffff` | Primary labels |
| `--bone` | `#f0f0f0` | Body copy |
| `--ash` | `#a1a4a5` | Secondary text, inactive nav |
| `--iron` | `#6e727a` | Metadata, section labels |
| `--violet` | `#9281f7` | Developer identifiers only (paths, thread IDs) |
| `--green` | `#3ad389` | Online status dot |
| `--blue` | `#70b8ff` | Reserved supporting accent |

## Typography

- UI: **Inter**, 13px base, 14px body, 12px secondary labels.
- Display: **Instrument Serif**, 32px / 1.1, `-0.01em`, used only for the Home greeting.
- Mono: **JetBrains Mono**, 10–11px for dates, indices, status, paths, thread IDs, and session metadata.
- Tabular numerals for counts, durations, and indices.

Use sentence case everywhere. No all-caps eyebrows except the tiny mono group labels in the sidebar.

## Spacing and shape

- 4 / 8 / 12 / 16 / 20 / 24 / 32px scale.
- Shell has **no padding and no gap**.
- Shell corner radii are **0**.
- Controls: 8px radius. Cards, composer, command box: 16px. Large panels: 20px where still used.
- Internal separators are tone changes or `rgba(255,255,255,.025–.045)`; never bright white lines.

## Shell layout

```text
┌──────────────┬───────────────────────────────┐
│ sidebar rail │ top bar (52px)                │
│ 244px        ├───────────────────────────────┤
│              │ workspace                     │
│              │ ┌───────┬──────────┬────────┐ │
│              │ │ left  │ center   │ right  │ │
│              │ │ 232px │ flex     │ 286px  │ │
│              │ └───────┴──────────┴────────┘ │
└──────────────┴───────────────────────────────┘
```

- Sidebar is fixed to the viewport: `height: 100vh`, `overflow: hidden`.
- Only `.nav` scrolls (`flex: 1`, `min-height: 0`, `overflow-y: auto`); account header and footer stay in place.
- Main scrolls independently in `.workspace-scroll`.
- Chat sets `.chat-host`, which switches the workspace scroll container to `overflow: hidden` and makes the three-pane chat fill the height.

## Components

### Sidebar

- **Account row**: 26px avatar circle, name, "Personal workspace", chevron. Clicking opens Profile & settings.
- **Search field**: compact tonal field with mono-friendly input; filters all nav rows live.
- **Nav groups**: mono labels `Workspace`, `Intelligence`, `System`, each followed by quiet rows.
- **Nav item**: 13px, ash text, 8px radius, hover/active use `--surface-raised`, active text white. Icon is a 15px inline SVG.
- **Footer**: tiny green status dot + `Local · Cloud standby`, then three 30px icon buttons (help, tips, status).

### Buttons

- Ghost by default: transparent/none border, `--surface-raised` fill, white label, 8px radius, `8px 14px`.
- Hover: `--surface-hover`.
- Icon button: 30×30, transparent, ash icon.
- Text link: plain text, no background, ash → white on hover.

### Command box

- `--surface-panel`, 16px radius, textarea with 16px padding, 16px text.
- Footer strip in `--surface-raised` with attach/mic icon buttons, mono status text, and a ghost `Run task` button.
- Used on Home; chat uses the dedicated composer variant.

### Lists and tables

- **Section title**: 14px semibold header, faint bottom separator, optional text-link action.
- **Data row / activity row**: tonal hover, no bright borders; index in mono/iron, title in bone, meta in ash.
- **Table**: 11px iron headers, 13px body cells, soft row separators, hover tone.

### Chips

- Pill radius, `--surface-panel` fill, ash text, 6px gaps. Active/hover uses `--surface-raised` and white text.

### Status

- 3px dot, green when local API is online, iron when offline.
- Status text is mono and small.

### Icons

All icons are **Lucide React** components rendered at 14–18px. No icon font or network dependency.

## Screens

### Home

Minimal top-aligned column, max-width 760px:

1. Mono date.
2. Serif greeting: `Good evening, {first name}.`
3. One command box.
4. Inline text shortcuts: Write code, Control computer, Research, Create automation.
5. One quiet Activity section with two rows.

No hero illustration, no card grid, no duplicate sections.

### Chat

Two panes, AionUi-inspired:

- **Left rail (264px)**: Evelyn wordmark, white **New chat** button, chat search, threads grouped by Today / Yesterday / Previous 7 days / Older, and a profile row with API status.
- **Main**: 54px header with a **hamburger** (opens a navigation drawer with all other tabs and recent conversations), thread title, model chip, workspace button and status; scrollable transcript; pinned composer.
  - Assistant messages: avatar, name, model chip, markdown with code cards, hover actions.
  - User messages: `--surface-raised` bubble, right aligned.
  - Empty state: centered greeting, four suggestion cards, current workspace row with **Change folder**, and the composer.
  - Composer: auto-resizing textarea, attach/workspace buttons, model picker, white send button.
  - A neutral warning above the composer points to Settings when the selected model has no provider key or Codex sign-in.

### Workspace picker

A modal used from Home, the chat header/composer and Settings. Browse drives and folders, paste an absolute path, filter subfolders, and choose **Use this folder** (per-conversation) or **Set as default**. The backend exposes `GET /api/folders` and `GET /api/workspaces`.

### Settings

Sub-navigation (Models, Profile, Workspace, About) beside a content panel. Models holds the default-model picker, Codex account/sign-in, provider key cards and custom LiteLLM models. Workspace shows the current/default folders and opens the folder picker.

### Tasks

Activity ledger with filter chips and grouped tables: Active, Queued, Completed. Rows use task title, step detail, execution target, and duration.

### Projects

Single table: Project, Workspace (mono), Sessions, Last active.

### Computer

Structured rows for Desktop control, Browser automation, and Approvals. Status column reads `Planned`.

### Files

Workspace table: Name (mono), Size, Modified.

### Memory

Rows for User profile, Episodic memory, Semantic knowledge. Status reads `Empty`.

### Automations

Rows for Scheduled tasks, Event triggers, Background monitoring. Status reads `Planned`.

### Research

Rows for Web research, Document analysis, Findings. Status reads `Planned`.

### Profile & settings

Fields for Name, Email, Workspace. Save changes persists locally.

## Interaction states

- **Navigation**: clicking any nav row swaps only the screen content; shell stays mounted.
- **Search**: hides non-matching nav rows; clearing restores them.
- **New conversation**: clears the current thread and opens Chat.
- **Run task / Send**: sends the prompt, shows `Working…`, then appends the response. User message appears immediately; assistant response follows.
- **New chat**: creates a fresh thread, clears the transcript, updates the Thread context.
- **Status polling**: local status refreshes every 15s from `/api/health`.
- **Hover**: tonal lift only; no border brightening, shadows, or movement.
- **Focus**: text inputs rely on the browser caret; no decorative focus ring.

## Rules

- Do not reintroduce bright hairline borders, gradients, glows, shadows, or gaps between shell zones.
- Do not add color to UI chrome; violet is only for developer identifiers.
- Do not wrap every section in a card. Tone and spacing define hierarchy.
- Keep every screen in its own file under `ui/frontend/js/screens/`.
- Keep icons inline SVG; never load an icon font.

## Next.js + shadcn setup

The site is a Next.js 15 App Router project at `ui/frontend/` with React 19, TypeScript, Tailwind CSS v4, and shadcn. The old vanilla UI is retained under `ui/frontend/legacy/` for reference only.

If recreating from scratch:

```bash
npx create-next-app@latest ui/frontend --typescript --tailwind --app --eslint --no-src-dir
cd ui/frontend
npx shadcn@latest init
npx shadcn@latest add button textarea
npm install lucide-react @radix-ui/react-slot class-variance-authority clsx tailwind-merge
```

`components.json` sets the shadcn defaults:

- Components: `@/components/ui` → `components/ui/`
- Utilities: `@/lib/utils` → `lib/utils.ts`
- Global styles: `app/globals.css`

**Why `/components/ui` matters:** the shadcn CLI writes generated primitives there and imports resolve through the `@/components/ui` alias. Putting components elsewhere breaks CLI updates and imports. Keep hand-written app components in `components/` and screens in `screens/`; only shadcn primitives go in `components/ui/`.

`next.config.ts` uses `output: 'export'`, so `npm run build:ui` produces `ui/frontend/out/`. Both the Python API static mount and Tauri `frontendDist` point there.

## Chat screen (current)

Chat has its own full-height shell (`components/chat/ChatView.tsx`):

- **Conversation rail** (`ConversationSidebar.tsx`): wordmark, New chat, search, threads grouped by date, profile/status footer. Hidden below `md`; the header keeps New chat and Settings buttons.
- **Transcript** (`MessageList.tsx`): assistant avatar + model chip + markdown; right-aligned user bubbles; hover actions (copy, feedback, regenerate); error bubbles; think dots while busy. Markdown and code cards live in `Markdown.tsx`.
- **Composer** (`Composer.tsx`): auto-resizing textarea, attach/workspace buttons, `ModelPicker`, white send button.
- **Model picker** (`ModelPicker.tsx`): searchable, grouped by provider, availability dots, and a link to Settings. The same component is used in Settings → Models.
- **Navigation drawer** (`NavDrawer.tsx`): hamburger in the chat header opens all tabs grouped by section plus recent conversations.
- **Workspace picker** (`WorkspacePicker.tsx`): folder browser with drive shortcuts, path input and default-folder action, used from Home, chat and Settings.
- **Empty state**: greeting, four suggestion cards, current folder row, setup warning when the selected model is unavailable, and the composer.
- `components/App.tsx` owns threads/messages/model/workspace state and calls the local API (`lib/api.ts`). **Home is the default view**; other screens use the classic sidebar shell. All active colors are monochrome.
- Icons are Lucide React components; no icon font.
