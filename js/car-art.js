/* Metro Drive Missions v4 — in-game realism helpers.
   Filename kept from v3 (the GitHub snapshot push cannot delete remote files);
   the v3 SVG illustration cars are gone. Menus now use real photographs
   (js/photos.js); this module provides procedural asphalt texture and
   photographic colour grading / speed streaks for the top-down world.
   Works in browser (window.Realism) and Node (tests, no DOM needed). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Realism = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function rng(seed) {
    let s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  let cachedPattern = null, cachedWet = null;
  /* 256x256 tileable asphalt: aggregate grain, tar patches, hairline cracks,
     oil stains, wet puddle sheen. CanvasPattern, or null without a DOM. */
  function asphaltPattern(ctx, wet) {
    if (typeof document === 'undefined' || !ctx || !ctx.createPattern) return null;
    if (cachedPattern && cachedWet === !!wet) return cachedPattern;
    const S = 256;
    const tile = document.createElement('canvas'); tile.width = S; tile.height = S;
    const g = tile.getContext('2d');
    const rand = rng(wet ? 90210 : 4177);
    g.clearRect(0, 0, S, S);
    for (let i = 0; i < 2600; i++) {
      const v = rand();
      g.fillStyle = v > 0.72 ? 'rgba(255,255,255,.13)' : v > 0.4 ? 'rgba(0,0,0,.16)' : 'rgba(120,135,150,.12)';
      g.fillRect(rand() * S, rand() * S, 1.6, 1.6);
    }
    for (let i = 0; i < 5; i++) {
      const x = rand() * S, y = rand() * S, w = 40 + rand() * 90, h = 26 + rand() * 60;
      g.fillStyle = 'rgba(8,10,13,.20)';
      g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 7); else g.rect(x, y, w, h); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 2; g.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = rand() * S, y = rand() * S, r = 12 + rand() * 26;
      const grad = g.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, 'rgba(5,6,9,.34)'); grad.addColorStop(1, 'rgba(5,6,9,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
    g.strokeStyle = 'rgba(0,0,0,.34)'; g.lineWidth = 1.1;
    for (let i = 0; i < 7; i++) {
      let x = rand() * S, y = rand() * S, a = rand() * Math.PI * 2;
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 9; j++) { a += (rand() - 0.5) * 1.1; x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); }
      g.stroke();
    }
    if (wet) {
      for (let i = 0; i < 6; i++) {
        const x = rand() * S, y = rand() * S, r = 16 + rand() * 34;
        const grad = g.createRadialGradient(x, y, 1, x, y, r);
        grad.addColorStop(0, 'rgba(175,205,235,.20)'); grad.addColorStop(1, 'rgba(175,205,235,0)');
        g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      }
    }
    cachedPattern = ctx.createPattern(tile, 'repeat');
    cachedWet = !!wet;
    return cachedPattern;
  }
  /* Screen-space photographic finish: vignette, dusk warmth, speed streaks.
     Top-down gameplay stays stylised — this grades it like a photo. */
  function grade(ctx, W, H, time, speed, now) {
    if (!ctx) return;
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, time === 'night' ? 'rgba(2,5,14,.42)' : 'rgba(10,12,16,.26)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (time === 'dusk') { ctx.fillStyle = 'rgba(255,150,70,.07)'; ctx.fillRect(0, 0, W, H); }
    if (speed > 250) {
      const t = Math.min(1, (speed - 250) / 220);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.16 * t).toFixed(3) + ')';
      ctx.lineWidth = 2;
      const rand = rng(Math.floor(now / 90));
      ctx.beginPath();
      for (let i = 0; i < 26; i++) {
        const edge = rand();
        const x = edge < 0.5 ? rand() * W * 0.16 : W - rand() * W * 0.16;
        const y = rand() * H;
        const len = 40 + rand() * 90 * t;
        ctx.moveTo(x, y); ctx.lineTo(x, y + len);
      }
      ctx.stroke(); ctx.restore();
    }
  }
  return { asphaltPattern, grade, _rng: rng };
});
