# Project Design Rules (Premium Light Translucent Glassmorphism Edition)

These design rules define the visual and architectural standards for the AutoGradeSystem Web Application, built as a luminous VisionOS-inspired frosted translucent glass dashboard.

---

## 1. Design Principles & Layout Composition
- **Global Shell**: Bright airy studio atmospheric backdrop (`.glass-backdrop` over `/images/ambient-backdrop.png`) with soft pearl/sky daylight diffusion, a translucent frosted vertical navigation rail (`w-16 md:w-20`), and a sticky frosted top bar (`backdrop-blur-2xl`).
- **Overview Bento Composition**:
  - Hero glass bento card (`xl:col-span-8`, `rounded-3xl`) featuring bright frosted-crystal editorial imagery, a light pearl readability scrim (`.hero-scrim`), crisp obsidian primary CTA pill (`--primary`), and an overlaid translucent frosted glass KPI capsule (`.glass-kpi-bar`).
  - Stacked analytical cards (`xl:col-span-4`): Dual-line benchmark accuracy curve (`EvaluationTrendChart`) and SemEval benchmark highlight card with sunlit crystal studio imagery.
  - Full-width `Pipeline Architecture` bento card displaying each model stage as a translucent frosted strip (`.glass-subsurface`) with matching crystal macro thumbnail, HuggingFace identifier, latency metric, and mini sparkline.
- **Workspace & Floating Dock**:
  - Two-column evaluation workspace (`lg:col-span-7` prompt/submission inputs with zero-overlap glass capsule dock tucked below, `lg:col-span-5` real-time diagnostic canvas).
- **Flat Containment**: Never nest a `<Card>` inside another `<Card>`. Use `.glass-subsurface` for inner tiles, rows, and input wells.

---

## 2. Strict Typography Rules
- **Font Families**: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif` for UI and headings; `'JetBrains Mono', monospace` for numeric tabular figures (`.tabular-nums`) and model identifiers.
- **Exactly Two Font Weights**:
  - `font-normal` (`400`) — Body text, descriptions, table cells, secondary labels, and input values.
  - `font-semibold` (`600`) — Headings, titles, active tabs, buttons, metric numbers, and badges.
  - *No other font weights (`300`, `500`, `700`, `800`) are permitted.*
- **Exactly Two General Text Colors**:
  - **Primary Text**: `var(--foreground)` (crisp obsidian-slate ink).
  - **Muted Text**: `var(--muted-foreground)` (refined cool graphite).
  - *Exceptions allowed only for functional semantic status indicators, metric curves, and high-contrast ink (`var(--primary-foreground)`) on solid obsidian CTA pills.*
- **Label Casing**: Use clean sentence case (untracked) for labels, badges, table headers, and micro-titles. Do not use tracked all-caps labels or decorative middle-dot strings.

---

## 3. Color & Glass Surface Tokens (OKLCH)
All color tokens live in `:root` inside `src/index.css` — never inline raw hex colors in components.
- **Luminous Canvas & Frosted Surfaces**:
  - `--background`: `oklch(0.94 0.008 240)`
  - `--sidebar`: `oklch(0.985 0.005 85 / 54%)`
  - `--surface-recessed`: `oklch(0.985 0.005 240 / 48%)`
  - `--glass-surface`: `oklch(0.99 0.004 85 / 56%)`
  - `--glass-elevated`: `oklch(0.99 0.004 85 / 72%)`
  - `--glass-border`: `oklch(0.995 0.004 85 / 74%)`
  - `--glass-border-strong`: `oklch(0.28 0.012 255 / 16%)`
- **Signature Accents**:
  - `--accent-ember`: `oklch(0.60 0.16 42)` (sunlit amber-terracotta highlight)
  - `--accent-lime`: `oklch(0.49 0.14 158)` (optical emerald-teal metric & trend highlight)
- **Semantic Status Tokens**:
  - Pass (`.status-pass-badge`): `--status-pass` (`oklch(0.44 0.14 155)`)
  - Warning / Partial (`.status-warn-badge`): `--status-warn` (`oklch(0.50 0.14 70)`)
  - Danger / Contradiction (`.status-danger-badge`): `--status-danger` (`oklch(0.52 0.18 24)`)
  - Info / Missing Concepts (`.status-info-badge`): `--status-info` (`oklch(0.46 0.14 235)`)

---

## 4. Component Library & Canonical Semantic Iconography
- Use untouched `shadcn/ui` primitives (`Button`, `Card`, `Badge`, `Input`, `Textarea`, `Label`, `Slider`, `Separator`, `Spinner`, `Alert`, `Table`, `Empty`, `Tooltip`) from `@/components/ui/*`.
- Never adapt or fork `src/components/ui/*` files; customize purely through CSS variables and utility `className` composition.
- Icon stroke weight adapts to adjacent text:
  - Adjacent to `font-normal`: `strokeWidth={1.75}`
  - Adjacent to `font-semibold` or active state: `strokeWidth={2.25}`
- Never use emojis as UI icons; use `lucide-react` icons consistently.
- **Canonical 6-Stage Hybrid ASAG Iconography** (consistent across Overview Pipeline Architecture, Single Grader FeatureBars, Batch Inspection, Research Lab Backbones, and System Settings):
  - **Semantic Similarity** → `GitCompareArrows` (`--criterion-semantic`, `.icon-stage-semantic`)
  - **Keyword Coverage** → `KeyRound` (`--criterion-coverage`, `.icon-stage-coverage`)
  - **Academic Formality** → `GraduationCap` (`--criterion-formality`, `.icon-stage-formality`)
  - **Grammar & CoLA** → `SpellCheck2` (`--criterion-grammar`, `.icon-stage-grammar`)
  - **Logical Coherence (NLI)** → `Puzzle` (`--criterion-logic`, `.icon-stage-logic`)
  - **Feedback Synthesis** → `MessageSquareText` (`--accent-ember`, `.icon-stage-synthesis`)
- **Frosted Glass Stage Emblems**: Pipeline stage icons sit in `size-12 rounded-2xl` frosted emblem containers (`.icon-stage-*`) using translucent OKLCH background/border tokens and top specular inset bevel (`--glass-highlight`). Place icons inline horizontally beside labels/headings rather than stacking icon-tiles above headings.

---

## 5. Imagery Art Direction
- All dashboard imagery lives in `public/images/` and shares one studio art direction: bright sunlit pearl-alabaster studio lighting, clear and frosted crystal glass geometry, subtle warm champagne-amber and emerald-teal optical caustics, zero text or watermarks.
- Text overlaid on hero imagery must sit over a light pearl readability scrim (`.hero-scrim`) and frosted KPI glass container to guarantee WCAG AA contrast.

---

## 6. Global Consistency & Motion
- Maintain consistent spacing multiples of `4px` / `8px` (`gap-2`, `gap-3`, `gap-4`, `gap-5`, `p-5`, `p-6`).
- Never use `transition-all`; animate only `colors`, `opacity`, and `transform` (including `scaleX` for progress/feature bars), with `prefers-reduced-motion: reduce` support and instant `:focus-visible` outlines.
