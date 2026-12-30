---
name: realistic-svg-vehicles
description: Use when a game or product UI needs realistic car illustrations with no image assets — parameterized side-profile SVG vehicles with per-model silhouettes, paint recolouring, detailed wheels, studio backdrop and reflection, generated in browser or Node.
---

# Realistic SVG Vehicles (Parameterized, No Assets)

A menu car should look like a car, not a map icon. One pure function —
`carSVG(model, paint, opts) -> svg string` — can render a whole garage:
every model, every paint, hero/showroom/briefing/results, plus README
art. No image files, no requests, recolours instantly. Reference
implementation: `js/car-art.js` in Metro Drive Missions.

## Set up a stage coordinate system first
- Fix a `viewBox` (e.g. `640x264`) and a **ground line** (e.g. `y=222`)
  before drawing anything. Wheel centres sit on one baseline
  (`cy = ground - wheelR + overlap`), front facing one direction
  (right) for every model, so cars align in lists and stages.
- Store per-model data, not per-model code: body path, glass path,
  wheel radius + axle x positions, pillar/door x positions, mirror
  anchor, handle height, shoulder crease path, and feature flags
  (spoiler, roof rails, truck bed, charge port, grille type).
  Adding a model = adding one data row.

## Silhouettes per body type
- Draw the body as one closed cubic path. **Roofline is identity**:
  hatch = tall glasshouse ending in a near-vertical tail; sedan =
  three-box with a distinct boot deck; coupe = long bonnet, cabin set
  back, fastback tail; truck = flat bed + upright cab (straight lines
  are correct here); EV = smooth closed nose, flush details; GT = low
  roof, long bonnet, big rear wing.
- Keep wheelbase and overhangs believable: front axle well behind the
  nose, rear axle ahead of the tail. A car whose wheels touch its
  bumpers reads as a toy no matter how good the shading is.
- Vary details by flag, not by copy-pasting paths: grille treatments
  (mesh verticals, chrome bars, closed EV panel with badge ring, truck
  slats, GT intake), spoiler (lip vs tall wing on struts), roof rails,
  bed panel lines, charge-port ring, exhaust (omit it on the EV).

## Paint, sheen and glass
- Derive the whole paint from one hex: `light = mix(base, white, .42)`,
  `dark = shade(base, .58)`, `deep = shade(base, .36)`. Body fill is a
  vertical gradient light → base → dark → deep: bright roof/shoulder,
  dark lower body. That single gradient does most of the "metal" work.
- Add a diagonal **sheen** overlay (white .34 → transparent → white .16
  → black .22) clipped to the body, plus a lower-body darkening
  gradient. Then a shoulder crease: a light stroke with a darker copy
  offset 7px below at low opacity — a pressed character line for free.
- Glass is its own gradient (pale sky → slate → near-black → blue-grey)
  with two translucent white diagonal glint polygons, clipped to the
  glass path, and dark pillar strokes on top. Never flat-fill glass.
- Small truths sell scale: door shut-lines with highlighted handles,
  mirror with a pale glass inset, LED headlight (dark housing, bright
  DRL stroke, two lens circles, sky accent line), red taillight bar,
  number plate with fake text lines, side skirt between the arches.

## Wheels: build them, don't circle them
Layer, outside in: tyre disc → dashed tread ring → sidewall ring →
dark well → brake disc (radial gradient + drilled-hole dash ring) →
coloured caliper block behind the spokes → five spokes (rotated
rounded rects filled with a rim radial gradient) → hub → centre dot →
a white arc highlight on the tyre shoulder. Caliper colour = model
accent (fall back to red if the accent is white). This stack is the
difference between "real car" and "cartoon" at hero size.

## Arch masking
- Cut wheel arches out of the body with a `<mask>`: white rect minus
  black circles (arch radius = wheel radius + ~10) at both axles.
  Apply the mask to the body group only; draw wheels *after*, so tyres
  overlap the arch edge naturally.
- Stroke the arch lip (arc path, dark, ~5px) over the body so the cut
  looks like a pressed arch, not a hole. Shadow ellipse under the car
  grounds it; without contact shadow the car floats.

## Studio backdrop and reflection
- Optional backdrop group: vertical studio gradient, warm/cool radial
  glow behind the cabin, a horizon/floor line at ground level with a
  few perspective ticks. Toggle it: on for hero/showroom, off for list
  thumbnails sitting on card backgrounds.
- Reflection: `<use href="#car-group">` flipped about the ground line
  (`translate(0, 2*ground) scale(1,-1)`), opacity ~.2, masked by a
  vertical fade gradient so it dies out within ~40px. One `<use>`
  keeps file size flat no matter how detailed the car gets.

## Unique IDs, accessibility, embedding
- **Every gradient/mask/clip ID must be unique per instance**
  (`ca<n>-body`, `ca<n>-glass`, … with a module counter). Two cars on
  one page with colliding IDs silently steal each other's paint —
  the classic bug in generated SVG. Same rule when nesting the SVG
  inside a larger SVG (README hero): generate fresh, don't paste twice.
- Root: `role="img"` + `aria-label="<Model> illustration"`. If the car
  is purely decorative beside a visible name, the host can wrap it in
  `aria-hidden="true"` instead — decide per placement, not globally.
- Return a string; hosts set `innerHTML`. Keep it dependency-free and
  UMD-shaped (`window.CarArt` in browser, `module.exports` in Node) so
  tests and build scripts can require the exact same code.

## Testing in Node
- Assert every model renders: output contains its label, a `<mask>`,
  two wheel groups, and the requested paint (or its derived shades).
- Assert ID uniqueness: render two cars, extract all `id="..."`, check
  no overlap; extract all `url(#...)`/`href="#..."` and check each
  target exists in the same string.
- Assert recolouring: same model, two paints → different body gradient
  stops; white/black paints don't produce NaN or out-of-range rgb.
- Validate standalone files (e.g. a README preview embedding the car)
  with a real XML parser, and check byte size stays sane — detailed
  paths are fine, duplicated defs are not.

## Pitfalls
- Flat single-colour body = toy. The vertical paint gradient is
  non-negotiable; sheen and crease are cheap, add them.
- Glass the same darkness as tyres merges cabin and wheels into blobs.
- Reflection without a fade mask looks like a second car underground.
- Scaling a top-down gameplay sprite up for menus: different job,
  different drawing. Side profile for presentation, top-down for play.
