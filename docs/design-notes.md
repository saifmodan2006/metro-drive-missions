# Metro Drive Missions v3 — UI design notes

This note records the v3 design audit: what was weak in v2, which
reference principles were taken from well-known driving games, and what
changed section by section. It is a design record, not marketing copy —
including what was *not* verified visually (see "Verification honesty"
at the end).

## Why v3 exists

After playing v2, the verdict was blunt: the UI was "currently not good".
The game underneath was already rich (24 missions, Free Roam, Daily,
nitro, night/rain, traffic lights, XP, achievements), but the screens
did not look or feel like a driving game:

- The hero car on Home and in the Garage showroom was a **top-down toy
  car** — the same sprite style as gameplay, scaled up. It read as a
  map icon, not as *your car*. There was no paint sheen, no glass, no
  wheels worth looking at, and every model looked like a recoloured
  rectangle with a roof.
- Panels and cards were **flat navy boxes** with a 1px border. Home,
  mission map, garage, achievements and settings all had the same
  visual weight, so nothing had hierarchy: the primary action did not
  dominate, and secondary information competed with it.
- There was **no depth**: no studio lighting, no reflection, no layered
  backdrop, no angled/energetic shapes. Type was upright and generic.
- On a **360px portrait phone**, the HUD top row (objective card +
  timer + six 44px action buttons) could not fit on one line: the
  objective card was squeezed to `52vw`, and the action row risked
  overflow or crowding the timer. Several touch targets sat at or
  below comfortable size (39px HUD icons on small screens, 42px paint
  swatches, ~24px checkboxes, small selects).
- Home ended in a **cluttered fineprint block** — two dense lines of
  13px controls text doing the job of a help screen.
- Briefing and Results were text-only panels; the car you were about
  to drive (or had just driven) never appeared, so the reward loop had
  no visual payoff.

## Reference principles (principles only)

No assets, layouts, names or trademarks were copied. What was taken is
*principles* that successful driving games share:

- **Dr. Driving — simplicity.** One clear thing to do per screen,
  mission cards that say the mode and the goal in plain words, and a
  home screen a first-time player understands in seconds. Metro Drive
  keeps its one-primary-action rule and plain-language objectives.
- **Asphalt series — hero-car home + angled CTAs.** The car is the
  poster: large, lit like a studio shot, with the title and a bold,
  slanted primary button underneath. v3's Home is built around a big
  side-profile car stage, italic uppercase display type and a
  clip-path angled primary button.
- **CSR Racing — garage showroom + stat bars.** The garage is a
  showroom, not a list: one large car on a lit stage, name and stat
  bars beside it, then the collection as visual cards you can compare
  at a glance. Paint is presented as glossy swatches, not dots.
- **Real Racing — clean HUD.** During driving, corners carry glanceable
  instruments (objective, timer, speed, minimap) and the centre of the
  screen stays clear for the road. v3 keeps that corner discipline and
  fixes the small-screen crowding instead of adding more chrome.

## The v3 design system

- **Realistic SVG cars** (`js/car-art.js`, original artwork): six
  side-profile models — City Hatch, Metro Sedan, Drift Coupe, Cargo
  Truck, Volt EV, Apex GT — each with its own silhouette, roofline,
  glasshouse, pillars, doors, mirrors, grille treatment (mesh / bars /
  closed EV panel / truck slats / GT intake), spoiler or roof rails
  where they belong, LED headlight and taillight, number plate and
  exhaust (except the EV). Wheels are built, not drawn as circles:
  tyre with tread dashes, sidewall ring, brake disc with drilled
  holes, coloured caliper, five gradient spokes and a hub highlight.
  Paint is a parameter: any of the 12 garage paints recolours the body
  through derived light/mid/dark/deep shades, so the hero, showroom,
  briefing and results always show *your* car in *your* paint.
- **Studio stage**: dark gradient backdrop, warm/cool glow, floor line
  with perspective ticks, soft contact shadow and a faded floor
  reflection under the car. Used on Home, Garage, Briefing and Results.
- **Layered backdrop**: screens sit over a deep-ink gradient with two
  coloured glows (amber top-left, sky top-right), a faint vertical
  grid, and glass panels (translucent fill + backdrop blur + light
  border + large soft shadow). Depth comes from layering, not borders.
- **Type**: system rounded stack (no webfont download), italic
  uppercase display headings with a gradient accent word, tabular
  numerals for timers/speed/coins so digits never jitter.
- **Colour jobs**: amber = primary action / rewards, sky = information
  and focus, teal/green = success, red = danger. Mode cards and
  mission chips each carry their own hue so screens scan by colour.
- **Touch targets**: primary buttons ≥58px, menu pills ≥48px, back
  buttons ≥44px, paint swatches 48px, setting rows ≥58px with 28px
  checkboxes and ≥46px selects, HUD icon buttons 46px.
