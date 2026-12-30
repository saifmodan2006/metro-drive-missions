---
name: canvas-particle-effects
description: Use when adding juice to a canvas game — drift smoke, nitro flames, crash sparks, rain spray, checkpoint bursts — with a tiny pooled particle system.
---

# Canvas Particle Effects

One array, one update, one draw. Particles are plain objects:
`{x, y, vx, vy, life, maxLife, r, col, grow}` where `col` is an "r,g,b"
string so alpha fades as `life/maxLife`.

## Recipes
- **Drift smoke**: spawn 2/frame at the rear axle while sliding, pale grey,
  slow spread, radius grows — plus persistent skid marks (separate list,
  longer life, drawn under cars).
- **Nitro flame**: spawn at exhaust with velocity opposite heading, blue,
  short life, no growth — reads as thrust, pairs with engine pitch rise.
- **Crash sparks**: burst of 16, fast spread, orange, 0.45s, plus camera
  shake scaled by damage dealt.
- **Rain spray**: only above a speed threshold, blue-white, behind tyres.
- **Damage smoke**: above 55% damage, random puffs from the hood, dark,
  rising and growing — the car visibly suffers.
- **Checkpoint burst**: 26 gold particles at the ring on capture.

## Rules
1. Cap the pool (e.g. 420) and splice oldest — never allocate unbounded.
2. Halve spawn counts when the quality setting is off.
3. Tick particles even in menus/results so the world stays alive.
4. Draw particles after cars, before atmosphere overlays.
5. Every effect must map to a game event the player caused; ambient
   particles with no meaning become noise.
