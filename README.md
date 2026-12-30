# Metro Drive Missions v3

**Short city missions. Clean driving wins. Free, open source, no ads.**

![Metro Drive Missions v3 preview — Apex GT on a dark studio stage](docs/preview.svg)

A mission-based city driving game that runs in any browser: park in tight
bays, sprint checkpoint to checkpoint, drift corners, save fuel, weave
highway traffic, chauffeur a VIP smoothly, thread slaloms and dash
deliveries — across **24 missions in 3 chapters**, plus **Free Roam** and a
**Daily Challenge**, in a living top-down city with working traffic lights,
day/dusk/night and rain. Earn coins, stars and XP, unlock 6 cars, paint
them, upgrade them, chase 12 achievements and best times. No install, no
account, no ads, no timers. Your progress never leaves your browser.

*Genre research and how this original game relates to well-known mission
driving games: [`docs/research.md`](docs/research.md). The v3 UI audit —
what was weak, which design principles were taken, what changed per
screen: [`docs/design-notes.md`](docs/design-notes.md).*

## Play

Open the GitHub Pages link in the repo About section, or run it locally:

```bash
git clone https://github.com/saifmodan2006/metro-drive-missions.git
cd metro-drive-missions
# open index.html in your browser, or serve it:
python3 -m http.server 8000
# -> http://localhost:8000
```

No build step, no dependencies, works from `file://` and offline.

## What's new in v3 — the design overhaul

v2 played well but looked flat: a top-down toy car as the hero, uniform
navy panels, and a HUD that crowded small phones. v3 rebuilds the
presentation around how real driving games present cars:

- **Realistic SVG cars, zero image assets** (`js/car-art.js`): all 6
  models — City Hatch, Metro Sedan, Drift Coupe, Cargo Truck, Volt EV,
  Apex GT — as original side-profile illustrations with their own
  silhouette, glasshouse, pillars, grille, lights and detailed wheels
  (tyre tread, brake disc, caliper, five-spoke rims). Paint is a
  parameter: your chosen colour of 12 recolours the car everywhere it
  appears, with derived light/dark shades, sheen and glass glints.
- **Studio car stages**: Home, Garage showroom, Briefing and Results
  show your car on a dark studio backdrop with glow, contact shadow and
  floor reflection — the garage is a showroom with stat bars and a
  visual collection grid, not a text list.
- **Design system**: layered ink backdrop with amber/sky glows, glass
  panels, italic uppercase display type with gradient accents, angled
  primary buttons, colour-coded mode cards (Missions / Free Roam /
  Daily / Garage), sticky panel headers, and a branded splash screen.
- **HUD fixes for small phones**: at 360px portrait the objective and
  timer keep full readable width and the six action buttons wrap to
  their own row instead of overflowing; icon buttons are 46px, paint
  swatches 48px, setting rows ≥58px — real thumb targets throughout.
- **Accessibility touches**: visible focus rings, `prefers-reduced-motion`
  support, aria-labelled car art and controls.

Gameplay, missions, controls and saves are unchanged from v2. Full
section-by-section audit: [`docs/design-notes.md`](docs/design-notes.md).

## Missions (24, eight modes, 3 chapters)

| Mode | Goal |
| --- | --- |
| **Parking** | Stop fully inside the glowing bay, centred and straight |
| **Speed** | Clear checkpoint rings in order before the clock runs out |
| **Drift** | Fill the drift meter sliding through corners (handbrake + steering) |
| **Fuel Saver** | Finish on a nearly empty tank — gentle throttle, coast early |
| **Highway** | Straight, fast, busy: weave through traffic to each ring |
| **VIP Smooth** | Keep passenger comfort high: no hard braking or sharp turns |
| **Slalom** | Thread every gate ring in order — rhythm over speed |
| **Delivery** | Multi drop-off route against the clock |
| **Free Roam** | No clock: explore, earn coins by distance |
| **Daily** | One date-seeded challenge (night/rain twists) + bonus coins |

