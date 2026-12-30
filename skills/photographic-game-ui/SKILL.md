---
name: photographic-game-ui
description: Make a browser game feel realistic with openly licensed real photography and a quiet interface — sourcing/verifying licenses, embedding photos as data URIs, photo-led menus, honest paint/colour limits, and avoiding AI-slop UI clichés. Use when illustrated/SVG art reads as fake or a game menu needs real-world realism.
---

# Photographic game UI

## Core lesson
Detailed illustration is still illustration. If users say a menu looks
fake or "AI slop", adding more gradient detail will not fix it — real
photography carries realism, and the interface around it should get
quieter, not louder.

## Source photos legally
- Use openly licensed sources only: Wikimedia Commons / Openverse with
  CC0, CC BY or CC BY-SA. Verify the license on each file's own page
  (API `extmetadata`: LicenseShortName, Artist, LicenseUrl) — never
  trust a search snippet. Reject NC and ND licenses for a distributable
  game. Avoid trademark-logo closeups; use generic product names in UI.
- Record author, license, source URL and changes (crop/resize) in a
  credits file AND in the game's settings/about screen.
- CC BY-SA adaptations must be shared alike with attribution; say so.

## Embed for offline/file://
- Download thumbnails (e.g. 960px), crop to a consistent ratio
  (16:10 cars, 16:9 backdrops), resize (~800px), recompress
  (JPEG q~68, target ≤130 KB each, ≤~1 MB total).
- Embed as base64 data URIs in a JS module (`photos.js`) with a credits
  array. No hotlinking: works on GitHub Pages, offline and `file://`,
  and survives the source site changing.
- Test it: every photo is a valid JPEG data URI of sane size, every
  credit has author + open license + source, credits file matches.

## Design around photography
- Photo first, chrome last: full-bleed backdrop, hero photo card,
  photo thumbnails on cards, showroom photo with specs beside it.
- Quiet interface: near-black or white surfaces, one accent, system
  font, normal-case headings, plain rectangular buttons.
- Avoid slop signals: italic uppercase display type, gradient text,
  angled clip-path buttons, glassmorphism stacks, radial-glow soup,
  candy colour-coded cards, emoji icons.
- Be honest about limits: photos cannot recolour — label paint/trim
  pickers for where they actually apply (e.g. in-game model), and keep
  photographed colours in menus.

## Gameplay realism pass (stylised, graded)
- Procedural asphalt texture tile (grain, tar patches, cracks, oil,
  wet sheen) as a canvas pattern; facade shadow lines, framed
  windows, layered tree canopies, clear-coat sheen on vehicles.
- Always-on vignette/colour grade, speed streaks, filtered road noise
  under engine audio. State plainly that top-down gameplay is
  stylised — menus photographic, driving textured and graded.