- **Motion with an off switch**: rise-in screens, star pop on results,
  splash load bar — all collapsed under
  `prefers-reduced-motion: reduce`. Focus rings are visible
  (`:focus-visible`, sky outline) for keyboard players.

## Section by section

### Splash (new)
v2 dropped the player straight onto Home. v3 opens with a short
branded splash — italic METRO DRIVE / letter-spaced MISSIONS, amber
glow, load bar — that fades out after ~0.65s. It sets the tone, masks
first paint, and never blocks input once done.

### Home
- *v2 weak*: top-down toy hero overlapping the title, four identical
  navy mode cards, dense fineprint.
- *v3*: profile bar (avatar, level, XP bar) and wallet as glass pills;
  a full-width **car stage** showing the selected car in the selected
  paint on the studio backdrop, with a "YOUR CAR / <model>" plate;
  left-aligned italic title with gradient "Missions" and a v3.0 chip;
  four mode cards with distinct gradient identities (amber Missions as
  the loud primary, teal Free Roam, violet Daily, burnt-orange Garage),
  icon chips and 126px minimum height; pill menu row (Achievements /
  How to play / Settings); fineprint kept but width-capped and quieter.
- *360px portrait*: mode cards become a 2×2 grid (112px min height),
  title steps down to 40px, profile/wallet stay on one row, and the
  page scrolls vertically instead of squeezing. *Desktop*: hero column
  widens to 860px so the car stage reads as a poster, not a thumbnail.
  *Short landscape*: car stage is height-capped (38dvh) and fineprint
  hides so Play stays reachable without scrolling.

### Mission map
- *v2 weak*: uniform flat cards, small type, wallet easy to lose.
- *v3*: sticky panel header (Back / title / wallet always visible
  while scrolling the 24 missions), chapter headings with rule lines,
  taller cards (138px) with a sky→amber top accent bar, larger mission
  names, sky mission numbers, mode chips, stars and best times.
  Locked cards stay dimmed with a lock icon.
- *360px*: grid auto-fills at ≥168px columns, so cards go one-to-two
  across without text crushing; header stays pinned. *Desktop*: wide
  880px panel, three-plus columns, hover lift.

### Garage
- *v2 weak*: showroom was a top-down sprite in a navy box; the car
  list was text rows with tiny canvas thumbnails.
- *v3*: true showroom — large studio-stage car (selected model +
  paint, with reflection) beside a glass info card (italic model name,
  description, stat bars with numeric outputs). Below, the collection
  is a two-column grid of visual cards, each with its own side-profile
  SVG art, selected state ringed in amber. Paint swatches are 48px
  glossy spheres; upgrades are glass rows with pips and ≥46px buttons.
- *360px*: showroom stacks (car above info), collection goes
  single-column so each car's art stays large. *Desktop*: showroom
  splits 1.55fr/1fr, collection two columns.

### Briefing
- *v2 weak*: text-only panel; no sense of the car or stakes.
- *v3*: small studio car stage at the top (your car, your paint),
  mode chip, italic mission title, and a four-stat strip (Time /
  Traffic / Reward / Best) as glass tiles. Primary action is the
  angled amber "Start mission" button.
- *360px*: stat strip wraps to 2×2; buttons full-width ≥50px.

### HUD
- *v2 weak*: six action buttons + objective + timer fought for one
  row; at 360px the objective shrank to 52vw and icons dropped to
  39px; dash elements floated as separate boxes.
- *v3*: darker glass cards with stronger borders; 46px icon buttons;
  speedometer, gear and damage/nitro grouped into one glass dash
  cluster; minimap gets a clearer frame; pedals get gradient fills
  (green gas, red brake) and steering buttons a darker glass so they
  read over bright road. Corner discipline kept: objective top-left,
  timer top, actions top-right, minimap bottom-left, dash bottom-right,
  centre clear.
- *360px portrait*: the top row **wraps deliberately** — objective and
  timer share the first line at full readable width, and the six
  action buttons move to a second right-aligned row instead of
  overflowing or shrinking. Guide arrow and achievement toast shift
  down to clear the wrapped row. Damage card hides (nitro and speed
  stay). *Desktop*: single top row as before, no wasted space.

### Pause
- *v2 weak*: plain centred panel, no context.
- *v3*: same calm structure (it was already clear), now on the glass
  panel system with italic heading, mission context line, angled
  primary Resume, and ≥50px full-width actions (photo, restart, quit).
  Deliberately no car art here — pause should be instant and quiet.

### Results
- *v2 weak*: stars and numbers on a flat panel; no visual payoff.
- *v3*: studio car stage of the car you just drove, result kicker,
  staggered star-pop animation, italic headline, four-stat strip
  (Coins / XP / Damage / Time), achievement unlock lines, then angled
  primary Next, Retry, Map — celebrate first, direct second.
