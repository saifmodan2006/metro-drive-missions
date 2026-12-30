---
name: mobile-game-controls
description: Use when adding touch controls to a browser game — on-screen steering and pedals that coexist with keyboard input, handle multi-touch, and respect safe areas and screen sizes.
---

# Mobile Game Controls

Touch controls fail when they are an afterthought: buttons that miss taps,
steering that fights the pedals, or a layout that covers the action. Design
them as a first-class input method sharing one input state with the keyboard.

## One input state
- Keep a single `input = { gas, brake, left, right, hand }` object. Keyboard
  keydown/keyup and touch pointer events both write to it; the game loop
  only ever reads it. No parallel touch logic in physics.
- Discrete actions (gear toggle, camera, pause) are click handlers, not
  held-state — keep them visually separate from pedals.

## Layout that respects thumbs
- Steering bottom-left (two round buttons), pedals bottom-right: GAS taller
  than BRAKE, colour-coded green/red at partial opacity so the road shows
  through. Handbrake and gear as small round buttons above the pedals.
- Minimum 54px targets; steering 72px; pedals at least 76x104px. Gaps of
  10px so adjacent presses don't collide.
- Pad with `env(safe-area-inset-bottom)`; keep HUD (speed/gear/minimap)
  above the control band so nothing overlaps.
- Show controls by capability, not user-agent: `ontouchstart` /
  `navigator.maxTouchPoints`, with a settings override (auto/on/off).

## Pointer handling
- Use Pointer Events (`pointerdown/up/cancel/leave`) so mouse, touch and
  pen share code and multi-touch works (steer + gas simultaneously).
- `preventDefault()` on press, `touch-action: none` and
  `user-select: none` on buttons, suppress `contextmenu` — otherwise the
  browser scrolls, zooms or long-press-selects mid-corner.
- Visual pressed state (brightness/scale) on the exact button touched;
  clear it on every release path, including sliding off the button.
- Viewport: `maximum-scale=1, user-scalable=no, viewport-fit=cover` for the
  game page so double-taps don't zoom the canvas.

## Feel
- Buttons set held-state instantly; smoothing lives in the physics (steering
  lerp), not in input delay.
- Add a steering-sensitivity setting; thumbs differ more than keyboards.
- Test the hardest simultaneous input your game needs (steer + gas +
  handbrake) on a real phone size before shipping.

## Checklist
- [ ] Keyboard and touch write to the same input object
- [ ] Multi-touch steering + pedal verified; release paths all clear state
- [ ] Safe-area padding; controls never cover objective/timer/minimap
- [ ] Settings override for touch visibility; auto-detect by capability
- [ ] No scroll/zoom/selection interference during play
