# Metro Drive Missions v4.1.0

**Short city missions. Clean driving wins. Free, open source, no ads.**

![Metro Drive Missions v4.1.0 preview — real car photography over a city street at night](docs/preview.svg)

A mission-based city driving game that runs in any browser: park in tight
bays, sprint checkpoint to checkpoint, drift corners, save fuel, weave
highway traffic, chauffeur a VIP smoothly, thread slaloms and dash
deliveries — across **24 missions in 3 chapters**, plus **Free Roam** and a
**Daily Challenge**, in a living top-down city with working traffic lights,
day/dusk/night and rain. Earn coins, stars and XP, unlock 6 cars, paint
them, upgrade them, chase 12 achievements and best times. No install, no
account, no ads, no timers. Your progress never leaves your browser.

*Genre research: [`docs/research.md`](docs/research.md). Design audit,
including why the v3 illustrated look failed and how v4 rebuilt around
real photography: [`docs/design-notes.md`](docs/design-notes.md).
Photo licenses and attribution: [`docs/credits.md`](docs/credits.md).*


> **v4.1.0 polish:** photos re-cropped tighter (license plates and
> parking-lot clutter out of frame), one shared colour grade + gradient
> overlay across hero/showroom/cards, lighter city-night home backdrop,
> compact horizontal mission cards, matched garage cards. Every CSS/JS
> subresource carries a `?v=4.1.0` cache-busting query. GitHub Pages/browsers had cached the v3
> `game.js`/`style.css` under the new v4 HTML, so real photos never rendered
> for returning visitors. **Release rule: bump the `?v=` query on every
> subresource with every release.**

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

## What's new in v4 — real photography, quieter UI

v3's illustrated cars still looked like illustrations — detailed, but
flat, wrapped in italic gradient type and glass panels. v4 replaces
that whole presentation:

- **Real car photographs** (`js/photos.js`): all 6 cars and the city
  backdrop are actual photographs, openly licensed from Wikimedia
  Commons (CC BY / CC BY-SA, no NC/ND), cropped/resized and embedded
  as data URIs (~570 KB total) so the game works offline and from
  `file://` with no hotlinking. Full attribution in
  [`docs/credits.md`](docs/credits.md) and in Settings. Garage photos
  show each car in its photographed colour; the paint picker is now
  "In-game paint" and colours your car in missions.
- **Photographic menus**: Home is a full-bleed city-at-night photo
  with your real car as the hero; mode cards, mission cards, garage
  showroom/cards, briefing and results all use the photos.
- **Quieter interface**: near-black surfaces, white type, one amber
  accent, system font, plain buttons. No italic display type, no
  gradient text, no angled clip-paths, no glassmorphism stacks.
- **In-game realism pass**: procedural asphalt texture (aggregate,
  tar patches, cracks, oil stains, wet sheen), facade shading and
  framed windows, layered tree canopies, clear-coat sheen on cars,
  vignette/colour grading, speed streaks, and road/tyre noise layered
  under the engine sound. Gameplay remains top-down and stylised —
  menus are photographic, driving is textured and graded, stated
  honestly rather than dressed up.

Gameplay, missions, controls and saves are unchanged from v2/v3.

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

- **Real menu photography**: openly licensed photos of all 6 cars and
  the city (see v4 above + `docs/credits.md`), plus detailed cars in
  gameplay with steering/spinning wheels, brake/reverse/indicator
  lights, headlight cones, textured asphalt, shop signs, lit windows,
  parks, crossings, traffic lights, street lamps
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
  Truck, Volt EV, Apex GT) as real photo cards with stat bars,
  12 in-game paints, engine/tyres/armour upgrades
- **Controls**: keyboard (WASD/arrows, Space handbrake, Shift nitro, H horn,
  G gear, C camera, P pause, R restart) and touch pedals with buttons or a
  draggable **steering wheel**; **photo mode** saves a PNG of your drive
- Synthesised engine, road/tyre noise, horn and effects with WebAudio (mutable); settings for
  sound, detail, time of day, weather, touch layout, steering style
- Saves (coins, stars, XP, achievements, garage, settings) in localStorage

## Project layout

```
index.html          screens + HUD markup
css/style.css       all UI styling incl. v4 photographic UI (no framework)
js/core.js          pure game logic: physics, levels, scoring (Node-testable)
js/photos.js        real licensed car/city photos as data URIs + credits
js/car-art.js       v4 realism helpers: asphalt texture, colour grading
                    (legacy filename — snapshot push cannot delete files)
js/game.js          canvas rendering, input, UI wiring, sound
tests/              node tests/core.test.js
docs/               research note, design notes, photo credits, preview
skills/             original Agent Skills (SKILL.md format)
```

## Agent Skills included

Eight original [Agent Skills](skills/) for coding assistants:

- [`canvas-game-design`](skills/canvas-game-design/SKILL.md) — dependency-free Canvas 2D game architecture, loop, physics, collisions
- [`game-ui-design`](skills/game-ui-design/SKILL.md) — HUD, menus and mission UI that read at a glance
- [`mobile-game-controls`](skills/mobile-game-controls/SKILL.md) — touch pedals/steering that coexist with keyboard
- [`game-visual-polish`](skills/game-visual-polish/SKILL.md) — depth, lighting, night/rain and detailed sprites with no assets
- [`canvas-particle-effects`](skills/canvas-particle-effects/SKILL.md) — pooled particles: smoke, nitro, sparks, spray
- [`game-progression-design`](skills/game-progression-design/SKILL.md) — chapters, XP, achievements and daily challenges, server-free
- [`realistic-svg-vehicles`](skills/realistic-svg-vehicles/SKILL.md) — parameterized realistic car SVG: silhouettes, paint, wheels, studio reflection
- [`photographic-game-ui`](skills/photographic-game-ui/SKILL.md) — real licensed photography in game menus: license verification, data-URI embedding, quiet UI, honest limits

## Roadmap

- [x] More missions + free-drive mode (v2)
- [x] Night / rain variants (v2)
- [x] Realistic car presentation + full UI design overhaul (v3)
- [x] Real licensed car photography + quiet photographic UI (v4)
- [ ] Ghost replay of your best run
- [ ] PWA install + offline cache
- [ ] Tilt steering option on mobile
- [ ] Online leaderboards (opt-in)

## Contributing

Issues and pull requests welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Please keep it dependency-free, original and local-first.

## License

Code and original artwork: [MIT](LICENSE) © 2026 Saif Modan.
Menu photographs are openly licensed by their photographers — see
[`docs/credits.md`](docs/credits.md) for author, license and source
per photo. Car names in photo titles belong to their owners; this
game uses generic model names and is not affiliated with any
manufacturer. — [devbysaif.in](https://devbysaif.in) ·
saifmodan000@gmail.com