Every mission rates 1-3 stars (finish / clean / fast), pays coins and XP,
and records your best time. Missions unlock in order; replay any of them
for a perfect run. Running a red light costs 3 seconds and caps your stars.

## Features

- **Realistic menu cars, zero assets**: parameterized SVG illustrations
  per model and paint (see v3 above), plus detailed gradient cars in
  gameplay with steering/spinning wheels, brake/reverse/indicator
  lights, headlight cones, shop signs, lit windows, parks, crossings,
  traffic lights, street lamps
- **Atmosphere**: day / dusk / night, clear / rain (wet roads, spray, less
  grip), drift smoke, nitro flames, crash sparks, damage smoke, skid marks,
  camera shake and speed zoom
- **Driving**: arcade physics, reverse gear, handbrake drift, **nitro boost**
  (Shift, refills by drifting), horn (H), collision damage, traffic that
  obeys lights and eases off near you
- **HUD**: objective + live mode meter, timer, analog speedometer dial,
  gear, damage + nitro bars, minimap, guide arrow, achievement toasts —
  with a deliberate two-row layout on small portrait phones
- **Progression**: driver profile + XP levels, 12 achievements, chapter
  star totals, best times, daily challenge streaks by date
- **Garage showroom**: 6 cars (City Hatch, Metro Sedan, Drift Coupe, Cargo
  Truck, Volt EV, Apex GT) on a studio stage with stat bars, visual
  collection cards, 12 paints, engine/tyres/armour upgrades
- **Controls**: keyboard (WASD/arrows, Space handbrake, Shift nitro, H horn,
  G gear, C camera, P pause, R restart) and touch pedals with buttons or a
  draggable **steering wheel**; **photo mode** saves a PNG of your drive
- Synthesised engine/horn/effects with WebAudio (mutable); settings for
  sound, detail, time of day, weather, touch layout, steering style
- Saves (coins, stars, XP, achievements, garage, settings) in localStorage

## Project layout

```
index.html          screens + HUD markup
css/style.css       all UI styling incl. v3 design system (no framework)
js/core.js          pure game logic: physics, levels, scoring (Node-testable)
js/car-art.js       realistic parameterized SVG cars (model + paint)
js/game.js          canvas rendering, input, UI wiring, sound
tests/              node tests/core.test.js
docs/               research note, v3 design notes, preview art
skills/             original Agent Skills (SKILL.md format)
```

## Agent Skills included

Seven original [Agent Skills](skills/) for coding assistants:

- [`canvas-game-design`](skills/canvas-game-design/SKILL.md) — dependency-free Canvas 2D game architecture, loop, physics, collisions
- [`game-ui-design`](skills/game-ui-design/SKILL.md) — HUD, menus and mission UI that read at a glance
- [`mobile-game-controls`](skills/mobile-game-controls/SKILL.md) — touch pedals/steering that coexist with keyboard
- [`game-visual-polish`](skills/game-visual-polish/SKILL.md) — depth, lighting, night/rain and detailed sprites with no assets
- [`canvas-particle-effects`](skills/canvas-particle-effects/SKILL.md) — pooled particles: smoke, nitro, sparks, spray
- [`game-progression-design`](skills/game-progression-design/SKILL.md) — chapters, XP, achievements and daily challenges, server-free
- [`realistic-svg-vehicles`](skills/realistic-svg-vehicles/SKILL.md) — parameterized realistic car SVG: silhouettes, paint, wheels, studio reflection

## Roadmap

- [x] More missions + free-drive mode (v2)
- [x] Night / rain variants (v2)
- [x] Realistic car presentation + full UI design overhaul (v3)
- [ ] Ghost replay of your best run
- [ ] PWA install + offline cache
- [ ] Tilt steering option on mobile
- [ ] Online leaderboards (opt-in)

## Contributing

Issues and pull requests welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Please keep it dependency-free, original and local-first.

## License

[MIT](LICENSE) © 2026 Saif Modan — [devbysaif.in](https://devbysaif.in) ·
saifmodan000@gmail.com
