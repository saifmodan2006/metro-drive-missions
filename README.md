# Metro Drive Missions v2

**Short city missions. Clean driving wins. Free, open source, no ads.**

![Metro Drive Missions preview](docs/preview.svg)

A mission-based city driving game that runs in any browser: park in tight
bays, sprint checkpoint to checkpoint, drift corners, save fuel, weave
highway traffic, chauffeur a VIP smoothly, thread slaloms and dash
deliveries — across **24 missions in 3 chapters**, plus **Free Roam** and a
**Daily Challenge**, in a living top-down city with working traffic lights,
day/dusk/night and rain. Earn coins, stars and XP, unlock 6 cars, paint
them, upgrade them, chase 12 achievements and best times. No install, no
account, no ads, no timers. Your progress never leaves your browser.

*Genre research and how this original game relates to well-known mission
driving games: [`docs/research.md`](docs/research.md).*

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

- **Real-game visuals, zero assets**: detailed gradient cars with steering
  and spinning wheels, brake/reverse/indicator lights, headlight cones,
  shop signs, lit windows, parks, crossings, traffic lights, street lamps
- **Atmosphere**: day / dusk / night, clear / rain (wet roads, spray, less
  grip), drift smoke, nitro flames, crash sparks, damage smoke, skid marks,
  camera shake and speed zoom
- **Driving**: arcade physics, reverse gear, handbrake drift, **nitro boost**
  (Shift, refills by drifting), horn (H), collision damage, traffic that
  obeys lights and eases off near you
- **HUD**: objective + live mode meter, timer, analog speedometer dial,
  gear, damage + nitro bars, minimap, guide arrow, achievement toasts
- **Progression**: driver profile + XP levels, 12 achievements, chapter
  star totals, best times, daily challenge streaks by date
- **Garage showroom**: 6 cars (City Hatch, Metro Sedan, Drift Coupe, Cargo
  Truck, Volt EV, Apex GT), big preview with stat bars, 12 paints,
  engine/tyres/armour upgrades
- **Controls**: keyboard (WASD/arrows, Space handbrake, Shift nitro, H horn,
  G gear, C camera, P pause, R restart) and touch pedals with buttons or a
  draggable **steering wheel**; **photo mode** saves a PNG of your drive
- Synthesised engine/horn/effects with WebAudio (mutable); settings for
  sound, detail, time of day, weather, touch layout, steering style
- Saves (coins, stars, XP, achievements, garage, settings) in localStorage

## Project layout

```
index.html      screens + HUD markup
css/style.css   all UI styling (no framework)
js/core.js      pure game logic: physics, levels, scoring (Node-testable)
js/game.js      canvas rendering, input, UI wiring, sound
tests/          node tests/core.test.js
docs/           research note + preview art
skills/         original Agent Skills (SKILL.md format)
```

## Agent Skills included

Six original [Agent Skills](skills/) for coding assistants:

- [`canvas-game-design`](skills/canvas-game-design/SKILL.md) — dependency-free Canvas 2D game architecture, loop, physics, collisions
- [`game-ui-design`](skills/game-ui-design/SKILL.md) — HUD, menus and mission UI that read at a glance
- [`mobile-game-controls`](skills/mobile-game-controls/SKILL.md) — touch pedals/steering that coexist with keyboard
- [`game-visual-polish`](skills/game-visual-polish/SKILL.md) — depth, lighting, night/rain and detailed sprites with no assets
- [`canvas-particle-effects`](skills/canvas-particle-effects/SKILL.md) — pooled particles: smoke, nitro, sparks, spray
- [`game-progression-design`](skills/game-progression-design/SKILL.md) — chapters, XP, achievements and daily challenges, server-free

## Roadmap

- [x] More missions + free-drive mode (v2)
- [x] Night / rain variants (v2)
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
