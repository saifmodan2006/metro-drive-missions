---
name: canvas-game-design
description: Use when building a dependency-free browser game with Canvas 2D — game loop, arcade physics, collision, camera, and a pure-logic core that can be unit-tested in Node.
---

# Canvas Game Design

Build the game as two layers: a **pure core** (rules, physics, levels,
scoring — no DOM, no canvas) and a **shell** (rendering, input, UI, sound).
The core is where correctness lives and where tests can reach it.

## When to use this skill
- A 2D browser game with no framework, bundler or assets.
- Arcade driving/platformer/puzzle mechanics that need tuning and tests.
- Any game that must run from `file://`, GitHub Pages and offline.

## Architecture
1. `js/core.js` — UMD-style module: `module.exports` in Node,
   `window.GameCore` in the browser. Constants, level data, `stepCar`-style
   pure step functions, collision, scoring. No `document`, no timers.
2. `js/game.js` — canvas setup (devicePixelRatio-aware), input state,
   `requestAnimationFrame` loop with clamped `dt` (max 0.05s), drawing,
   screens/HUD wiring, WebAudio sound, localStorage saves.
3. `index.html` + one CSS file. Screens as DOM overlays; the canvas only
   draws the world. DOM text is crisper and more accessible than canvas text.

## Loop and physics rules
- Fixed-feeling motion: integrate with real `dt`, clamp it, and make every
  rate per-second (acceleration, drag, steering lerp).
- Steering should scale with speed (no turning while parked, less twitch at
  top speed). Handbrake = extra drag + extra turn + a visual drift angle.
- Collisions: circle-vs-rect is enough for arcade cars. Push the player out
  along the smallest axis, bleed speed, and charge damage proportional to
  impact speed — with a threshold so gentle parking touches are free.
- Traffic/NPCs on simple routes (rectangles on a road grid, lane offset)
  read as "alive" at almost zero cost. Make them yield near the player.
- Camera: follow with look-ahead proportional to velocity, lerp the
  position, offer 2-3 zoom levels. Cull off-screen drawing by view rect.

## Determinism and tests
- Seed all procedural content (city blocks, cones, traffic) with a tiny LCG
  so maps are stable and tests are reproducible.
- Test the core in Node with plain `assert`: acceleration/brake/reverse,
  steering gating, collision damage, win-condition quality checks, scoring,
  mode meters (fuel burn, drift earning, comfort). `node tests/core.test.js`
  must pass before any push.
- `node --check` every JS file; then actually play one full mission.

## Checklist
- [ ] Core has zero DOM/canvas references and exports for Node
- [ ] `dt` clamped; all rates per-second; resize/DPR handled
- [ ] Win, fail, pause, restart and quit paths all reachable
- [ ] Saves versioned (`game-v1` key) and tolerant of corrupt/private-mode storage
- [ ] No external assets: art drawn in code, sound synthesised, system fonts
