# Changelog

## v4.3.1

- Track keyboard aliases and touch pointers independently. Clear held controls on pause, restart, and loss of focus.
- Prioritize braking over throttle, improve low-speed steering response, and make the dashboard gear selector clickable.
- Check red-light violations at the intersection entrance so departing from a spawn inside a junction carries no penalty.
- Replace the player cars and garage paint previews with original overhead vehicle art, rendered with contact shadows and responsive lighting.
- Start the driving camera closer and show live keyboard input in the desktop dashboard.

## v4.3.0

- Add Electric Tour, a free-to-try Volt EV with battery use, regenerative braking, three chargers, and roadside recovery.
- Discover three landmarks and earn a one-time reward at each. The city map and route picker also work in Free Roam.
- Open the next unfinished campaign mission directly from Home.
- Run driving simulation at 60 fixed steps per second. Traffic follows its lane, queues behind cars, and shows brake lights when slowing. Signals restart at the same phase on retry.
- Use a quieter motor sound for the Volt EV, keep Daily results out of campaign records, and award the daily bonus for the date the session started.
- Add repository checks in GitHub Actions and document the tour, controls, and roadmap.

## v4.2.0

- Add model-specific in-game vehicles and an interactive garage paint preview.
- Guide drivers along streets with a minimap route and turn-aware arrow.
- Make braking stop at zero, with longer stops in rain. Require the full car to fit inside the parking bay.
- Apply the advertised night and rain conditions to Night Park and Rain Drift.
- Fit the driving controls on narrow phones and reduce camera motion when requested by the device.
- Add a gameplay capture, a shorter README, and a prioritized development roadmap.

## v4.1.0 — 2026-12-30
- Photo cohesion polish after live visual check: all 6 car photos
  re-cropped tighter to a uniform 16:10 (license plates, background
  cars and parking-lot clutter out of frame where feasible; credits
  updated, licenses unchanged) with one shared colour grade, plus a
  consistent CSS grade (saturate/contrast) and bottom-gradient/vignette
  overlay on hero, showroom, garage cards and mission thumbnails so
  the snapshots read as one designed set.
- Home backdrop overlay lightened so the city-at-night photo actually
  reads as a city; hero stage widened to a tighter crop on the car.
- Mission cards rebuilt compact and horizontal (thumbnail left,
  content right, no tall empty dark half); locked cards dimmed but
  the photo stays recognisable, lock badge on the thumbnail.
- Garage cards matched: fixed 16:10 image height, aligned
  name/stats/price, full-width action button, SELECTED badge.
- Cache-bust `?v=4.1.0` on all subresources; tests updated.

## v4.0.1 — 2026-12-30
- Fix: real photos not rendering for returning visitors. GitHub Pages /
  browser cache served v3 `js/game.js` + `css/style.css` under the new v4
  `index.html` (cache-busting the page URL does not bust subresources), so
  the hero/garage showed v3 SVG cars and mission cards had no thumbnails.
  All subresources now carry `?v=4.0.1`; bump the query every release.
- Fix: "YOUR CAR · REAL PHOTO" hero label wrapping; mission-map header
  coins/stars pill clipping at the right edge on small screens.
- Regression test: subresources versioned, MetroPhotos/MODE_PHOTO wired,
  no emoji in UI strings (17 tests total).

## v4.0.0 — 2026-12-30
- Real photography replaces illustration: all 6 cars (City Hatch,
  Metro Sedan, Drift Coupe, Cargo Truck, Volt EV, Apex GT) and the
  city backdrop are actual photographs, openly licensed from
  Wikimedia Commons (CC BY / CC BY-SA only, verified per image),
  cropped/resized/compressed (~570 KB total) and embedded as data
  URIs in `js/photos.js` — offline and `file://` safe, no hotlinking.
  Attribution in `docs/credits.md`, README and Settings.
- UI rebuilt around the photos: full-bleed city home with real hero
  car, photo mode cards, mission-card thumbnails per mode, garage
  photo showroom/cards, briefing/results car photos. Interface
  deliberately quiet: near-black, white type, one amber accent,
  system font, plain buttons — italic gradient type, angled
  clip-paths, glassmorphism and candy colour cards removed.
