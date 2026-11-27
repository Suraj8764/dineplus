---
name: Hospitality Precision
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#584237'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#8c7164'
  outline-variant: '#e0c0b1'
  surface-tint: '#9d4300'
  primary: '#9d4300'
  on-primary: '#ffffff'
  primary-container: '#f97316'
  on-primary-container: '#582200'
  inverse-primary: '#ffb690'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#006c49'
  on-tertiary: '#ffffff'
  tertiary-container: '#00b07a'
  on-tertiary-container: '#003b26'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbca'
  primary-fixed-dim: '#ffb690'
  on-primary-fixed: '#341100'
  on-primary-fixed-variant: '#783200'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#6ffbbe'
  tertiary-fixed-dim: '#4edea3'
  on-tertiary-fixed: '#002113'
  on-tertiary-fixed-variant: '#005236'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 48px
    fontWeight: '800'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: '800'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-xl-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 34px
    letterSpacing: -0.015em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 14px
    letterSpacing: 0.04em
  numeral-price:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '700'
    lineHeight: 24px
    letterSpacing: -0.01em
  numeral-timer:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system pairs the analytical rigor of high-performance SaaS with the sensory vibrancy and warmth of modern hospitality. Tailored for dual environments—fast-paced, high-pressure restaurant floor management and effortless guest table-side ordering—the visual language prioritizes immediate legibility, tactile confidence, and operational clarity.

The aesthetic fuses **Corporate/Modern SaaS** discipline with **Warm Contemporary Hospitality**. It uses deep charcoal and midnight tones to anchor structural frameworks, complemented by culinary-inspired amber and citrus accents for primary actions. The emotional outcome is professional confidence for kitchen and floor operators, combined with an inviting, appetizing, friction-free ordering journey for diners. High-contrast status signifiers and strict tabular alignments reduce cognitive load during peak service hours.

## Colors

The palette establishes an operational hierarchy engineered for clarity under fluctuating lighting conditions (from dim dining rooms to bright commercial kitchens).

- **Brand & Primary Actions (`#F97316`, `#EA580C`):** Radiant, warm orange dedicated to conversion paths, primary checkout buttons, active selection rings, and high-energy interactive triggers.
- **Structural Foundations & Dark Navy (`#0F172A`, `#1E293B`):** Deep slate and charcoal anchor headers, global navigation sidebars, high-emphasis text, and dark-mode management panels.
- **Operational Status Indicators:**
  - **Success / Ready (`#10B981`):** Emerald green for served orders, available tables, and completed payments.
  - **Attention / In-Kitchen (`#F59E0B`):** Warm amber for items currently cooking, delayed courses, or pending alerts.
  - **Critical / Sold Out (`#EF4444`):** Crisp rose red for 86'd menu items, voided tickets, and system errors.
- **Surfaces & Canvases:**
  - **Base Canvas:** Soft off-white slate (`#F8FAFC`, `#F1F5F9`) avoids eye fatigue on enterprise displays.
  - **Card Surfaces:** Pure white (`#FFFFFF`) framed with delicate structural borders (`#E2E8F0`).

## Typography

The typographic hierarchy pairs **Plus Jakarta Sans** for inviting, geometric editorial and navigation headers with **Inter** for dense transactional UI, metric cards, and kitchen display labels.

- **Tabular Figures & Metrics:** All pricing, stock counts, timestamps, and order turnaround timers strictly enforce tabular figures (`font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1`) using Inter. This eliminates horizontal jitter when live countdowns update or order queues shift.
- **Scannability:** Menu dish titles use semi-bold and bold weights with controlled negative letter-spacing, enabling rapid scanning during mobile ordering. Badges and micro-labels employ uppercase Inter with expanded tracking (+0.04em) for immediate recognition across active kitchen displays.

## Layout & Spacing

The layout operates on an 8-point baseline rhythm. It employs a dual layout structure to support both customer mobile ordering and desktop POS/kitchen displays:

- **Customer-Facing Mobile Layout:** A single-column fluid container capped at a maximum width of `480px` on larger viewports, flanked by safe margins (`margin-mobile: 1rem`). It reserves `space-xl` at the bottom for persistent sticky cart drawers and checkout actions.
- **Manager / Kitchen Display (KDS) Layout:** A 12-column adaptive fluid grid with `1.5rem` gutters. Kitchen kanban boards horizontally scroll across columns with fixed item widths (`320px`), ensuring ticket integrity across multiple monitors and POS tablets.
- **Breakpoints:**
  - **Mobile (`< 640px`):** Single-column stacked lists, full-bleed food detail sheets, fixed bottom sheets.
  - **Tablet (`640px - 1024px`):** 2-to-3 column grid for menu categories and split table-overview layouts.
  - **Desktop (`> 1024px`):** Persistent left-hand dark navigation rail (`260px`), live order feed, and dynamic analytical panes.

