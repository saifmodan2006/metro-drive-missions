# Changelog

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