- *360px*: stat strip 2×2, actions full-width.

### Achievements
- *v2 weak*: flat cards, locked/unlocked differed only by opacity.
- *v3*: taller cards (150px), icon chips that turn amber-gradient when
  unlocked, amber border + tint on unlocked cards, explicit state line
  ("Unlocked" / progress), sticky header with the 0/12 counter.
- *360px*: auto-fill grid collapses gracefully; *desktop*: multi-column.

### Settings
- *v2 weak*: small checkboxes/selects, tight rows.
- *v3*: ≥58px rows, 28px checkboxes, ≥46px selects, sticky header,
  danger-styled reset kept visually separate, version fineprint.
  Every control is now a comfortable thumb target at 360px.

### How to play
- *v2 weak*: two-column wall of text.
- *v3*: each topic (Drive, Traffic lights, Parking, Speed/Highway/
  Slalom/Delivery, Drift, Fuel Saver & VIP, Free Roam & Daily, Stars/
  XP/coins) is its own glass card with an amber heading and `<kbd>`
  key caps. Two columns on desktop, one column at 360px.

## What did not change

Gameplay, physics, missions, controls (WASD/arrows, Space handbrake,
Shift nitro, H horn, G gear, C camera, P pause, R restart, touch
pedals/buttons/steering wheel), saves and the dependency-free,
no-ads, local-first rules are untouched. v3 is a design overhaul, not
a content update — the top-down gameplay rendering stays top-down;
only the *presentation* of cars in menus became realistic side
profiles.

## Verification honesty

There is **no headless browser available in this environment**, so v3
was not screenshot-verified. The audit above is a DOM/CSS/geometry
review: reading `index.html` and `css/style.css`, checking breakpoint
maths by hand (e.g. HUD row widths at 360px, grid minimums, target
sizes), and programmatic checks (Node tests, SVG XML validation,
string/geometry assertions on generated car art). Real-device visual
confirmation — especially 360px portrait HUD wrap, short-landscape
home, and paint legibility on the lightest/darkest colours — still
needs a human pass in a browser before calling the design "seen".

---

# v4 — why v3 failed, and the photographic rebuild (2026-12-30)

Saif's verdict on v3 was blunt: no section looked realistic; it felt
like "AI slop". He was right. v3's cars were detailed *illustrations* —
flat SVG side profiles with gradient paint — and the interface around
them used the exact visual clichés that read as generated: italic
uppercase display type, gradient text, angled clip-path buttons,
glassmorphism panels stacked on radial glows, colour-coded candy mode
cards. More detail inside an illustration does not make it a photograph,
and decoration is not design.

## v4 approach

- **Real photographs carry the realism.** Home, garage, vehicle cards,
  mission thumbnails, briefing and results now use actual photographs
  of real cars and a real city street at night, openly licensed from
  Wikimedia Commons (CC BY / CC BY-SA; see `docs/credits.md`), cropped
  and embedded as data URIs in `js/photos.js` (~570 KB total) so the
  game still works offline and from `file://` with no hotlinking.
- **The interface got quieter, not louder.** Near-black surfaces,
  white type, one amber accent, system font, normal case headings,
  plain rectangular buttons (white primary, dark secondary). No
  italics, no gradient text, no clip-paths, no glass stacks. Reference
  principles: Real Racing / CSR clean menus and Apple product pages —
  photography first, chrome last.
- **Honest paint.** Photos cannot recolour, so garage photos show each
  car in its photographed colour and the paint picker is now labelled
  "In-game paint" — it colours your car in missions, as before.
- **In-game realism pass.** Procedural asphalt texture (aggregate,
  tar patches, cracks, oil stains, wet puddle sheen), building facade
  shadow lines and framed windows, layered tree canopies, clear-coat
  sheen on cars, always-on vignette/colour grade, peripheral speed
  streaks, and filtered road/tyre noise layered under the engine.
- **Cleanup.** The v3 SVG car illustrations are deleted from the UI.
  `js/car-art.js` keeps its filename only because the GitHub snapshot
  push cannot delete remote files; it now contains the realism helpers
  (asphalt pattern + grading) actually used by the game.

## Honest limits

Menus and showroom are photographic now. Gameplay is still a top-down
canvas city — textured and graded, but stylised, not photorealistic.
That is a genre/format limit of a dependency-free browser game, stated
plainly rather than dressed up. A real-device visual pass is still
worthwhile; automated checks cover layout maths, tests and smoke flow.

## v4.0.1 cache lesson

Returning visitors saw v4 HTML with cached v3 `game.js`/`style.css`, so the
photo UI never rendered. Cache-busting the page URL does not bust
subresources. Rule: every CSS/JS reference in `index.html` carries
`?v=<version>`, bumped on every release, enforced by a regression test.
