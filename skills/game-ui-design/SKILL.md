---
name: game-ui-design
description: Use when designing game UI — home screen, level map, garage, HUD, pause and results — so a player understands the goal, the stakes and the next action at a glance.
---

# Game UI Design

A game screen has one job. The home screen sells the fantasy and offers one
loud primary action; the HUD answers "what do I do, how long do I have, how
am I doing" without stealing attention from the road.

## Principles
1. **One primary action per screen**, visually dominant (filled accent,
   larger). Everything else is quieter: outline or ghost buttons.
2. **HUD hierarchy**: objective top-left (mode + one-line goal + live meter),
   timer top-centre/right, speed + gear bottom-right, minimap bottom-left.
   Corners are glanceable; the centre stays clear for gameplay.
3. **Live meters beat numbers**: drift/fuel/comfort/parking progress as a
   bar with a short label that also teaches ("In the bay — stop fully").
4. **Feedback is kind and specific**: toasts name the event and the fix
   ("Slow down to change gear"), fail screens explain why and invite retry.
5. **Progression is visible**: mission cards show mode chip, stars earned
   and lock state; wallet (coins/stars) appears on home, map and garage.
6. **Results celebrate, then direct**: stars animate in, coins/damage/time
   summarised, then Next / Retry / Map in that order.

## Visual system
- Small palette with jobs: ink navy surfaces, one accent for action
  (yellow), one for success (teal/green), one for danger (red). Mode chips
  get distinct hues so the map scans by colour.
- Glass panels (translucent dark + blur + 1px light border) over the live
  game world keep menus feeling part of the game, not a website on top.
- Type: system rounded stack, heavy weights for numbers/titles, tabular
  numerals for timers and speed so digits don't jitter.
- Icons: inline SVG only — never emoji as UI icons. Stars and coins can be
  typographic/CSS shapes with colour doing the work.
- Spacing on a 4/8 rhythm; radius 14-22px; touch targets at least 44px.

## Responsive rules
- Design HUD for the smallest landscape phone first; hide secondary panels
  (damage card) before shrinking primary ones.
- Use `env(safe-area-inset-*)` so notches never cover controls.
- Menus scroll (`max-height: calc(100dvh - 36px)`); the game canvas never does.

## Checklist
- [ ] Squint test: primary action and objective survive blur
- [ ] Every state (menu/playing/paused/result) reachable and escapable
- [ ] Numbers use tabular figures; timers warn before they expire
- [ ] Locked/disabled states explain themselves (lock icon, greyed buy)
- [ ] No emoji icons; contrast readable over the brightest game scene
