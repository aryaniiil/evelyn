---
name: "Evelyn"
description: "Strictly monochromatic, editorial, and Swiss-grid desktop design system for Evelyn, a personal autonomous computer agent."
---

## Overview

Evelyn is a personal autonomous computer agent built as serious desktop software. The design system combines the precise interface hierarchy of Linear, the refined editorial typography of Hevel, and the structural discipline of the Swiss International Style.

Hierarchy is established through typography, 8-point spacing, 1px hairline dividers, and strict black-and-white contrast—never through colour, gradients, glassmorphism, or decorative containers.

### Do's and Don'ts
- **Do** use strictly monochromatic black, white, and neutral grey values (`#FFFFFF`, `#F7F7F7`, `#111111`, `#595959`, `#E7E7E7`).
- **Do** use `Instrument Serif` sparingly for selected editorial headings, paired with `Inter` for interface copy and `Geist Mono` for code, paths, and activity indices.
- **Do** separate regions with thin 1px `#E7E7E7` dividers, whitespace, and alignment.
- **Do** always write the product name as `Evelyn`, never `EVELYN`.
- **Don't** use purple, blue, green, red, gradients, neon, coloured glows, or colourful status dots.
- **Don't** wrap everything in floating cards, nested cards, or excessive rounded rectangles.
- **Don't** use unnecessary uppercase eyebrow labels, decorative `01 / 02` badges, or oversized generic AI headlines.

## Colors

Strictly black and white across both light and dark themes. Status and state are communicated through typography, weight, and simple monochrome symbols rather than hue.

```yaml
colors:
  light:
    primary: "#111111"
    on-primary: "#FFFFFF"
    surface: "#FFFFFF"
    on-surface: "#111111"
    secondary: "#F7F7F7"
    on-secondary: "#111111"
    muted: "#595959"
    border: "#E7E7E7"
  dark:
    primary: "#FFFFFF"
    on-primary: "#111111"
    surface: "#111111"
    on-surface: "#FFFFFF"
    secondary: "#1A1A1A"
    on-secondary: "#FFFFFF"
    muted: "#A3A3A3"
    border: "#2A2A2A"
```

## Typography

Typography carries the visual character of Evelyn. `Instrument Serif` is reserved for calm editorial greetings and primary page titles. `Inter` handles all interface controls, dense tables, and prose. `Geist Mono` renders code blocks, file paths, branch names, timestamps, and step indices.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.1px
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

A strict 8-point spacing scale governs every margin, padding, and gap, with a 4px half-step for tight inline alignments. Desktop screens use a three-zone architectural shell: a fixed `232px` left navigation rail on `#F7F7F7`, a flexible central workspace on `#FFFFFF`, and an optional `320px` contextual right panel separated by 1px `#E7E7E7` rules.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
```

## Elevation & Depth

Evelyn is flat and architectural. Depth comes from surface contrast (`#FFFFFF` primary workspace against `#F7F7F7` navigation and secondary panes) and 1px `#E7E7E7` structural dividers. Shadows are omitted on standard containers and used only minimally (`0 2px 8px rgba(17,17,17,0.06)`) on transient popovers or approval dialogs.

## Shapes

Corner radii are restrained and crisp—never pill-heavy or bubbly. Inputs, buttons, and panels use subtle `4px` to `6px` radii; status chips and badges use `4px` rather than full pills unless representing a circular user avatar.

```yaml
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, mechanical, and restrained. State transitions complete within `100ms` so the desktop interface feels immediate. Nothing loops, pulses, or animates purely for decoration.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, direct, precise, and unhurried. No marketing hype or conversational filler.
- **Capitalisation:** Sentence case for all headings, navigation items, table headers, buttons, and status labels.
- **Actions:** Verb-first labels describing the exact outcome (`Run verification`, `Approve command`, `Inspect diff`, `Pause task`).
- **Timestamps & Numbers:** Tabular numerals (`tabular-nums`) for all durations, line counts, timestamps, and step indices (`01 — Inspecting project`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
