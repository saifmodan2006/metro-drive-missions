/* Metro Drive Missions — original realistic SVG vehicle illustrations.
   Dependency-free, parameterized by model + paint. No external images.
   Works in browser (window.CarArt) and Node (tests). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CarArt = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  let uid = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rgb(hex) {
    const n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function shade(hex, f) {
    const c = rgb(hex).map(v => Math.round(clamp(v * f, 0, 255)));
    return 'rgb(' + c.join(',') + ')';
  }
  function mix(hex, target, t) {
    const a = rgb(hex), b = rgb(target);
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';
  }

  /* Side-profile silhouettes, front facing right. viewBox 640x264, ground y=222.
     Each model has a genuinely different roofline, glasshouse and details. */
  const MODELS = {
    hatch: {
      label: 'City Hatch', wheelR: 40, rearX: 150, frontX: 488,
      body: 'M40,198 C34,168 46,150 84,140 L152,130 C180,84 218,56 290,52 C354,50 400,74 436,116 L526,127 C572,133 600,151 602,182 C602,197 594,206 578,206 L64,206 C48,206 41,204 40,198 Z',
      glass: 'M172,124 C196,86 230,66 290,64 C342,64 382,82 414,116 L428,124 Z',
      pillars: [292, 362], doors: [238, 356], mirror: [432, 116], handleY: 142,
      shoulder: 'M52,158 C190,140 420,136 592,160', spoiler: false, rails: true, grille: 'mesh',
    },
    sedan: {
      label: 'Metro Sedan', wheelR: 40, rearX: 146, frontX: 494,
      body: 'M36,192 C38,162 60,148 116,140 L180,132 C218,88 262,62 334,60 C402,62 446,88 488,122 L556,132 C590,138 604,154 602,184 C601,199 592,206 576,206 L62,206 C46,206 35,202 36,192 Z',
      glass: 'M200,126 C232,90 272,72 334,71 C390,72 430,92 464,120 L476,127 Z',
      pillars: [318, 392], doors: [252, 378], mirror: [472, 118], handleY: 144,
      shoulder: 'M48,160 C210,142 430,138 594,158', spoiler: false, rails: false, grille: 'bars',
    },
    coupe: {
      label: 'Drift Coupe', wheelR: 41, rearX: 144, frontX: 496,
      body: 'M34,194 C38,164 64,150 128,142 L196,134 C238,94 282,72 348,70 C410,72 452,94 492,122 L560,132 C592,138 606,154 603,184 C601,199 592,206 574,206 L60,206 C44,206 33,202 34,194 Z',
      glass: 'M218,128 C252,98 292,84 348,83 C400,84 438,100 470,122 L480,128 Z',
      pillars: [344], doors: [286], mirror: [476, 120], handleY: 146,
      shoulder: 'M46,162 C220,144 440,140 596,160', spoiler: true, rails: false, grille: 'mesh',
    },
    truck: {
      label: 'Cargo Truck', wheelR: 44, rearX: 150, frontX: 488,
      body: 'M38,206 L38,118 C38,107 46,101 58,101 L250,101 L288,64 C294,57 303,54 315,54 L396,54 C409,54 418,60 428,72 L464,114 L546,124 C588,130 602,146 602,176 L602,206 Z',
      glass: 'M296,110 L322,68 L390,68 L426,110 Z',
      pillars: [360], doors: [300, 410], mirror: [438, 104], handleY: 132,
      shoulder: 'M46,140 L596,152', spoiler: false, rails: false, grille: 'truck', bed: true,
    },
    ev: {
      label: 'Volt EV', wheelR: 40, rearX: 148, frontX: 492,
      body: 'M38,194 C42,164 68,150 130,141 L192,133 C232,90 278,64 344,62 C408,64 450,88 490,120 L556,130 C590,136 604,152 602,183 C601,198 592,206 575,206 L62,206 C46,206 37,202 38,194 Z',
      glass: 'M214,127 C248,92 290,74 346,73 C398,74 436,94 468,120 L478,127 Z',
      pillars: [330, 400], doors: [264, 386], mirror: [474, 118], handleY: 144,
      shoulder: 'M50,160 C220,141 440,137 594,158', spoiler: false, rails: false, grille: 'closed', charge: true,
    },
    gt: {
      label: 'Apex GT', wheelR: 42, rearX: 142, frontX: 498,
      body: 'M30,196 C36,166 66,152 136,144 L210,136 C252,100 298,80 360,78 C416,80 456,100 494,124 L562,133 C594,139 607,154 604,184 C602,199 592,206 573,206 L58,206 C42,206 29,203 30,196 Z',
      glass: 'M234,130 C266,104 304,92 358,91 C404,92 440,106 470,124 L480,130 Z',
      pillars: [356], doors: [300], mirror: [476, 122], handleY: 148,
      shoulder: 'M42,164 C230,146 450,142 598,160', spoiler: 'gt', rails: false, grille: 'intake',
    },
  };

  function wheel(cx, cy, r, id, accent) {
    const spokes = [0, 72, 144, 216, 288].map(a =>
      '<rect x="-4.5" y="' + (-r * 0.56) + '" width="9" height="' + (r * 0.5) + '" rx="4" fill="url(#' + id + '-rim)" transform="rotate(' + a + ')"/>').join('');
    return '<g transform="translate(' + cx + ',' + cy + ')">' +
      '<circle r="' + r + '" fill="#0a0c0f"/>' +
      '<circle r="' + (r - 2) + '" fill="none" stroke="#262b33" stroke-width="5" stroke-dasharray="7 6"/>' +
      '<circle r="' + (r * 0.78) + '" fill="none" stroke="#1b2027" stroke-width="7"/>' +
      '<circle r="' + (r * 0.6) + '" fill="#11151b"/>' +
      '<circle r="' + (r * 0.44) + '" fill="url(#' + id + '-disc)"/>' +
      '<circle r="' + (r * 0.44) + '" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="2" stroke-dasharray="3 7"/>' +
      '<rect x="' + (r * 0.2) + '" y="-9" width="11" height="20" rx="4" fill="' + accent + '"/>' +
      spokes +
      '<circle r="' + (r * 0.2) + '" fill="url(#' + id + '-rim)" stroke="rgba(0,0,0,.4)"/>' +
      '<circle r="3.4" fill="#0b1e33"/>' +
      '<path d="M' + (-r * 0.72) + ',' + (-r * 0.55) + ' A' + (r * 0.9) + ',' + (r * 0.9) + ' 0 0 1 ' + (r * 0.35) + ',' + (-r * 0.84) + '" fill="none" stroke="rgba(255,255,255,.34)" stroke-width="4" stroke-linecap="round"/>' +
      '</g>';
  }

  function carSVG(vehicle, paint, opts) {
    opts = opts || {};
    const id = 'ca' + (++uid);
    const modelId = typeof vehicle === 'string' ? vehicle : (vehicle && vehicle.id) || 'hatch';
    const m = MODELS[modelId] || MODELS.hatch;
    const base = paint || (vehicle && vehicle.color) || '#3b82f6';
    const accent = (vehicle && vehicle.accent) || '#ffd23f';
    const light = mix(base, '#ffffff', 0.42), mid = base, dark = shade(base, 0.58), deep = shade(base, 0.36);
    const cy = 206, archR = m.wheelR + 10;
    const doors = m.doors.map(x =>
      '<path d="M' + x + ',128 L' + (x - 4) + ',198" stroke="rgba(5,12,22,.38)" stroke-width="2.4" fill="none"/>' +
      '<rect x="' + (x + 14) + '" y="' + m.handleY + '" width="30" height="6" rx="3" fill="rgba(5,12,22,.45)"/>' +
      '<rect x="' + (x + 14) + '" y="' + m.handleY + '" width="30" height="2.4" rx="1.2" fill="rgba(255,255,255,.5)"/>').join('');
    const pillars = m.pillars.map(x =>
      '<path d="M' + x + ',62 L' + (x - 6) + ',128" stroke="rgba(8,16,28,.85)" stroke-width="9"/>').join('');
    const spoiler = m.spoiler === 'gt'
      ? '<path d="M52,128 L66,92 M104,130 L104,94" stroke="#10151d" stroke-width="8"/><path d="M22,94 C58,82 104,80 140,90 L134,104 C96,96 56,98 28,106 Z" fill="#12181f"/><path d="M28,96 C62,86 102,84 132,92" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none"/>'
      : m.spoiler
        ? '<path d="M62,132 L76,104 M112,132 L112,106" stroke="#10151d" stroke-width="7"/><path d="M34,106 C72,96 116,96 148,104 L142,116 C104,109 66,110 40,117 Z" fill="#12181f"/>'
        : '';
    const rails = m.rails
      ? '<path d="M196,62 C260,46 360,46 420,72" fill="none" stroke="rgba(10,18,30,.75)" stroke-width="6" stroke-linecap="round"/>'
      : '';
    const bed = m.bed
      ? '<rect x="48" y="108" width="196" height="62" rx="6" fill="rgba(5,12,22,.20)"/><path d="M48,122 H244 M48,150 H244" stroke="rgba(255,255,255,.22)" stroke-width="3"/><rect x="252" y="101" width="8" height="76" fill="rgba(5,12,22,.35)"/>'
      : '';
    const grille = m.grille === 'closed'
      ? '<path d="M548,150 C574,150 592,158 596,172 C578,180 556,178 544,170 Z" fill="rgba(8,16,28,.55)"/><circle cx="572" cy="163" r="6" fill="none" stroke="#7dd3fc" stroke-width="3"/>'
      : m.grille === 'truck'
        ? '<rect x="548" y="138" width="48" height="42" rx="8" fill="#11181f"/><path d="M556,148 H588 M556,159 H588 M556,170 H588" stroke="#9fb4c7" stroke-width="4"/>'
        : m.grille === 'intake'
          ? '<path d="M528,162 L598,170 L596,196 L540,196 Z" fill="#0c1118"/><path d="M540,176 H592" stroke="rgba(255,255,255,.28)" stroke-width="3"/>'
          : '<path d="M540,148 C568,148 590,156 596,170 C576,179 552,177 538,166 Z" fill="#10161e"/>' +
            (m.grille === 'bars'
              ? '<path d="M546,156 H590 M548,164 H592" stroke="#c8d8e6" stroke-width="3.4"/>'
              : '<path d="M552,152 L548,172 M566,153 L564,174 M580,156 L580,174" stroke="rgba(200,216,230,.65)" stroke-width="3"/>');
    const backdrop = opts.backdrop
      ? '<rect width="640" height="264" fill="url(#' + id + '-studio)"/>' +
        '<ellipse cx="320" cy="118" rx="300" ry="104" fill="url(#' + id + '-glow)"/>' +
        '<path d="M0,222 H640" stroke="rgba(125,211,252,.55)" stroke-width="2"/>' +
        '<path d="M40,244 L250,222 M600,244 L390,222 M320,252 L320,222" stroke="rgba(255,255,255,.10)" stroke-width="2"/>'
      : '';
    const car =
      '<g id="' + id + '-car">' +
      spoiler +
      '<g mask="url(#' + id + '-arches)">' +
        '<path d="' + m.body + '" fill="url(#' + id + '-body)"/>' +
        '<path d="' + m.body + '" fill="url(#' + id + '-sheen)"/>' +
        '<path d="M30,182 C220,168 450,168 610,184 L610,214 L30,214 Z" fill="url(#' + id + '-lower)"/>' +
        bed +
        '<path d="' + m.shoulder + '" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="3.2" stroke-linecap="round"/>' +
        '<path d="' + m.shoulder + '" fill="none" stroke="rgba(5,12,22,.28)" stroke-width="7" stroke-linecap="round" transform="translate(0,7)" opacity=".55"/>' +
        doors +
        '<path d="M' + (m.rearX + archR + 8) + ',202 L' + (m.frontX - archR - 8) + ',202" stroke="rgba(5,12,22,.65)" stroke-width="9" stroke-linecap="round"/>' +
        (m.charge ? '<circle cx="520" cy="146" r="8" fill="rgba(8,16,28,.5)" stroke="rgba(125,211,252,.8)" stroke-width="2.4"/>' : '') +
      '</g>' +
      '<path d="' + m.body + '" fill="none" stroke="rgba(4,10,20,.5)" stroke-width="2"/>' +
      '<path d="M' + (m.rearX - archR) + ',' + cy + ' A' + archR + ',' + archR + ' 0 0 1 ' + (m.rearX + archR) + ',' + cy + '" fill="none" stroke="rgba(4,10,20,.55)" stroke-width="5"/>' +
      '<path d="M' + (m.frontX - archR) + ',' + cy + ' A' + archR + ',' + archR + ' 0 0 1 ' + (m.frontX + archR) + ',' + cy + '" fill="none" stroke="rgba(4,10,20,.55)" stroke-width="5"/>' +
      '<g clip-path="url(#' + id + '-glassclip)">' +
        '<path d="' + m.glass + '" fill="url(#' + id + '-glass)"/>' +
        '<polygon points="250,52 330,52 250,132 190,132" fill="rgba(255,255,255,.20)"/>' +
        '<polygon points="356,52 392,52 320,132 292,132" fill="rgba(255,255,255,.12)"/>' +
        pillars +
      '</g>' +
      '<path d="' + m.glass + '" fill="none" stroke="rgba(220,238,252,.55)" stroke-width="2.4"/>' +
      rails +
      /* mirror */
      '<path d="M' + m.mirror[0] + ',' + m.mirror[1] + ' l26,-7 c7,-1 12,4 11,11 l-2,8 c-1,6 -6,9 -13,8 l-24,-3 Z" fill="' + dark + '" stroke="rgba(4,10,20,.5)"/>' +
      '<rect x="' + (m.mirror[0] + 18) + '" y="' + (m.mirror[1] - 4) + '" width="15" height="13" rx="3" fill="#9fd4f2" opacity=".9"/>' +
      grille +
      /* headlight: sleek LED unit */
      '<path d="M500,140 C540,134 580,140 598,154 C574,162 532,160 506,152 Z" fill="#0d1622"/>' +
      '<path d="M510,146 C544,141 574,145 590,153" fill="none" stroke="#bfe9ff" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="548" cy="148" r="6" fill="#eaf7ff"/><circle cx="570" cy="150" r="4.6" fill="#bfe9ff"/>' +
      '<path d="M512,158 C544,160 574,160 592,156" stroke="#38bdf8" stroke-width="2.6" fill="none" opacity=".85"/>' +
      /* taillight */
      '<path d="M38,146 C62,140 92,142 108,150 C88,158 58,158 40,154 Z" fill="#2a0d12"/>' +
      '<path d="M44,149 C66,145 90,146 102,151" stroke="#ff3b47" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      /* plate + exhaust */
      '<rect x="566" y="184" width="30" height="13" rx="2.5" fill="#eef4f9"/><rect x="570" y="188" width="22" height="2.6" fill="#33506e"/><rect x="570" y="192.5" width="15" height="2.4" fill="#7d97ad"/>' +
      (modelId === 'ev' ? '' : '<rect x="44" y="198" width="24" height="8" rx="4" fill="#39434f"/><rect x="48" y="200.4" width="16" height="3.2" rx="1.6" fill="#0a0d11"/>') +
      wheel(m.rearX, cy, m.wheelR, id, accent === '#ffffff' ? '#e23b3b' : accent) +
      wheel(m.frontX, cy, m.wheelR, id, accent === '#ffffff' ? '#e23b3b' : accent) +
      '</g>';
    return '<svg class="car-art" viewBox="0 0 640 264" role="img" aria-label="' + m.label + ' illustration" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
      '<linearGradient id="' + id + '-body" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + light + '"/><stop offset=".34" stop-color="' + mid + '"/>' +
        '<stop offset=".72" stop-color="' + dark + '"/><stop offset="1" stop-color="' + deep + '"/></linearGradient>' +
      '<linearGradient id="' + id + '-sheen" x1="0" y1="0" x2="1" y2=".55">' +
        '<stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".38" stop-color="#fff" stop-opacity="0"/>' +
        '<stop offset=".72" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>' +
      '<linearGradient id="' + id + '-lower" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient>' +
      '<linearGradient id="' + id + '-glass" x1="0" y1="0" x2=".7" y2="1">' +
        '<stop offset="0" stop-color="#bfe3f7"/><stop offset=".38" stop-color="#33536e"/>' +
        '<stop offset=".72" stop-color="#0d1c2c"/><stop offset="1" stop-color="#1d3a52"/></linearGradient>' +
      '<radialGradient id="' + id + '-rim" cx=".36" cy=".32" r=".85">' +
        '<stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c3cedb"/>' +
        '<stop offset=".8" stop-color="#66758a"/><stop offset="1" stop-color="#39434f"/></radialGradient>' +
      '<radialGradient id="' + id + '-disc" cx=".5" cy=".5" r=".55">' +
        '<stop offset="0" stop-color="#d7dee8"/><stop offset=".75" stop-color="#8b98a9"/><stop offset="1" stop-color="#5b6879"/></radialGradient>' +
      '<linearGradient id="' + id + '-studio" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#132c47"/><stop offset=".62" stop-color="#0a1a2c"/><stop offset="1" stop-color="#060f1a"/></linearGradient>' +
      '<radialGradient id="' + id + '-glow" cx=".5" cy=".5" r=".55">' +
        '<stop offset="0" stop-color="#ffd23f" stop-opacity=".30"/><stop offset=".6" stop-color="#38bdf8" stop-opacity=".13"/>' +
        '<stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + id + '-fade" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<mask id="' + id + '-arches"><rect width="640" height="264" fill="#fff"/>' +
        '<circle cx="' + m.rearX + '" cy="' + cy + '" r="' + archR + '" fill="#000"/>' +
        '<circle cx="' + m.frontX + '" cy="' + cy + '" r="' + archR + '" fill="#000"/></mask>' +
      '<clipPath id="' + id + '-glassclip"><path d="' + m.glass + '"/></clipPath>' +
      '<mask id="' + id + '-refl"><rect x="0" y="222" width="640" height="42" fill="url(#' + id + '-fade)"/></mask>' +
      '</defs>' +
      backdrop +
      '<ellipse cx="320" cy="226" rx="292" ry="17" fill="rgba(0,0,0,.48)"/>' +
      '<ellipse cx="320" cy="222" rx="252" ry="10" fill="rgba(0,0,0,.38)"/>' +
      car +
      (opts.reflection === false ? '' :
        '<use href="#' + id + '-car" transform="translate(0,446) scale(1,-1)" opacity=".20" mask="url(#' + id + '-refl)"/>') +
      '</svg>';
  }

  return { carSVG, MODELS, shade, mix, VERSION: '3.0.0' };
});
