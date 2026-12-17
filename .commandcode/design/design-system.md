# BillAI Design System — Service Ledger

**Register:** Product
**Direction:** Service Ledger. BillAI is the back-office ledger of a restaurant: warm service paper, bottle-green ink, one vermilion stamp, ruled tables, and serif display figures. The interface should feel warm, exact, grounded, and calm.

**Composition source:** Monitor + Compare (daily sales, tomorrow's prep briefing) and Operate/Explore (grounded chat). Layout follows those jobs: a ruled summary band, a ranked product ledger beside a bounded bills ledger, a date index beside a prep sheet, and a bound transcript with an evidence ledger.

**This is not:** a blue-violet SaaS dashboard, a card grid, a glass panel, a pill-shaped button system, a neon or terminal theme, or a marketing landing page.

---

## Color system

One authored light theme: warm paper daylight. There is no dark-theme inversion; the dark bottle-green rail provides the structural mass. Neutrals are tinted warm toward the paper hue (`H 85`) and ink is tinted green (`H 158`); vermilion (`H 36`) stays a rare accent.

### Palette (all values are live CSS custom properties in `frontend/src/index.css`)

| Token | OKLCH | Hex | Role |
|---|---|---|---|
| `--color-paper` | `oklch(0.955 0.015 85)` | `#f5f0e5` | Canvas, page background |
| `--color-sheet` | `oklch(0.985 0.008 85)` | `#fcfaf4` | Raised paper surfaces: briefing sheet, chat workspace, inputs, secondary buttons |
| `--color-paper-deep` | `oklch(0.91 0.02 85)` | `#e7e1d3` | Quiet fill: hover rows, disabled controls, skeleton blocks, code chips |
| `--color-ink` | `oklch(0.24 0.028 158)` | `#13231a` | Primary text and figures |
| `--color-ink-soft` | `oklch(0.40 0.022 158)` | `#3e4b43` | Secondary text, labels, table metadata |
| `--color-ink-faint` | `oklch(0.46 0.018 158)` | `#505b54` | Tertiary metadata, column labels, placeholders, disabled text |
| `--color-rail` | `oklch(0.26 0.045 158)` | `#0e2b1c` | Desktop sidebar and mobile chrome (navigation, top bar) |
| `--color-rail-raised` | `oklch(0.31 0.045 158)` | `#1b3728` | Hover fill for inactive rail items |
| `--color-rail-rule` | `oklch(0.35 0.045 158)` | `#254231` | Rail footer divider and mobile navigation top border |
| `--color-cream` | `oklch(0.94 0.02 85)` | `#f1eadd` | Primary text and icons on the rail |
| `--color-cream-muted` | `oklch(0.78 0.025 85)` | `#bfb7a6` | Secondary rail text, inactive navigation |
| `--color-rule` | `oklch(0.84 0.02 85)` | `#d0cabc` | Hairline row dividers, section rules, bar tracks |
| `--color-rule-strong` | `oklch(0.58 0.025 80)` | `#82796a` | Structural rules, control borders, focus-adjacent edges |
| `--color-accent` | `oklch(0.50 0.17 36)` | `#af2f02` | Primary action, active weekday, evidence tool name, active rank bar |
| `--color-accent-hover` | `oklch(0.45 0.165 36)` | `#9c2000` | Primary action hover |
| `--color-on-accent` | `oklch(0.985 0.008 85)` | `#fcfaf4` | Text and icons on accent fill |
| `--color-leaf` | `oklch(0.42 0.11 150)` | `#0b5d2a` | Upward trend (always paired with arrow + "Up") |
| `--color-crimson` | `oklch(0.46 0.16 25)` | `#9e2225` | Downward trend and error text (paired with arrow/label or alert structure) |
| `--color-error-bg` | `oklch(0.93 0.035 25)` | `#ffe0dc` | Error alert and failed-answer background |
| `--color-error-rule` | `oklch(0.78 0.08 25)` | `#e6a49e` | Error alert and failed-answer border |
| `--color-focus` | `oklch(0.50 0.17 36)` | `#af2f02` | Focus ring on light surfaces; same hue as accent |
| `--color-focus-rail` | `oklch(0.80 0.13 70)` | `#f3ae58` | Focus ring on the dark rail / mobile navigation |

### Color rules

- Accent fills are limited to primary actions and state signals, never spread evenly as decoration.
- Status never relies on color alone: trend values carry an arrow icon and the word "Up", "Down", or "Flat"; errors carry an icon and message.
- Focus uses `--color-focus` at 2px with 2px offset on light surfaces; inside the rail it switches to `--color-focus-rail` at `-4px` inset so it stays visible on the dark surface. Active rail items switch back to `--color-focus` because their background is paper.
- There are no gradients, glass effects, or decorative shadows.

### Measured contrast (check.mjs + rendered computed styles)

| Pair | Result |
|---|---|
| ink on paper | 14.30:1 · APCA Lc 94 |
| ink-soft on paper | 7.99:1 · APCA Lc 82 |
| ink-faint on paper | 6.19:1 · APCA Lc 76 |
| ink-faint on sheet | 6.76:1 · APCA Lc 81 |
| accent on paper | 5.71:1 · APCA Lc 72 |
| accent on sheet | 6.24:1 · APCA Lc 78 |
| on-accent on accent | 6.24:1 · APCA Lc 83 |
| on-accent on accent-hover | 7.71:1 · APCA Lc 88 |
| cream on rail | 12.82:1 · APCA Lc 92 |
| cream-muted on rail | 7.64:1 · APCA Lc 61 |
| leaf on sheet | 7.70:1 · APCA Lc 84 |
| crimson on sheet | 7.42:1 · APCA Lc 82 |
| crimson on error-bg | 6.23:1 · APCA Lc 71 |
| focus-rail on rail | 8.01:1 · APCA Lc 63 |
| rule-strong on sheet (UI boundary) | 4.11:1 |

---

## Typography

### Families

| Token | Stack | Job |
|---|---|---|
| `--font-display` | `"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif` | Brand wordmark, page titles, section headings, briefing title, big figures, active weekday. The ledger/check voice; always available offline. |
| `--font-sans` | `system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif` | Body copy, questions, answers, controls, tables. Product clarity. |
| `--font-mono` | `ui-monospace, "SFMono-Regular", "Cascadia Mono", Menlo, Consolas, monospace` | Bill IDs, dates, trace tools/args, column labels, metadata, nav index. |

No external font requests: the serif stack carries the voice, and the system sans carries the work.

### Scale

| Token | Value | Used for |
|---|---|---|
| `--text-xs` | 0.75rem (12px) | Mono metadata, column labels, tags, evidence rows, rail footer |
| `--text-sm` | 0.875rem (14px) | Controls, buttons, section notes, table data, secondary copy |
| `--text-base` | 1rem (16px) | Body copy, answers, briefing body, inputs (prevents iOS zoom) |
| `--text-lg` | 1.3125rem (21px) | Section headings, top-product figure, active weekday, brand on mobile |
| `--text-xl` | 1.75rem (28px) | Briefing title, bills figure, empty/intro titles, page title on mobile |
| `--text-2xl` | 2.375rem (38px) | Page title, total sales on small phone |
| `--text-3xl` | 3.5rem (56px) | Total sales figure on tablet and desktop |

### Roles and mechanics

- Weights: 500 for controls and short questions, 600 for labels, headings, emphasis, and figures, 700 for the brand wordmark.
- Leading: display headings 1.08–1.25; body 1.5–1.65; micro and table data 1.3–1.5. Headings use `text-wrap: balance`.
- Measure: briefing body is capped at `--measure-tight` (68ch); chat answers and evidence at `--measure` (72ch). Long values wrap with `overflow-wrap: anywhere` or `break-word`.
- Numerals: totals, metrics, tables, dates, and quantities use `font-variant-numeric: tabular-nums`; the total uses lining tabular numerals.
- Type steps keep a 1.3+ ratio across the reading hierarchy (16 → 21 → 28 → 38 → 56).

---

## Spacing and layout

Four-pixel base unit. Every padding, margin, and gap in component CSS uses the scale; anchors are 4 units (16px) for component relationships and 9 units (36px) for section breaks.

| Token | Value | Use |
|---|---|---|
| `--space-1` | 4px | Micro gaps, label-to-value, inline icon spacing |
| `--space-2` | 8px | Tight stacks, input padding, table cell vertical rhythm |
| `--space-3` | 12px | Button padding, row padding, list gaps |
| `--space-4` | 16px | Component padding, field gaps, chat entry gap |
| `--space-5` | 24px | Section internals, sheet padding on mobile, card-free group spacing |
| `--space-6` | 36px | Section breaks, view header spacing, summary band spacing, sheet padding on desktop |
| `--space-7` | 48px | Desktop sheet inline padding |
| `--space-8` | 64px | Page bottom breathing room |

### Layout tokens

| Token | Value | Role |
|---|---|---|
| `--rail-width` | 236px | Desktop sidebar column; active nav item fills with paper so it reads as a tab into the sheet |
| `--sheet-max` | 1200px | Maximum width of the main ledger sheet |
| `--rail-compact` | 52px | Mobile top brand bar height |
| `--nav-compact` | 57px | Mobile fixed bottom navigation height (plus safe area) |
| `--measure` | 72ch | Chat answer and evidence measure |
| `--measure-tight` | 68ch | Briefing body measure |

**Responsive behavior**

- Above 1280px: ledger spread with products on the left and the bills ledger on the right; bills table is capped and scrolls vertically with a sticky header under its own bounded region.
- Up to 1280px: products stack above bills; width of the products ledger is capped so bars stay readable.
- Up to 1100px: briefing date index becomes a horizontally scrolling strip above the prep sheet.
- Up to 920px: sidebar becomes a sticky brand bar; navigation docks to the bottom of the thumb zone with safe-area padding; the Chat view fills the viewport between rail and nav so the composer never sits under navigation.
- Up to 640px: view headers stack with full-width primary action and field, summary band stacks, facts grid becomes one column, chat entries drop the binding margin, tables scroll inside their own labeled regions.
- Up to 480px: the total sales figure steps down to `--text-2xl` and controls tighten their gaps.

---

## Components

### Radius tokens

| Token | Value | Role |
|---|---|---|
| `--radius-xs` | 2px | Hairline containers: skeleton blocks, answer tables, evidence block, disclosure focus, error message |
| `--radius-sm` | 4px | Controls: buttons, inputs, date field, nav brand mark, index items, empty-sheet button |
| `--radius-md` | 6px | Sheets: briefing sheet, chat workspace, empty-sheet panel |

Pills are not used anywhere. No nested cards; surfaces are separated by rules and tone.

### Elevation

Flat, border-led system. **No box-shadow tokens are defined or consumed.** Depth comes from surface tone (`--color-paper` → `--color-sheet` → `--color-paper-deep`), hairline `--color-rule`, structural `--color-rule-strong`, and the 2px ink top rule on the briefing sheet. The one raised layer is the dark rail over the paper sheet.

### Focus

- Light surfaces: `outline: 2px solid var(--color-focus); outline-offset: 2px;` (table scroll regions use offset `-2px`; disclosure uses 2px offset; headings focused after view change inherit the same ring).
- Rail and mobile navigation: `outline-color: var(--color-focus-rail); outline-offset: -4px;`; active paper tabs use `outline-color: var(--color-focus)`.
- No `outline: none` appears anywhere.

### Buttons

All buttons have a 44px minimum height, use `--radius-sm`, and name their action. One primary action per surface. Press feedback scales to 0.98 over 120ms only under `prefers-reduced-motion: no-preference`.

| Variant | Fill | Text | Border | States |
|---|---|---|---|---|
| Primary `.btn.primary` | `--color-accent` | `--color-on-accent` | `--color-accent` | Hover `--color-accent-hover`; pressed scale 0.98; disabled uses `--color-paper-deep` fill, `--color-rule` border, `--color-ink-faint` text |
| Secondary `.btn` | `--color-sheet` | `--color-ink` | `--color-rule-strong` | Hover `--color-paper-deep`; used for Retry and quiet actions |
| Disclosure / index / starter / nav | Transparent | `--color-ink` or rail text | none / 1px transparent | Hover/selected fills and color changes; index item active gets `--color-sheet` + `--color-rule-strong` border and accent weekday |

Loading keeps the original label, adds a 16px rotating spinner (800ms, `--dur-spin`) and `aria-busy`; the button is disabled while the action is in flight. Spinner remains active under reduced motion because it communicates progress.

### Inputs

- Date field `.date-input` and chat textarea: `min-height: 44px`, `font-size: var(--text-base)` (16px), 1px `--color-rule-strong` border, `--radius-sm`, `--color-sheet` (date) / `--color-paper` (textarea) fill.
- Hover darkens border to `--color-ink-soft`; focus adds the 2px accent ring with 2px offset and accent border.
- Disabled textarea uses `--color-paper-deep` fill and `--color-ink-faint` text.
- Labels are always visible for the date field and visually hidden (`sr-only`, wired with `htmlFor`) for the chat composer; placeholders only show examples.

### Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` | 120ms | Press feedback |
| `--dur-base` | 160ms | Color, border, and background state transitions |
| `--dur-panel` | 240ms | Disclosure chevron rotation and proof panel entrance |
| `--dur-spin` | 800ms | Loading spinner rotation |
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` | Deceleration for state changes and panels |
| `--ease-in-out` | `cubic-bezier(0.4, 0, 0.2, 1)` | Skeleton pulse and thinking-dot pulse |

- Motion vocabulary: paper-crisp and quiet. Entering panels fade and move 6px; leaving is instant; no bounce, elastic, parallax, or scroll-reveal choreography.
- `@media (prefers-reduced-motion: no-preference)` wraps all spatial motion: button press scale, starter arrow nudge, disclosure chevron transition, proof-panel entrance (`panel-in`), skeleton pulse (`skeleton-pulse`), and thinking-dot pulse (`dot-pulse`). Under reduced motion those are static; the spinner still rotates and JS chat auto-scroll switches to `auto`.
- Loading states: skeleton blocks mirror the real composition (summary band, product rows, bill rows, index, sheet); skeleton pulse is suppressed under reduced motion. Chat pending shows "Thinking" with three pulsing dots, replaced by static dots under reduced motion.

### Domain components

- **Summary band**: asymmetric ruled band — large serif total on paper, stacked ledger entries for Bills and Top product; no stat cards.
- **Ranked products**: ordered list with index numbers, name/category, proportional bar (top rank accent, others ink-soft), quantity, revenue; column labels in mono. Empty date shows honest "No sales recorded" state rather than a fake ₹0 headline.
- **Bills ledger**: bordered table inside a keyboard-focusable scroll region; sticky column headers on paper; mono bill IDs and times, quiet payment text, right-aligned tabular totals; 200-row cap note preserved.
- **Briefing sheet**: lighter sheet with 2px ink top rule, mono date stamp, serif title, readable body, and a full-row disclosure that reveals deterministic facts (expected sales, expected bills, based-on dates, product forecast table with Up/Down/Flat trend tags).
- **Answer ledger**: chat entries laid out in a bound ledger with a speaker margin ("You" accent, "BillAI" ink-faint), markdown-rendered answers (bold, inline code, lists, tables with numeric alignment), and an evidence block listing each tool, summary, and arguments. Errors use the error surface with an alert icon.
- **Skeleton and empty states**: every view defines loading, empty, and error states in the same paper/rule language; alerts pair an icon, message, and Retry button.

---

## Anti-references

- No purple-to-blue gradients, neon glows, glassmorphism, or pastel washes.
- No blue SaaS accent (#2563eb) or indigo/violet family.
- No card grids, floating stat cards, nested cards, or uniform icon-heading tiles.
- No pill shapes, section eyebrow labels, emoji copy, exclamation points, or Title Case button labels.
- No theatrical shadows or decorative depth.
- No Inter/Roboto/Plus Jakarta reflex fonts; the serif + system sans pairing is the voice.
- No layout-property animations, bounce/elastic easing, blanket scroll reveals, or motion without a reduced-motion counterpart.

---

## Component-local literals (deliberately not tokens)

Breakpoints (1280 / 1100 / 920 / 640 / 480px), table min-widths (560 / 620px), the 72px chat speaker margin, the 240px briefing index column, 340px product column, icon size attributes, and skeleton block dimensions remain component-local layout constants rather than shared design tokens: only one component uses each, and promoting them would imply a shared system that does not exist.
