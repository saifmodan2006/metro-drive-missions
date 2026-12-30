# Metro Drive Missions

**Short city missions. Clean driving wins. Free, open source, no ads.**

![Metro Drive Missions preview](docs/preview.svg)

A mission-based city driving game that runs in any browser: park in tight
bays, sprint checkpoint to checkpoint, drift corners, save fuel, weave
highway traffic and chauffeur a VIP smoothly — across 15 missions in a
living top-down city. Earn coins and stars, unlock cars, paint them, upgrade
them. No install, no account, no ads, no timers. Your progress never leaves
your browser.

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

## Missions (15, six modes)

| Mode | Goal |
| --- | --- |
| **Parking** | Stop fully inside the glowing bay, centred and straight |
| **Speed** | Clear checkpoint rings in order before the clock runs out |
| **Drift** | Fill the drift meter sliding through corners (handbrake + steering) |
| **Fuel Saver** | Finish on a nearly empty tank — gentle throttle, coast early |
| **Highway** | Straight, fast, busy: weave through traffic to each ring |
| **VIP Smooth** | Keep passenger comfort high: no hard braking or sharp turns |

Every mission rates 1-3 stars (finish / clean / fast) and pays coins.
Missions unlock in order; replay any of them for a perfect run.

## Features

- Living city: road grid, buildings, parks, crossings, cones, skid marks and
  traffic that eases off near you
- Arcade physics: acceleration, braking, reverse gear, handbrake drift,
  collision damage, camera follow with look-ahead and 3 zoom levels
- HUD: objective + live mode meter (drift/fuel/comfort/parking), timer,
  speedometer, gear indicator, damage bar, minimap and guide arrow with distance
- Garage: 4 cars (City Hatch, Metro Sedan, Drift Coupe, Cargo Truck), paint
  colours, engine/tyres/armour upgrades
- Controls: keyboard (WASD/arrows, Space handbrake, G gear, C camera,
  P pause, R restart) and on-screen touch steering + pedals on mobile
- Synthesised engine and effects with WebAudio (mutable), settings for
  sound, detail/shadows, touch layout and steering sensitivity
- Saves (coins, stars, unlocks, garage, settings) in localStorage only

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

Three original [Agent Skills](skills/) for coding assistants:

- [`canvas-game-design`](skills/canvas-game-design/SKILL.md) — dependency-free Canvas 2D game architecture, loop, physics, collisions
- [`game-ui-design`](skills/game-ui-design/SKILL.md) — HUD, menus and mission UI that read at a glance
- [`mobile-game-controls`](skills/mobile-game-controls/SKILL.md) — touch pedals/steering that coexist with keyboard

## Roadmap

- [ ] More missions + a free-drive mode
- [ ] Ghost replay of your best run
- [ ] Night / rain variants
- [ ] PWA install + offline cache
- [ ] Tilt steering option on mobile

## Contributing

Issues and pull requests welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Please keep it dependency-free, original and local-first.

## License

[MIT](LICENSE) © 2026 Saif Modan — [devbysaif.in](https://devbysaif.in) ·
saifmodan000@gmail.com
