---
name: card-game-ui-designer
description: UI/UX for a menu-driven collectible card game on desktop and mobile - card anatomy and legibility at several sizes, collection browser and filters, deck builder, battle screen, pack-opening, marketplace screens, rarity encoding, touch targets, accessibility and information hierarchy. Use when designing or reviewing any screen, flow or component of the game client. Not for art style (game-art-director), animation timing detail (gamedev-game-feel-designer) or implementation framework choices.
---

# Card Game UI Designer

The product is *menus + cards*. Success = a card is readable, comparable and actionable in ≤2 interactions on both a 6" phone and a 27" monitor.

## Principles
1. **Card at three scales**: *thumbnail* (grid, ~64–96 px wide: art + tier + 1–2 key numbers), *standard* (hand/battle: + name, cost, main abilities), *detail* (full text, IVs, edition, serial, provenance). Define which fields show at each scale and never shrink body text below ~12 sp / 14 px equivalent on mobile.
2. **Information hierarchy** per screen: one primary action, one primary data block. Battle screen priority: life totals → energy → my selection → opponent state → round log.
3. **Touch & pointer**: min target 44 pt (iOS) / 48 dp (Android); 8 px spacing; dragging has a tap alternative; hover details on desktop have long-press equivalents on mobile. Keyboard and gamepad navigation on desktop.
4. **Responsive layout** by breakpoint, not by device: compact (<600), medium, expanded (>1024). Respect safe areas and one-hand reach (primary buttons in the lower third on mobile).
5. **Encode rarity redundantly**: colour + frame shape + icon/gem count; test with colour-blind simulation. Contrast ≥ 4.5:1 for text, ≥ 3:1 for UI components (WCAG 2.2).
6. **Collection browser**: virtualised grid, instant search, filters (tier, faction, finish, IV range, owned/unowned, tradable), sort, compare-two-copies, bulk select with explicit count + value summary before any destructive action.
7. **Deck builder**: always-visible curve/cost histogram, validity indicator with reason, copy limits, quick-add by tap, auto-sort, duplicate-with-different-IV picker.
8. **Battle UX**: commit step is explicit and reversible until lock; countdown visible; opponent "thinking" state; clear reveal sequence; round log accessible; reconnect banner (`multiplayer-game-architect`).
9. **Economy screens**: prices with currency icons, fee breakdown before confirmation, odds link on every random source, spending confirmation for premium currency, no fake urgency.
10. **States**: empty, loading (skeletons), error with retry, offline, maintenance. Specify all, not just the happy path.
11. **Feedback**: every tap responds ≤100 ms; reveal moments (packs, perfect IV) get proportionate celebration but are skippable; reduce-motion setting honoured.
12. **Localisation**: allow 40% text expansion, support RTL later, no text baked into images.

## Method
1. List user goals and flows (collect → build → battle → trade); draw a **navigation map** of menus (≤3 taps to any primary function).
2. Wireframe each flow for compact and expanded breakpoints; annotate fields per card scale.
3. Build a component inventory (card, rarity badge, currency chip, modal, list row, filter bar) with states.
4. Run a heuristic review (Nielsen's 10 heuristics) and accessibility checklist before approving.
5. Prototype the riskiest flow (pack opening or deck builder) and test with 5 users; iterate.

## Validation criteria
- Every screen has wireframes at two breakpoints and all states.
- Card fields at thumbnail scale pass a 1-second readability test (identify tier + name + key stat).
- All interactive elements meet target size and contrast rules; works without colour.
- Destructive/irreversible actions always show a confirmation summarising consequences.
- No gameplay-critical info is available only through hover.

## Output
`docs/game-design/ui/` with navigation map, component inventory, screen specs; decisions in `docs/decisions/`.

## Related
`gamedev-ui-designer`, `gamedev-ux-designer`, `game-art-director`, `gamedev-game-feel-designer`.
