---
name: "UDYAMINI — Odisha Social Commerce"
description: "Editorial-style hyperlocal marketplace design system connecting Odisha's women Self-Help Groups (SHGs) directly with customers, featuring warm cream surfaces, forest green, terracotta, and mustard accents with bilingual English and Odia typography."
---

## Overview

UDYAMINI ("Empowering Women, Celebrating Odisha.") is an AI-powered hyperlocal marketplace connecting women Self-Help Groups (SHGs) across Odisha directly with customers for traditional homemade foods, pickles, sweets, handicrafts, and handloom.

The design system blends **Editorial Minimalism** with **Warm Tactile Craft**: generous warm cream (`#FAF8F2`) breathing room, crisp editorial serif headlines, humane sans-serif body copy, and authentic Odia script support (`Noto Sans Oriya`). Every surface feels like a curated cultural journal and direct-to-maker storefront rather than a generic ecommerce grid—celebrating real women entrepreneurs, regional craft heritage, and hyperlocal freshness without neon colors, glassmorphism, or heavy gradients.

## Colors

The palette is anchored in five brand colors: **Warm Cream** (`#FAF8F2`) as the primary canvas, **Forest Green** (`#234B38`) for primary actions and trust anchors, **Terracotta** (`#B96F50`) for craft warmth and secondary highlights, **Mustard** (`#D5AD61`) for heritage accents and featured badges, and **Dark Charcoal** (`#292B27`) for crisp, readable typography.

- **Brand Tokens (`warm-cream`, `forest-green`, `terracotta`, `mustard`, `dark-charcoal`):** Preserved verbatim from the brand identity. Use `terracotta` and `mustard` for decorative accents, craft borders, and dark-text badges; use `secondary` (`#8E4D30`) and `tertiary` (`#785915`) when white text sits on terracotta or mustard fills.
- **Tonal Surfaces:** `surface` (`#FAF8F2`) steps gently to `surface-container-low` (`#F1F1EB`) and `surface-container` (`#EBF3EB`) to separate product cards and SHG story blocks without heavy drop shadows.

```yaml
colors:
  warm-cream: "#FAF8F2"
  forest-green: "#234B38"
  terracotta: "#B96F50"
  mustard: "#D5AD61"
  dark-charcoal: "#292B27"
  primary: "#234B38"
  on-primary: "#FFFFFF"
  primary-container: "#CEFBE0"
  on-primary-container: "#002113"
  secondary: "#8E4D30"
  on-secondary: "#FFFFFF"
  secondary-container: "#FFDBCE"
  on-secondary-container: "#370E00"
  tertiary: "#785915"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#FFEFD7"
  on-tertiary-container: "#271900"
  surface: "#FAF8F2"
  surface-container-low: "#F1F1EB"
  surface-container: "#EBF3EB"
  surface-container-highest: "#E3E3DD"
  on-surface: "#292B27"
  on-surface-variant: "#464743"
  outline: "#717973"
  outline-variant: "#C1C8C2"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  success: "#264E3B"
  on-success: "#FFFFFF"
```

## Typography

UDYAMINI pairs **Crimson Pro** (an expressive Old Style Garalde serif) for editorial headlines and story titles with **Recursive** (a warm, highly legible Humanist sans-serif) for product metadata, navigation, and body copy. **Noto Sans Oriya** provides native, balanced rendering for all Odia (`ଓଡ଼ିଆ`) language views, switchable directly from the main navigation.

- **Responsive Scale:** Every display and headline level above `32px` defines a `-mobile` counterpart (`display-lg-mobile`, `headline-lg-mobile`) for `390px` viewports.
- **Tabular Numerals:** Prices (`₹`), SHG member counts, and delivery estimates use `tabular-nums` for clean vertical alignment.

```yaml
typography:
  display-lg:
    fontFamily: "Crimson Pro"
    fontSize: 52px
    fontWeight: 600
    lineHeight: 58px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Crimson Pro"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Crimson Pro"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.15px
  headline-md:
    fontFamily: "Crimson Pro"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Recursive"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Recursive"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0.1px
  body-lg:
    fontFamily: "Recursive"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "Recursive"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 23px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Recursive"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.15px
  label-sm:
    fontFamily: "Recursive"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  odia-headline:
    fontFamily: "Noto Sans Oriya"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: 0px
  odia-body:
    fontFamily: "Noto Sans Oriya"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 25px
    letterSpacing: 0px
```

## Layout & Spacing

The website uses a **12-column Fixed-Max-Width Grid** (`max-w-7xl` / `1280px`) on desktop with `24px`–`32px` gutters, stepping down to an **8-column grid** on tablet (`768px`) and a **4-column Fluid Grid** with `16px` page margins on mobile (`390px`). A strict `4px` / `8px` base rhythm governs all internal padding and section gaps.

- **Editorial Breathing Room:** Sections are separated by `48px`–`64px` (`section`) on desktop and `32px` on mobile, letting photography and serif headlines breathe.
- **Component vs. Page Spacing:** Internal card padding (`16px`–`24px`) stays distinct from page-level section gaps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

UDYAMINI avoids heavy drop shadows and glassmorphism (`backdrop-blur` is forbidden). Depth is achieved through **Tonal Layering** and **Subtle Tactile Shadows**:

- **Tonal Hierarchy:** Base canvas (`surface`, `#FAF8F2`) → inset story/banner bands (`surface-container-low`, `#F1F1EB`) → elevated product & SHG cards (`#FFFFFF` or `surface` with a `1px` `outline-variant` `#C1C8C2` hairline border and a soft warm shadow `0 4px 16px rgba(41, 43, 39, 0.05)`).
- **No Blur Overlays:** Sticky headers and modal backdrops use solid `surface` (`#FAF8F2`) or `on-surface` scrims without `backdrop-blur`.

## Shapes

Rounded corners soften the editorial grid, echoing hand-thrown terracotta and woven textiles. Cards use `12px` (`md`) or `16px` (`lg`), buttons use `8px` (`DEFAULT`) or `9999px` (`full`) for language pills and category chips, and product photography uses `12px` (`md`) inside padded cards.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, tactile, and restrained. Interactive controls respond within `150ms` using `ease-out`, while drawers and language-switch transitions settle smoothly over `250ms`. Only `transform`, `opacity`, and `color` properties are animated, respecting `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, dignified, and rooted in Odisha's craft and culinary heritage—never patronizing or overly corporate. Avoid buzzwords like "Reimagine" or "Elevate".
- **Bilingual Parity:** Every primary navigation item, hero headline, category, and CTA supports instant switching between **English** and **Odia (`ଓଡ଼ିଆ`)**.
- **Action Labels:** Use clear, outcome-driven verbs (`Explore SHG Makers`, `Add to Basket`, `Browse Odia Kitchens`).
- **Authentic Data:** Credit real-sounding Odisha districts (Puri, Cuttack, Sambalpur, Raghurajpur, Koraput, Balasore) and women SHGs (`Maa Tarini SHG`, `Subhadra Handloom Collective`, `Kalinga Spice Makers`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do:** Use Warm Cream (`#FAF8F2`) as the dominant background, Forest Green (`#234B38`) for primary CTAs, and generous whitespace.
- **Do:** Include a functional English / ଓଡ଼ିଆ language switcher in the main navigation bar.
- **Do:** Credit the specific Women's SHG and Odisha district on every product card.
- **Don't:** Use neon colors, excessive gradients, glassmorphism (`backdrop-blur`), or generic dark-mode SaaS patterns.
- **Don't:** Use `Roboto`, `Inter`, or `IBM Plex` fonts.