## Elevation & Depth

Visual hierarchy combines **crisp micro-borders** (`1px solid #E2E8F0`) with **warm ambient drop shadows**. This approach keeps dense data structures distinct without heavy, distracting drop shadows.

- **Level 0 (Flat Base):** Background workspace (`#F8FAFC`). No shadow, no outline.
- **Level 1 (Resting Cards & Table Nodes):** Pure white `#FFFFFF` surface enclosed by a `1px` border in `#E2E8F0` and an ultra-subtle ambient shadow: `0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02)`.
- **Level 2 (Hover State & Active Order Tickets):** Elevation rises cleanly on hover or drag: `0 10px 15px -3px rgba(15, 23, 42, 0.06), 0 4px 6px -4px rgba(15, 23, 42, 0.03)`, accompanied by a border transition to `#CBD5E1`.
- **Level 3 (Sticky Bottom Bars, Dropdowns & Modals):** High-priority overlays sit on deep, diffused shadows: `0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.06)`. Sticky bottom ordering bars use a frosted glass treatment: `backdrop-filter: blur(12px); background-color: rgba(255, 255, 255, 0.88);` with a top border in `#E2E8F0`.

## Shapes

The design system adopts a **Rounded (Level 2)** shape standard:
- **Base Components (`rounded-md`, 0.5rem / 8px):** Form fields, quantity incrementers, culinary modifier checkboxes, and ticket detail blocks.
- **Card Containers (`rounded-lg`, 1rem / 16px):** Menu item preview cards, table status clusters, and billing modules.
- **Overlays & Drawers (`rounded-xl`, 1.5rem / 24px):** Bottom order modification sheets and modal dialogs.
- **Status Badges, Filter Chips & Primary Buttons (`rounded-full`, 9999px):** All dynamic status badges, category filter tags, live cooking timers, and floating order buttons use full pill rounding. This pill language contrasts against the structured rectangular grid of menu and dashboard cards.

## Components

### Buttons & Interactive Controls
- **Primary Order Button:** Vivid orange (`#F97316`) background, white label, full pill shape (`rounded-full`), padded with `0.75rem 1.5rem`. Hover state darkens to `#EA580C` with a slight scale (`1.01`). Active press state reduces scale to `0.98`.
- **Secondary Actions:** White container with `1px solid #E2E8F0` border, charcoal text (`#1E293B`), transitioning to `#F1F5F9` background on hover.
- **Quantity Selector:** Pill cluster with a subtle slate surface (`#F1F5F9`), housing plus/minus icon buttons flanking tabular quantity numerals.

### Status Chips & Badges
- **Pill Status Badges:** Rendered with semi-transparent tinted backgrounds and saturated text:
  - *Ready / Paid:* Background `rgba(16, 185, 129, 0.12)`, text `#047857`.
  - *Kitchen Preparing:* Background `rgba(245, 158, 11, 0.12)`, text `#B45309`.
  - *Sold Out / Alert:* Background `rgba(239, 68, 68, 0.12)`, text `#B91C1C`.
- Live cooking orders feature a pulsing status dot (`6px` diameter) positioned to the left of the tabular timer string.

### Food Menu Cards & Dietary Flags
- Structured with an internal 1:1 image thumbnail or full-width 16:9 hero, bordered by `#E2E8F0`.
- **Dietary Indicators:**
  - *Vegetarian:* Standard square badge outline in emerald green (`#10B981`) with a centered green dot.
  - *Non-Vegetarian:* Brown-red square badge outline (`#881337`) with a centered triangle glyph.
  - *Chef's Special / Spicy:* Pill badge in soft orange `#FFF7ED` with `#C2410C` text and icon.
- Cards maintain a clear price badge in tabular `Inter` right-aligned alongside dish modifiers.

### Order Timeline Stepper
- Horizontal progression track (`2px solid #E2E8F0`) bridging rounded step nodes.
- Completed steps display an emerald checkmark node; the active step displays a brand orange ring with a pulsing center; upcoming steps remain muted slate (`#CBD5E1`).

### Sticky Bottom Action Bar
- Anchored to the mobile base with blurred surface diffusion (`rgba(255, 255, 255, 0.9)`), top border `#E2E8F0`, displaying current item count, subtotal in tabular numbers, and a direct full-width "View Cart / Place Order" pill button.