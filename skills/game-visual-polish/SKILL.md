---
name: game-visual-polish
description: Use when a canvas game looks flat or generic — add depth, lighting, day/night, weather and detailed sprites with zero external assets.
---

# Game Visual Polish (Canvas, No Assets)

Real-game feel comes from layered light and motion, not from image files.
Everything below is plain Canvas 2D paths and gradients.

## Cars that look like cars
1. **Gradient body**: linear gradient across the width (dark edge, bright
   shoulder, base, dark edge) sells curved metal in one fill.
2. **Glasshouse**: windshield-to-rear gradient, roof panel in body colour,
   a small white glint rectangle on the windshield.
3. **Wheels tell the truth**: front wheels rotate with steering input, all
   wheels show a spinning spoke line; mirrors, grille, spoiler, stripe.
4. **Lights communicate**: brake-light flare with `shadowBlur`, white
   reverse light, blinking amber indicators, headlight cones at night
   (translucent gradient triangles drawn under the body).

## City depth
- Sidewalk slab under each block, building shadow offset, roof inset with
  stroke, rooftop units, lit windows at night, coloured shop sign boards
  with awning shadow — all seeded-deterministic so the map is stable.
- Parks: path curves, trunk + radial-gradient tree canopies.
- Roads: edge lines, yellow centre dashes, zebra crossings on all four
  sides, stop lines, working traffic-light heads, street lamps with
  radial glow at dusk/night.

## Atmosphere without killing readability
- Day/dusk/night as palette swaps + screen-space overlays (dusk orange
  wash, night blue + vignette). Keep the objective beacon saturated.
- Rain: slanted streak lines in screen space, wet-road shine strips,
  spray particles behind tyres, and a real grip reduction (0.82x) so
  weather is a mechanic, not a filter.
- Camera: look-ahead, speed-based zoom-out, crash shake decaying fast.

## Performance rules
- Precompute decor (windows, trees, signs) once at load; per-frame work is
  fills only. Cull by viewport. Cap particles; halve counts on low quality.
