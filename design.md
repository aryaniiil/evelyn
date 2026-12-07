# Evelyn UI design

This file describes the **current site UI only**: visual language, tokens, layout, components, screens, and interaction states. Runtime/API architecture lives elsewhere.

## Direction

Gemini-like layered dark surfaces. The page is full-bleed and borderless between major zones. Separation comes from **tone**, not lines: the outer canvas is pure black, the navigation rail is slightly lighter, the workspace is lighter again, and panels/cards are lighter still. No gap, rounded seam, shadow, gradient, glow, or bright border between the sidebar and main content.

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

All icons are **inline SVG** from `js/core/icons.js`. No icon font or network dependency. 1.6px stroke, 24×24 viewBox, rendered at 15–16px.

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

Three panes:

- **Left**: Conversations label, New chat row, scrollable thread list.
- **Center**: 56px session header, scrollable message thread, pinned composer.
  - Assistant messages: plain text on workspace surface.
  - User messages: `--surface-raised` with 16px radius, right aligned.
  - Empty state: muted mono sentence centered in the thread.
- **Right**: Session context blocks: Model, Workspace, Approvals, Thread. Paths and IDs use violet mono.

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

Chat is the one screen with a different shell:

- The left rail disappears; its **account, global navigation, search, and New chat** move into a horizontal top navbar (`TopNav.tsx`).
- A dedicated **left history panel** (`HistoryPanel.tsx`) lists threads from the API and supports selecting or creating a thread.
- The center uses the Ruixen Moon composer (`components/ui/ruixen-moon-chat.tsx`) when the thread has no messages: centered title, glass input with auto-resize, attach/send controls, and quick-action pills over a dark Unsplash image.
- Once a message exists, the center switches to `ChatTranscript.tsx`: scrollable messages with a pinned composer.
- Quick actions and the command box call the same `send` flow in `components/App.tsx`, which creates a thread if needed and runs the turn through the local API.
- Both shells stay mounted and crossfade with a 300ms slide/fade, so the rail-to-navbar change is continuous rather than a hard remount.
- The empty-state composer sits flush at the bottom; the moon horizon is a blurred CSS gradient behind it, not a static image. It unmounts with the empty state once a message exists.
- Icons are Lucide React components; no icon font.
