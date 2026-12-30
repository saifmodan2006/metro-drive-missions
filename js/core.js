/* Metro Drive Missions — pure game logic (no DOM). Works in browser + Node tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MetroCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lerp = (a, b, t) => a + (b - a) * t;
  function angleDiff(a, b) { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; }

  const VERSION = '4.3.1';
  const WORLD = { w: 2600, h: 1800 };
  // Road grid: vertical / horizontal road centre lines
  const ROADS_X = [260, 700, 1140, 1580, 2020, 2380];
  const ROADS_Y = [240, 620, 1000, 1380, 1640];
  const ROAD_W = 150;
  const PARKING_BAY = { w: 68, h: 104 };
  const TOUR_PLACES = [
    { id: 'market', name: 'West Market', x: 700, y: 620, kind: 'landmark', pin: '1' },
    { id: 'gardens', name: 'Metro Gardens', x: 1580, y: 1380, kind: 'landmark', pin: '2' },
    { id: 'overlook', name: 'East Overlook', x: 2380, y: 240, kind: 'landmark', pin: '3' },
    { id: 'depot', name: 'Central Depot', x: 700, y: 1000, kind: 'charger', pin: 'A' },
    { id: 'north', name: 'North Terminal', x: 1580, y: 240, kind: 'charger', pin: 'B' },
    { id: 'south', name: 'South Station', x: 2380, y: 1640, kind: 'charger', pin: 'C' },
  ];
  const TOUR_REWARD = 100;

  function batteryStep(charge, input, speed, dt, pluggedIn) {
    if (pluggedIn) return clamp(charge + 24 * dt, 0, 100);
    const moving = Math.abs(speed);
    const rolling = moving * (0.003 + moving * 0.000015);
    const motor = input.gas ? 0.7 + moving * 0.004 : 0;
    const regen = input.brake && !input.gas ? Math.min(2.4, moving * 0.016) : 0;
    return clamp(charge + (regen - rolling - motor) * dt, 0, 100);
  }

  // Mission destinations sit at grid intersections. Join the best nearby
  // street, then follow it to the target's cross street.
  function roadRoute(start, target) {
    const options = [];
    for (const y of ROADS_Y) options.push([{ x: start.x, y }, { x: target.x, y }, target]);
    for (const x of ROADS_X) options.push([{ x, y: start.y }, { x, y: target.y }, target]);
    let best = null;
    for (const [join, turn, finish] of options) {
      const approach = dist(start, join);
      const distance = approach + dist(join, turn) + dist(turn, finish);
      // Prefer a road the car is already on, even when a diagonal shortcut
      // across a block would make a different route look shorter.
      const cost = distance + Math.max(0, approach - ROAD_W / 2) * 4;
      if (best && cost >= best.cost) continue;
      const points = approach > ROAD_W / 2 ? [join, turn, finish] : [turn, finish];
      best = { cost, distance, points: points.filter((p, i) => i === points.length - 1 || dist(p, points[i + 1]) > 0) };
    }
    return best;
  }

  const VEHICLES = [
    { id: 'hatch', name: 'City Hatch', desc: 'Your first car. Light, friendly, easy to park.', price: 0, maxSpeed: 320, accel: 205, grip: 1, armour: 1, w: 32, h: 56, color: '#3b82f6', accent: '#ffffff' },
    { id: 'sedan', name: 'Metro Sedan', desc: 'Smooth all-rounder for VIP and fuel runs.', price: 300, maxSpeed: 355, accel: 235, grip: 1.08, armour: 1.1, w: 33, h: 60, color: '#94a3b8', accent: '#111827' },
    { id: 'coupe', name: 'Drift Coupe', desc: 'Rear-drive feel, sharp steering, loves corners.', price: 650, maxSpeed: 405, accel: 285, grip: 1.22, armour: 0.8, w: 33, h: 58, color: '#e23b3b', accent: '#111827' },
    { id: 'truck', name: 'Cargo Truck', desc: 'Big and sturdy. Parking it is the real boss level.', price: 900, maxSpeed: 290, accel: 170, grip: 0.86, armour: 1.7, w: 38, h: 72, color: '#f59e0b', accent: '#123a5c' },
    { id: 'ev', name: 'Volt EV', desc: 'Silent electric punch, instant response, eco star.', price: 1200, maxSpeed: 380, accel: 330, grip: 1.12, armour: 0.95, w: 33, h: 58, color: '#19b5a6', accent: '#0b1e33' },
    { id: 'gt', name: 'Apex GT', desc: 'The flagship. Brutal speed, demands respect.', price: 2000, maxSpeed: 470, accel: 360, grip: 1.3, armour: 0.75, w: 34, h: 60, color: '#111827', accent: '#ffd23f' },
  ];
  const PAINTS = ['#f4f7f9', '#ffd23f', '#19b5a6', '#3b82f6', '#e23b3b', '#8b5cf6', '#111827', '#f97316', '#ec4899', '#22c55e', '#0ea5e9', '#a16207'];

  // type: parking | speed | drift | fuel | highway | vip
  const LEVELS = [
    { id: 1, name: 'First Park', type: 'parking', brief: 'Drive to the glowing bay and park inside it. Stop fully, centred and straight.', time: 75, traffic: 2, cones: 2, start: { x: 260, y: 620, a: 0 }, bay: { x: 700, y: 620, a: 0 }, reward: 110 },
    { id: 2, name: 'City Sprint', type: 'speed', brief: 'Clear every checkpoint ring before the clock runs out. Clean lines beat raw speed.', time: 70, traffic: 4, cones: 2, start: { x: 260, y: 240, a: 0 }, checkpoints: [{ x: 1140, y: 240 }, { x: 1140, y: 1000 }, { x: 2020, y: 1000 }], reward: 130 },
    { id: 3, name: 'Corner School', type: 'drift', brief: 'Fill the drift meter: hold Space (handbrake) while steering through corners at speed.', time: 80, traffic: 3, cones: 6, driftTarget: 6, start: { x: 700, y: 240, a: Math.PI / 2 }, checkpoints: [{ x: 700, y: 1000 }, { x: 1580, y: 1000 }], reward: 150 },
    { id: 4, name: 'Last Litre', type: 'fuel', brief: 'Nearly empty tank. Reach every checkpoint by driving gently — hard acceleration burns fuel.', time: 110, traffic: 4, cones: 2, fuel: 100, start: { x: 260, y: 1380, a: 0 }, checkpoints: [{ x: 1140, y: 1380 }, { x: 1140, y: 620 }, { x: 2020, y: 620 }], reward: 160 },
    { id: 5, name: 'Highway Weave', type: 'highway', brief: 'Straight, fast, busy. Weave through traffic to each ring without trading paint.', time: 65, traffic: 10, cones: 0, start: { x: 260, y: 1000, a: 0 }, checkpoints: [{ x: 1140, y: 1000 }, { x: 2020, y: 1000 }, { x: 2380, y: 1000 }], reward: 170 },
    { id: 6, name: 'Tight Bay', type: 'parking', brief: 'Cones mark a tight bay. Feather the pedals, use reverse early, straighten before you stop.', time: 80, traffic: 4, cones: 10, start: { x: 1140, y: 1380, a: -Math.PI / 2 }, bay: { x: 1580, y: 1380, a: Math.PI / 2 }, reward: 180 },
    { id: 7, name: 'VIP Smooth', type: 'vip', brief: 'Your passenger hates hard braking and sharp turns. Keep the comfort meter high to the drop-off.', time: 100, traffic: 6, cones: 4, start: { x: 260, y: 1640, a: 0 }, checkpoints: [{ x: 1140, y: 1640 }, { x: 1140, y: 620 }, { x: 2020, y: 620 }], reward: 200 },
    { id: 8, name: 'Drift District', type: 'drift', brief: 'Longer slides, busier streets. Chain corners to fill the meter faster.', time: 85, traffic: 6, cones: 10, driftTarget: 10, start: { x: 2020, y: 240, a: Math.PI / 2 }, checkpoints: [{ x: 2020, y: 1000 }, { x: 1140, y: 1000 }, { x: 1140, y: 1640 }], reward: 220 },
    { id: 9, name: 'Eco Cross-Town', type: 'fuel', brief: 'Cross town on fumes. Coast early, hold a steady speed, never floor it.', time: 120, traffic: 7, cones: 6, fuel: 92, start: { x: 2380, y: 1640, a: Math.PI }, checkpoints: [{ x: 1580, y: 1640 }, { x: 1580, y: 620 }, { x: 700, y: 620 }, { x: 700, y: 240 }], reward: 240 },
    { id: 10, name: 'Rush Hour', type: 'highway', brief: 'Rush-hour highway. Change lanes once, look, then change again.', time: 70, traffic: 14, cones: 4, start: { x: 260, y: 620, a: 0 }, checkpoints: [{ x: 1140, y: 620 }, { x: 2020, y: 620 }, { x: 2380, y: 620 }], reward: 260 },
    { id: 11, name: 'Reverse Artist', type: 'parking', brief: 'A bay you enter backwards. Shift to R, watch the minimap, ease in.', time: 85, traffic: 5, cones: 12, start: { x: 2020, y: 240, a: Math.PI / 2 }, bay: { x: 2020, y: 620, a: Math.PI / 2 }, reward: 260 },
    { id: 12, name: 'Golden Hour Sprint', type: 'speed', brief: 'Four rings, heavy traffic, tight clock. This is the speed exam.', time: 75, traffic: 9, cones: 8, start: { x: 700, y: 1640, a: -Math.PI / 2 }, checkpoints: [{ x: 700, y: 620 }, { x: 1580, y: 620 }, { x: 1580, y: 1380 }, { x: 2380, y: 1380 }], reward: 300 },
    { id: 13, name: 'Drift Master', type: 'drift', brief: 'Fill a big meter in live traffic. Style counts, crashing does not.', time: 90, traffic: 8, cones: 12, driftTarget: 14, start: { x: 260, y: 240, a: 0 }, checkpoints: [{ x: 1140, y: 240 }, { x: 1140, y: 1380 }, { x: 2020, y: 1380 }], reward: 320 },
    { id: 14, name: 'Perfect Park', type: 'parking', brief: 'The examiner bay. Centre the car, align the angle, stop dead.', time: 90, traffic: 6, cones: 14, start: { x: 1580, y: 1640, a: -Math.PI / 2 }, bay: { x: 1140, y: 1000, a: 0 }, reward: 340 },
    { id: 15, name: 'Citywide Final', type: 'vip', brief: 'Final shift: a VIP cross-city run in the worst traffic. Smooth is fast.', time: 120, traffic: 12, cones: 10, start: { x: 260, y: 1000, a: 0 }, checkpoints: [{ x: 1140, y: 1000 }, { x: 1140, y: 240 }, { x: 2380, y: 240 }, { x: 2380, y: 1380 }], reward: 420 },
    { id: 16, name: 'Slalom School', type: 'slalom', brief: 'Thread every gate ring in order. Smooth steering, no cone kisses.', time: 70, traffic: 3, cones: 16, start: { x: 260, y: 240, a: 0 }, checkpoints: [{ x: 700, y: 240 }, { x: 1140, y: 240 }, { x: 1580, y: 240 }, { x: 2020, y: 240 }, { x: 2380, y: 240 }], reward: 300 },
    { id: 17, name: 'Parcel Dash', type: 'delivery', brief: 'Three drop-offs, one clock. Every ring is a customer waiting.', time: 95, traffic: 8, cones: 6, start: { x: 700, y: 1000, a: 0 }, checkpoints: [{ x: 1580, y: 1000 }, { x: 1580, y: 240 }, { x: 2380, y: 620 }], reward: 340 },
    { id: 18, name: 'Night Park', timeOfDay: 'night', type: 'parking', brief: 'A dark bay between cones. Headlights on, patience on.', time: 85, traffic: 5, cones: 16, start: { x: 2380, y: 1380, a: Math.PI }, bay: { x: 2020, y: 1000, a: Math.PI / 2 }, reward: 360 },
    { id: 19, name: 'Turbo Straight', type: 'highway', brief: 'Hold nitro (Shift) on the straights, lift before traffic. Feel the boost.', time: 60, traffic: 12, cones: 2, start: { x: 260, y: 1380, a: 0 }, checkpoints: [{ x: 1140, y: 1380 }, { x: 2020, y: 1380 }, { x: 2380, y: 1380 }], reward: 380 },
    { id: 20, name: 'Rain Drift', weather: 'rain', type: 'drift', brief: 'Wet streets, big slides. The meter fills fast — so does damage.', time: 90, traffic: 7, cones: 12, driftTarget: 16, start: { x: 1140, y: 240, a: Math.PI / 2 }, checkpoints: [{ x: 1140, y: 1000 }, { x: 2020, y: 1000 }, { x: 2020, y: 1640 }], reward: 420 },
    { id: 21, name: 'Express Delivery', type: 'delivery', brief: 'Five drops across the whole city. Route knowledge is speed.', time: 120, traffic: 11, cones: 8, start: { x: 260, y: 620, a: 0 }, checkpoints: [{ x: 1140, y: 620 }, { x: 1140, y: 1380 }, { x: 2020, y: 1380 }, { x: 2020, y: 240 }, { x: 2380, y: 240 }], reward: 480 },
    { id: 22, name: 'Slalom Master', type: 'slalom', brief: 'Eight gates, live traffic, no excuses. Rhythm is everything.', time: 85, traffic: 8, cones: 20, start: { x: 260, y: 1000, a: 0 }, checkpoints: [{ x: 700, y: 1000 }, { x: 1140, y: 1000 }, { x: 1580, y: 1000 }, { x: 2020, y: 1000 }, { x: 2380, y: 1000 }, { x: 2380, y: 620 }], reward: 500 },
    { id: 23, name: 'Grand Tour VIP', type: 'vip', brief: 'The longest VIP ride in the city. Comfort is the whole job.', time: 140, traffic: 13, cones: 10, start: { x: 260, y: 240, a: 0 }, checkpoints: [{ x: 1580, y: 240 }, { x: 1580, y: 1000 }, { x: 700, y: 1000 }, { x: 700, y: 1640 }, { x: 2380, y: 1640 }], reward: 560 },
    { id: 24, name: 'Metro Champion', type: 'speed', brief: 'The final exam: six rings, worst traffic, tightest clock. Earn the crown.', time: 105, traffic: 14, cones: 14, start: { x: 260, y: 1640, a: 0 }, checkpoints: [{ x: 1140, y: 1640 }, { x: 1140, y: 620 }, { x: 2020, y: 620 }, { x: 2020, y: 1380 }, { x: 700, y: 1380 }, { x: 700, y: 240 }], reward: 700 },
  ];

  function makeCar(x, y, a, veh) {
    return { x, y, a: a || 0, speed: 0, steer: 0, gear: 'D', veh: veh || VEHICLES[0], damage: 0, drift: 0 };
  }

  /* Arcade bicycle-ish physics. input: {gas,brake,left,right,hand} booleans, dt seconds. */
  function stepCar(car, input, dt) {
    const v = car.veh;
    const dir = car.gear === 'R' ? -1 : 1;
    const throttle = input.gas && !input.brake;
    const boosting = input.nitro && throttle && dir > 0;
    if (throttle) car.speed += v.accel * (boosting ? 1.85 : 1) * dir * dt;
    if (input.brake) car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), 380 * (car.gripMul || 1) * dt);
    // drag + rolling resistance
    car.speed -= car.speed * (input.hand ? 1.15 : 0.55) * dt;
    if (!input.gas && !input.brake && Math.abs(car.speed) < 4) car.speed = 0;
    car.speed = clamp(car.speed, -v.maxSpeed * 0.42, v.maxSpeed * (boosting ? 1.28 : 1));
    const targetSteer = typeof input.steerAnalog === 'number' ? clamp(input.steerAnalog, -1, 1) : (input.left ? -1 : 0) + (input.right ? 1 : 0);
    car.steer = lerp(car.steer, targetSteer, clamp(dt * 9, 0, 1));
    const speedFactor = clamp(Math.abs(car.speed) / 102, 0, 1) * (1 - clamp(Math.abs(car.speed) / (v.maxSpeed * 1.7), 0, 0.45));
    const turn = car.steer * 2.15 * v.grip * (car.gripMul || 1) * speedFactor * Math.sign(car.speed || 1) * (input.hand ? 1.55 : 1);
    car.a += turn * dt;
    car.drift = lerp(car.drift, input.hand && Math.abs(car.speed) > 90 ? car.steer * 0.35 : 0, clamp(dt * 6, 0, 1));
    const moveA = car.a + car.drift * Math.sign(car.speed || 1);
    car.x += Math.cos(moveA) * car.speed * dt;
    car.y += Math.sin(moveA) * car.speed * dt;
    car.x = clamp(car.x, 30, WORLD.w - 30);
    car.y = clamp(car.y, 30, WORLD.h - 30);
    return car;
  }

  function circleRectHit(cx, cy, r, rect) {
    const nx = clamp(cx, rect.x, rect.x + rect.w), ny = clamp(cy, rect.y, rect.y + rect.h);
    return Math.hypot(cx - nx, cy - ny) < r;
  }
  function carRadius(car) { return Math.max(car.veh.w, car.veh.h) * 0.34; }

  /* Resolve collisions: push out, bleed speed, add damage proportional to impact. Returns hits. */
  function collide(car, solids) {
    let hits = 0;
    const r = carRadius(car);
    for (const s of solids) {
      if (circleRectHit(car.x, car.y, r, s)) {
        const cx = clamp(car.x, s.x, s.x + s.w), cy = clamp(car.y, s.y, s.y + s.h);
        let dx = car.x - cx, dy = car.y - cy;
        const d = Math.hypot(dx, dy);
        if (d < 0.001) { dx = 0; dy = -1; } else { dx /= d; dy /= d; }
        const impact = Math.abs(car.speed);
        car.x = cx + dx * (r + 1); car.y = cy + dy * (r + 1);
        if (impact > 45) { car.damage = clamp(car.damage + (impact - 35) / 9 / car.veh.armour, 0, 100); hits++; }
        car.speed *= impact > 45 ? -0.22 : 0.35;
      }
    }
    return hits;
  }

  function inZone(car, zone, radius) { return dist(car, zone) <= radius; }
  /* Parked = all four corners in the bay, aligned and nearly stopped. */
  function parkQuality(car, bay) {
    const d = dist(car, bay);
    const angle = angleDiff(car.a, bay.a);
    const align = Math.min(Math.abs(angle), Math.PI - Math.abs(angle));
    const dx = car.x - bay.x, dy = car.y - bay.y;
    const lengthOffset = dx * Math.cos(bay.a) + dy * Math.sin(bay.a);
    const widthOffset = dy * Math.cos(bay.a) - dx * Math.sin(bay.a);
    const sin = Math.abs(Math.sin(angle)), cos = Math.abs(Math.cos(angle));
    const inside = 2 * Math.abs(lengthOffset) + car.veh.h * cos + car.veh.w * sin <= PARKING_BAY.h &&
      2 * Math.abs(widthOffset) + car.veh.h * sin + car.veh.w * cos <= PARKING_BAY.w;
    return { dist: d, align, inside, ok: inside && align < 0.38 && Math.abs(car.speed) < 9 };
  }

  /* Stars: finish =1, clean (low damage)=+1, fast (time left)=+1 */
  function scoreMission(level, timeLeft, damage) {
    let stars = 1;
    if (damage < 18) stars++;
    if (timeLeft > level.time * 0.28) stars++;
    const coins = Math.round(level.reward * (0.55 + stars * 0.22) + Math.max(0, timeLeft) * 0.6 - damage * 0.8);
    return { stars, coins: Math.max(20, coins) };
  }

  /* Deterministic city blocks between roads (buildings). Seeded so tests/map stable. */
  function seededRand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function cityBlocks() {
    const rnd = seededRand(20261230);
    const blocks = [];
    const xs = [0, ...ROADS_X, WORLD.w], ys = [0, ...ROADS_Y, WORLD.h];
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const x0 = xs[i] + (i === 0 ? 18 : ROAD_W / 2 + 16), x1 = xs[i + 1] - (i === xs.length - 2 ? 18 : ROAD_W / 2 + 16);
      const y0 = ys[j] + (j === 0 ? 18 : ROAD_W / 2 + 16), y1 = ys[j + 1] - (j === ys.length - 2 ? 18 : ROAD_W / 2 + 16);
      if (x1 - x0 < 70 || y1 - y0 < 70) continue;
      const park = rnd() < 0.16;
      blocks.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, park, hue: Math.floor(rnd() * 5), seed: Math.floor(rnd() * 1e9) });
    }
    return blocks;
  }
  function coneField(level) {
    const rnd = seededRand(level.id * 7919 + 13);
    const cones = [];
    const anchor = level.bay || (level.checkpoints && level.checkpoints[1]) || level.start;
    for (let i = 0; i < (level.cones || 0); i++) {
      const ang = rnd() * Math.PI * 2, rad = 90 + rnd() * 260;
      cones.push({ x: clamp(anchor.x + Math.cos(ang) * rad, 50, WORLD.w - 50), y: clamp(anchor.y + Math.sin(ang) * rad, 50, WORLD.h - 50), hit: false });
    }
    return cones;
  }
  /* Traffic: cars loop rectangular routes on road centrelines, offset to a lane. */
  function makeTraffic(count, levelId) {
    const rnd = seededRand(levelId * 104729 + 7);
    const cars = [];
    const cols = ['#3b82f6', '#f59e0b', '#94a3b8', '#22c55e', '#a855f7', '#ec4899', '#64748b'];
    for (let i = 0; i < count; i++) {
      const xi = Math.floor(rnd() * (ROADS_X.length - 1)), yi = Math.floor(rnd() * (ROADS_Y.length - 1));
      const route = [
        { x: ROADS_X[xi], y: ROADS_Y[yi] }, { x: ROADS_X[xi + 1], y: ROADS_Y[yi] },
        { x: ROADS_X[xi + 1], y: ROADS_Y[yi + 1] }, { x: ROADS_X[xi], y: ROADS_Y[yi + 1] },
      ];
      if (rnd() < 0.5) route.reverse();
      cars.push({ route, seg: Math.floor(rnd() * 4), t: rnd(), speed: 95 + rnd() * 75, color: cols[i % cols.length], x: 0, y: 0, a: 0, lane: 34 });
    }
    cars.forEach(c => placeTraffic(c));
    return cars;
  }
  function placeTraffic(c) {
    const A = c.route[c.seg], B = c.route[(c.seg + 1) % 4];
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len; // right-hand lane offset
    c.x = A.x + dx * c.t + px * c.lane; c.y = A.y + dy * c.t + py * c.lane;
    c.a = Math.atan2(dy, dx);
    c.segLen = len;
  }
  /* Junction lights: 12s cycle. axis 'ns' = travelling vertically, 'ew' = horizontally. */
  function trafficLightState(t, axis) {
    const cyc = ((t % 12) + 12) % 12;
    if (axis === 'ns') return cyc < 5 ? 'green' : cyc < 6 ? 'amber' : 'red';
    return cyc >= 6 && cyc < 11 ? 'green' : cyc >= 11 ? 'amber' : 'red';
  }
  function crossedRedLight(from, to, time) {
    const dx = to.x - from.x, dy = to.y - from.y;
    if (dx === 0 && dy === 0) return false;
    const axis = Math.abs(dx) >= Math.abs(dy) ? 'ew' : 'ns';
    if (trafficLightState(time, axis) !== 'red') return false;
    const horizontal = axis === 'ew';
    const along = horizontal ? dx : dy;
    const half = ROAD_W / 2;
    const start = horizontal ? from.x : from.y;
    const across = horizontal ? from.y : from.x;
    const acrossDelta = horizontal ? dy : dx;
    const entries = horizontal ? ROADS_X : ROADS_Y;
    const streets = horizontal ? ROADS_Y : ROADS_X;
    for (const road of entries) {
      const line = road - Math.sign(along) * half;
      const fraction = (line - start) / along;
      if (fraction > 0 && fraction <= 1 && streets.some(street => Math.abs(across + acrossDelta * fraction - street) < half)) return true;
    }
    return false;
  }
  function stepTraffic(cars, dt, player, nowSec) {
    const speeds = cars.map(c => {
      let sp = c.speed;
      const fx = Math.cos(c.a), fy = Math.sin(c.a);
      const brakeFor = (other, followDistance) => {
        const dx = other.x - c.x, dy = other.y - c.y;
        const ahead = dx * fx + dy * fy;
        const lateral = Math.abs(dy * fx - dx * fy);
        if (ahead > 0 && lateral < 28) sp = Math.min(sp, c.speed * clamp((ahead - 62) / followDistance, 0, 1));
      };
      for (const other of cars) if (other !== c && Math.abs(angleDiff(c.a, other.a)) < 0.2) brakeFor(other, 80);
      if (player) brakeFor(player, 72);
      if (typeof nowSec === 'number') { // stop at red lights near the next junction
        const B = c.route[(c.seg + 1) % 4];
        const dEnd = Math.hypot(B.x - c.x, B.y - c.y);
        const axis = Math.abs(Math.sin(c.a)) > 0.7 ? 'ns' : 'ew';
        if (dEnd < 120 && trafficLightState(nowSec, axis) === 'red') sp *= clamp((dEnd - 62) / 58, 0, 1);
      }
      return sp;
    });
    for (const [i, c] of cars.entries()) {
      c.braking = speeds[i] < c.speed * 0.75;
      c.t += (speeds[i] * dt) / (c.segLen || 400);
      while (c.t >= 1) { c.t -= 1; c.seg = (c.seg + 1) % 4; placeTraffic(c); }
      placeTraffic(c);
    }
  }

  /* Fuel burn: gentle throttle sips, flooring it gulps. Returns fuel used this tick. */
  function fuelBurn(input, speed, dt) {
    let rate = 0.55; // idle + rolling
    if (input.gas) rate += 2.1 + Math.abs(speed) / 90;
    if (input.brake && Math.abs(speed) > 140) rate += 0.5;
    return rate * dt;
  }
  /* Drifting = handbrake + steering + real speed. Returns drift seconds earned. */
  function driftEarned(car, input, dt) {
    return (input.hand && Math.abs(car.steer) > 0.45 && Math.abs(car.speed) > 105) ? dt * (0.7 + Math.abs(car.steer) * 0.6) : 0;
  }
  /* VIP comfort 0..100: hard inputs and impacts upset the passenger, calm driving restores. */
  function comfortStep(comfort, car, input, dt, hit) {
    let c = comfort;
    if (hit) c -= 14;
    if (input.brake && Math.abs(car.speed) > 150) c -= 7 * dt;
    if (Math.abs(car.steer) > 0.8 && Math.abs(car.speed) > 170) c -= 6 * dt;
    if (input.hand) c -= 9 * dt;
    if (!input.brake && !input.hand) c += 2.2 * dt;
    return clamp(c, 0, 100);
  }
  /* Garage upgrades: engine/tyres/armour levels 0..3 applied to a base vehicle. */
  function applyUpgrades(veh, up) {
    up = up || {};
    return Object.assign({}, veh, {
      maxSpeed: veh.maxSpeed * (1 + (up.engine || 0) * 0.07),
      accel: veh.accel * (1 + (up.engine || 0) * 0.1),
      grip: veh.grip * (1 + (up.tyres || 0) * 0.08),
      armour: veh.armour * (1 + (up.armour || 0) * 0.3),
    });
  }
  /* Nitro meter 0..100: drains while boosting, refills from clean fast driving + drift. */
  function nitroStep(meter, input, car, dt) {
    let m = meter;
    if (input.nitro && input.gas && car.speed > 40) m -= 34 * dt;
    else { m += (Math.abs(car.speed) > 160 ? 5.5 : 2.2) * dt; if (Math.abs(car.drift) > 0.1) m += 9 * dt; }
    return clamp(m, 0, 100);
  }
  /* Driver XP -> level (level n needs 100*n cumulative-ish curve). */
  function xpLevel(xp) {
    let level = 1, need = 100, acc = 0;
    while (xp >= acc + need) { acc += need; level++; need = 100 * level; }
    return { level, into: xp - acc, need, pct: clamp((xp - acc) / need * 100, 0, 100) };
  }
  const ACHIEVEMENTS = [
    { id: 'first-win', name: 'First Shift', desc: 'Complete your first mission', icon: 'flag' },
    { id: 'perfect', name: 'Perfectionist', desc: 'Earn 3 stars on any mission', icon: 'star' },
    { id: 'park-pro', name: 'Parking Pro', desc: 'Complete 3 parking missions', icon: 'park' },
    { id: 'drift-king', name: 'Drift Royalty', desc: 'Complete 2 drift missions', icon: 'drift' },
    { id: 'rich', name: 'Coin Collector', desc: 'Hold 1,500 coins at once', icon: 'coin' },
    { id: 'garage', name: 'Collector', desc: 'Own 3 cars', icon: 'car' },
    { id: 'halfway', name: 'Halfway Hero', desc: 'Unlock mission 13', icon: 'map' },
    { id: 'champion', name: 'Metro Champion', desc: 'Complete mission 24', icon: 'trophy' },
    { id: 'daily', name: 'Daily Driver', desc: 'Complete a daily challenge', icon: 'sun' },
    { id: 'roamer', name: 'City Roamer', desc: 'Drive 2 km in Free Roam', icon: 'road' },
    { id: 'clean', name: 'Clean Sheet', desc: 'Finish a mission with 0% damage', icon: 'shield' },
    { id: 'nitro', name: 'Boost Addict', desc: 'Use nitro 20 times', icon: 'bolt' },
  ];
  /* Date-seeded daily challenge: same for everyone on that date, no server needed. */
  function dailyChallenge(dateStr) {
    let h = 2166136261;
    for (const ch of String(dateStr)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    const rnd = seededRand(h >>> 0);
    const level = LEVELS[Math.floor(rnd() * LEVELS.length)];
    const mods = [
      { id: 'night', name: 'Night Shift', desc: 'Drive it at night', time: 'night', weather: 'clear', bonus: 150 },
      { id: 'rain', name: 'Rain Check', desc: 'Drive it in the rain', time: 'day', weather: 'rain', bonus: 150 },
      { id: 'dusk', name: 'Golden Hour', desc: 'Drive it at dusk', time: 'dusk', weather: 'clear', bonus: 120 },
      { id: 'storm-night', name: 'Storm Night', desc: 'Night + rain. Good luck.', time: 'night', weather: 'rain', bonus: 250 },
    ];
    return { date: dateStr, levelId: level.id, mod: mods[Math.floor(rnd() * mods.length)] };
  }
  function chapterOf(levelId) { return levelId <= 8 ? 1 : levelId <= 16 ? 2 : 3; }
  const MODE_LABEL = { parking: 'Parking', speed: 'Speed', drift: 'Drift', fuel: 'Fuel Saver', highway: 'Highway', vip: 'VIP Smooth', slalom: 'Slalom', delivery: 'Delivery', free: 'Free Roam' };

  return { VERSION, clamp, dist, lerp, angleDiff, WORLD, ROADS_X, ROADS_Y, ROAD_W, PARKING_BAY, TOUR_PLACES, TOUR_REWARD, batteryStep, roadRoute, VEHICLES, PAINTS, LEVELS, makeCar, stepCar, circleRectHit, carRadius, collide, inZone, parkQuality, scoreMission, cityBlocks, coneField, makeTraffic, stepTraffic, seededRand, fuelBurn, driftEarned, comfortStep, applyUpgrades, MODE_LABEL, trafficLightState, crossedRedLight, nitroStep, xpLevel, ACHIEVEMENTS, dailyChallenge, chapterOf };
});