- Paint honesty: garage photos keep their photographed colour; the
  picker is "In-game paint" for missions.
- In-game realism: procedural asphalt texture (grain, tar patches,
  cracks, oil stains, wet sheen), facade shadow lines + framed
  windows, layered tree canopies, car clear-coat sheen, vignette /
  colour grading, peripheral speed streaks, road/tyre noise layered
  under the engine. Top-down gameplay remains stylised — stated
  honestly in README/design notes.
- v3 SVG car illustrations removed from the UI; `js/car-art.js`
  repurposed as realism helpers (filename kept: snapshot push cannot
  delete remote files). Tests updated: photos/credits/license checks
  (16 total). Gameplay, missions, controls and saves unchanged.

## v3.0.0 — 2026-12-30
- Design overhaul: Home, mission map, garage, briefing, HUD, pause,
  results, achievements, settings and how-to rebuilt on a proper design
  system — layered ink backdrop with amber/sky glows, glass panels,
  italic uppercase display type, angled primary buttons, colour-coded
  mode cards, sticky panel headers, branded splash screen.
- Realistic SVG cars (`js/car-art.js`, original artwork, no image
  assets): six side-profile models (City Hatch, Metro Sedan, Drift
  Coupe, Cargo Truck, Volt EV, Apex GT) with per-model silhouettes,
  glasshouse, grilles, LED lights and detailed wheels (tread, brake
  disc, caliper, spokes). Any of the 12 paints recolours the car via
  derived shades; studio backdrop + floor reflection on Home, Garage
  showroom, Briefing and Results. Garage collection is now visual
  cards with per-car art; paint swatches are 48px glossy spheres.
- HUD small-screen fixes: at 360px portrait the objective/timer keep
  full width and the six action buttons wrap to their own row instead
  of overflowing; 46px icon buttons, grouped glass dash cluster,
  gradient pedals, larger touch targets across settings/menus.
- Accessibility: visible focus rings, `prefers-reduced-motion` support,
  aria-labelled car art. Gameplay, missions, controls and saves
  unchanged from v2.
- New Agent Skill: realistic-svg-vehicles (seven total). New docs:
  `docs/design-notes.md` (section-by-section UI audit) and a regenerated
  1200x630 README hero (`docs/preview.svg`) with the Apex GT studio shot.

## v2.0.0 — 2026-12-30
- Real-game visual overhaul: detailed gradient cars (steering/spinning
  wheels, brake/reverse/indicator lights, headlight cones), shop signs,
  lit windows, traffic lights, street lamps, particles (drift smoke, nitro
  flame, crash sparks, rain spray, damage smoke), camera shake + speed zoom.
- Day / dusk / night and clear / rain weather (rain lowers grip).
- 24 missions in 3 chapters, new Slalom + Delivery modes; Free Roam mode;
  date-seeded Daily Challenge with night/rain modifiers and bonus coins.
- Nitro boost (Shift / N2O button), horn (H), photo mode (PNG download),
  steering-wheel touch control option, red-light penalties (traffic obeys
  lights too), speedometer dial HUD.
- Driver profile with XP levels, 12 achievements, best-time records,
  garage showroom with stat bars, 2 new cars (Volt EV, Apex GT), 12 paints.
- Three new Agent Skills: game-visual-polish, canvas-particle-effects,
  game-progression-design. Tests expanded to 15.

## v1.0.0 — 2026-12-30
- First public release: 15 missions across Parking, Speed, Drift, Fuel Saver,
  Highway and VIP Smooth modes in a top-down traffic city.
- Garage with 4 cars, paint and engine/tyres/armour upgrades; coins + 1-3
  star ratings; mission map with unlocks; localStorage saves.
- Keyboard + touch controls, minimap, guide arrow, synthesised WebAudio
  sound, settings (sound/detail/touch/steering).
- Pure-logic core (`js/core.js`) with Node tests; three original Agent Skills.
