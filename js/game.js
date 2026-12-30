/* Metro Drive Missions — browser game (rendering, input, UI). Logic lives in core.js. */
(function () {
  'use strict';
  const C = window.MediCore || window.MetroCore;
  const $ = (id) => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const mini = $('minimap'), mctx = mini.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
  }
  window.addEventListener('resize', resize); resize();

  /* ---------- save ---------- */
  const SAVE_KEY = 'metro-drive-missions-v1';
  const defaultSave = () => ({ coins: 0, stars: {}, unlocked: 1, vehicle: 'hatch', owned: ['hatch'], paint: null, upgrades: { engine: 0, tyres: 0, armour: 0 }, settings: { sound: true, quality: true, touch: 'auto', steer: 100 } });
  let save = defaultSave();
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(defaultSave(), JSON.parse(raw)); } catch (e) { /* private mode */ }
  save.settings = Object.assign(defaultSave().settings, save.settings || {});
  save.upgrades = Object.assign({ engine: 0, tyres: 0, armour: 0 }, save.upgrades || {});
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
  const currentVehicle = () => C.VEHICLES.find(v => v.id === save.vehicle) || C.VEHICLES[0];

  /* ---------- sound (synthesised, no assets) ---------- */
  let audio = null, engineOsc = null, engineGain = null;
  function ensureAudio() {
    if (audio || !save.settings.sound) return;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = audio.createOscillator(); engineGain = audio.createGain();
      engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55; engineGain.gain.value = 0;
      const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(audio.destination); engineOsc.start();
    } catch (e) { audio = null; }
  }
  function beep(freq, dur, type, vol) {
    if (!audio || !save.settings.sound) return;
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  }
  const sfx = {
    click: () => beep(660, 0.07, 'triangle', 0.07),
    checkpoint: () => { beep(880, 0.12, 'sine', 0.14); setTimeout(() => beep(1320, 0.16, 'sine', 0.14), 90); },
    crash: () => beep(90, 0.28, 'square', 0.18),
    win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.15), i * 120)),
    fail: () => [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, 0.25, 'triangle', 0.13), i * 150)),
    buy: () => { beep(1046, 0.1, 'sine', 0.13); setTimeout(() => beep(1568, 0.18, 'sine', 0.13), 80); },
  };

  /* ---------- world art data ---------- */
  const blocks = C.cityBlocks();
  const buildingTints = ['#d9c7a7', '#c8d4de', '#e3b7a0', '#b9cdb4', '#d6c2d9'];
  const roofTints = ['#b49b74', '#93a7b8', '#c08a6e', '#8ba888', '#a98db3'];

  /* ---------- game state ---------- */
  let state = 'menu'; // menu | playing | paused | result
  let level = null, car = null, traffic = [], cones = [], skid = [];
  let timeLeft = 0, checkpointIdx = 0, driftScore = 0, fuel = 100, comfort = 100, elapsed = 0, finished = false;
  let cam = { x: C.WORLD.w / 2, y: C.WORLD.h / 2, zoom: 1 };
  const input = { gas: false, brake: false, left: false, right: false, hand: false };
  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1700);
  }

  function targetPoint() {
    if (!level) return null;
    if (level.type === 'parking') return level.bay;
    if (level.checkpoints && checkpointIdx < level.checkpoints.length) return level.checkpoints[checkpointIdx];
    return null;
  }
  function objectiveText() {
    if (!level) return '';
    switch (level.type) {
      case 'parking': return 'Park inside the glowing bay and stop';
      case 'drift': return driftScore >= level.driftTarget ? 'Meter full — finish at the ring!' : 'Drift through corners to fill the meter';
      case 'fuel': return 'Reach the ring — gently, save fuel';
      case 'vip': return 'Drop your passenger at the ring, smoothly';
      case 'highway': return 'Weave to the next ring';
      default: return 'Clear the checkpoint rings in order';
    }
  }

  function startLevel(lv) {
    level = lv; finished = false; elapsed = 0;
    const veh = C.applyUpgrades(currentVehicle(), save.upgrades);
    car = C.makeCar(lv.start.x, lv.start.y, lv.start.a, veh);
    traffic = C.makeTraffic(lv.traffic, lv.id);
    cones = C.coneField(lv); skid = [];
    timeLeft = lv.time; checkpointIdx = 0; driftScore = 0;
    fuel = lv.fuel || 100; comfort = 100;
    cam.x = car.x; cam.y = car.y;
    state = 'playing';
    showScreen(null); $('hud').classList.remove('hidden');
    $('hud-mode').textContent = C.MODE_LABEL[lv.type] + ' · ' + lv.name;
    updateTouchVisibility(); ensureAudio();
    toast(lv.name + ' — ' + C.MODE_LABEL[lv.type], 1500);
  }

  function endMission(success, reason) {
    if (finished) return; finished = true; state = 'result';
    if (engineGain) engineGain.gain.value = 0;
    let stars = 0, coins = 0;
    if (success) {
      const scored = C.scoreMission(level, Math.max(0, timeLeft), car.damage);
      stars = scored.stars; coins = scored.coins;
      if (level.type === 'vip' && comfort < 55) stars = Math.min(stars, 2);
      if (level.type === 'fuel') coins += Math.round(Math.max(0, fuel) * 0.8);
      save.coins += coins;
      save.stars[level.id] = Math.max(save.stars[level.id] || 0, stars);
      save.unlocked = Math.max(save.unlocked, Math.min(C.LEVELS.length, level.id + 1));
      persist(); sfx.win();
    } else sfx.fail();
    $('result-kicker').textContent = success ? 'Mission complete' : 'Mission failed';
    $('result-title').textContent = success ? (stars === 3 ? 'Perfect driving!' : stars === 2 ? 'Clean driving!' : 'Mission done') : 'Not this time';
    $('result-detail').textContent = reason;
    [...$('result-stars').children].forEach((el, i) => el.className = i < stars ? 'on' : '');
    $('result-coins').textContent = '+' + coins;
    $('result-damage').textContent = Math.round(car.damage) + '%';
    $('result-time').textContent = Math.max(0, Math.ceil(timeLeft)) + 's';
    $('btn-next').style.display = success && level.id < C.LEVELS.length ? '' : 'none';
    $('hud').classList.add('hidden');
    showScreen('result'); refreshWallets();
  }

  /* ---------- update ---------- */
  function update(dt) {
    if (state !== 'playing') return;
    elapsed += dt; timeLeft -= dt;
    const steerScale = save.settings.steer / 100;
    const scaled = Object.assign({}, input);
    const before = car.damage;
    C.stepCar(car, scaled, dt);
    if (steerScale !== 1) car.a += car.steer * (steerScale - 1) * 1.4 * dt * Math.sign(car.speed || 1) * C.clamp(Math.abs(car.speed) / 130, 0, 1);
    // solids: buildings (non-park blocks) + traffic as boxes + cones
    const solids = [];
    for (const b of blocks) if (!b.park && Math.abs(b.x + b.w / 2 - car.x) < 520 && Math.abs(b.y + b.h / 2 - car.y) < 520) solids.push(b);
    for (const t of traffic) if (C.dist(t, car) < 130) solids.push({ x: t.x - 17, y: t.y - 17, w: 34, h: 34 });
    const hits = C.collide(car, solids);
    if (hits > 0 && car.damage > before) { sfx.crash(); toast('Crash! Damage ' + Math.round(car.damage) + '%', 1100); }
    for (const cone of cones) {
      if (!cone.hit && C.dist(cone, car) < 26) {
        cone.hit = true; car.damage = C.clamp(car.damage + 2.5 / car.veh.armour, 0, 100);
        car.speed *= 0.82; beep(220, 0.12, 'square', 0.09); toast('Cone down!', 800);
      }
    }
    C.stepTraffic(traffic, dt, car);
    if (Math.abs(car.drift) > 0.08 && Math.abs(car.speed) > 90) {
      skid.push({ x: car.x - Math.cos(car.a) * 18, y: car.y - Math.sin(car.a) * 18, life: 2.6 });
      if (skid.length > 260) skid.shift();
    }
    skid.forEach(s => s.life -= dt); skid = skid.filter(s => s.life > 0);

    // mode logic
    if (level.type === 'drift') driftScore += C.driftEarned(car, input, dt);
    if (level.type === 'fuel') {
      fuel -= C.fuelBurn(input, car.speed, dt);
      if (fuel <= 0 && Math.abs(car.speed) < 6) return endMission(false, 'Out of fuel. Gentle throttle and early coasting keep the tank alive.');
      fuel = Math.max(0, fuel);
    }
    if (level.type === 'vip') {
      comfort = C.comfortStep(comfort, car, input, dt, hits > 0);
      if (comfort <= 0) return endMission(false, 'Your passenger had enough. Brake earlier, turn gently, no handbrake.');
    }
    const target = targetPoint();
    if (level.type === 'parking') {
      const q = C.parkQuality(car, level.bay);
      if (q.ok) return endMission(true, 'Parked clean and straight. The examiner approves.');
    } else if (target && C.inZone(car, target, 62)) {
      checkpointIdx++; sfx.checkpoint();
      if (checkpointIdx >= level.checkpoints.length) {
        if (level.type === 'drift' && driftScore < level.driftTarget) {
          checkpointIdx = level.checkpoints.length - 1;
          toast('Drift meter not full yet — keep sliding!', 1600);
        } else {
          return endMission(true, level.type === 'fuel' ? 'Made it with ' + Math.round(fuel) + '% fuel left. Eco champion.' :
            level.type === 'vip' ? 'Passenger delivered at ' + Math.round(comfort) + '% comfort.' :
            level.type === 'drift' ? 'Drift meter filled with style.' : 'All checkpoints cleared.');
        }
      } else toast('Checkpoint ' + checkpointIdx + '/' + level.checkpoints.length, 1100);
    }
    if (car.damage >= 100) return endMission(false, 'The car is wrecked. Slow down near traffic and corners.');
    if (timeLeft <= 0) return endMission(false, 'Out of time. Retry — you know the route now.');

    // camera follow with look-ahead
    const look = 0.55;
    cam.x = C.lerp(cam.x, car.x + Math.cos(car.a) * car.speed * look * 0.35, C.clamp(dt * 3.2, 0, 1));
    cam.y = C.lerp(cam.y, car.y + Math.sin(car.a) * car.speed * look * 0.35, C.clamp(dt * 3.2, 0, 1));
    if (engineOsc && save.settings.sound) {
      engineOsc.frequency.value = 52 + Math.abs(car.speed) * 0.42 + (input.gas ? 16 : 0);
      engineGain.gain.value = 0.028 + Math.abs(car.speed) / 9000;
    }
    updateHud(target);
  }

  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function updateHud(target) {
    $('hud-time').textContent = fmtTime(timeLeft);
    $('hud-time').className = timeLeft < 12 ? 'low' : '';
    $('hud-objective').textContent = objectiveText();
    $('hud-speed').textContent = Math.round(Math.abs(car.speed) * 0.36);
    $('hud-damage').style.width = car.damage + '%';
    const gear = $('hud-gear'); gear.textContent = car.gear; gear.className = 'gear' + (car.gear === 'R' ? ' reverse' : '');
    $('touch-gear').textContent = car.gear === 'D' ? 'R' : 'D';
    let pct = 0, label = '';
    if (level.type === 'drift') { pct = C.clamp(driftScore / level.driftTarget * 100, 0, 100); label = 'Drift ' + driftScore.toFixed(1) + ' / ' + level.driftTarget + 's'; }
    else if (level.type === 'fuel') { pct = fuel; label = 'Fuel ' + Math.round(fuel) + '%'; }
    else if (level.type === 'vip') { pct = comfort; label = 'Passenger comfort ' + Math.round(comfort) + '%'; }
    else if (level.type === 'parking') { const q = C.parkQuality(car, level.bay); pct = C.clamp(100 - q.dist / 4, 0, 100); label = q.dist < 60 ? (Math.abs(car.speed) >= 9 ? 'In the bay — stop fully' : q.align >= 0.38 ? 'Straighten the car' : 'Hold it…') : Math.round(q.dist / 8) + ' m to the bay'; }
    else if (level.checkpoints) { pct = checkpointIdx / level.checkpoints.length * 100; label = 'Checkpoint ' + Math.min(checkpointIdx + 1, level.checkpoints.length) + ' / ' + level.checkpoints.length; }
    $('hud-meter').style.width = pct + '%';
    $('hud-meter-label').textContent = label;
    const arrow = $('guide-arrow');
    if (target) {
      arrow.style.display = '';
      const ang = Math.atan2(target.y - car.y, target.x - car.x) - car.a;
      arrow.querySelector('svg').style.transform = 'rotate(' + (ang * 180 / Math.PI + 90) + 'deg)';
      $('guide-dist').textContent = Math.round(C.dist(car, target) / 8) + ' m';
    } else arrow.style.display = 'none';
  }

  /* ---------- drawing ---------- */
  function drawCarShape(g, x, y, a, w, h, body, accent, isPlayer) {
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
    if (save.settings.quality) { g.fillStyle = 'rgba(0,0,0,.28)'; roundRect(g, -w / 2 + 3, -h / 2 + 5, w, h, 9); g.fill(); }
    g.fillStyle = '#15181d';
    [[-w / 2 - 2, -h / 2 + 7], [w / 2 - 5, -h / 2 + 7], [-w / 2 - 2, h / 2 - 17], [w / 2 - 5, h / 2 - 17]].forEach(p => { roundRect(g, p[0], p[1], 7, 13, 3); g.fill(); });
    g.fillStyle = body; roundRect(g, -w / 2, -h / 2, w, h, 10); g.fill();
    g.fillStyle = accent; roundRect(g, -w / 2, -h * 0.08, w, h * 0.16, 3); g.fill();
    g.fillStyle = '#182b3d'; roundRect(g, -w / 2 + 4, -h * 0.34, w - 8, h * 0.24, 6); g.fill();
    g.fillStyle = '#223d55'; roundRect(g, -w / 2 + 4, h * 0.14, w - 8, h * 0.18, 6); g.fill();
    g.fillStyle = '#fff7c2'; g.fillRect(-w / 2 + 3, -h / 2 + 1, 7, 4); g.fillRect(w / 2 - 10, -h / 2 + 1, 7, 4);
    g.fillStyle = '#ff5a5a'; g.fillRect(-w / 2 + 3, h / 2 - 5, 7, 4); g.fillRect(w / 2 - 10, h / 2 - 5, 7, 4);
    if (isPlayer) { g.strokeStyle = 'rgba(255,210,63,.95)'; g.lineWidth = 2.5; roundRect(g, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 12); g.stroke(); }
    g.restore();
  }
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function drawWorld(now) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // menu backdrop: slow pan over the city
    const focus = car && state !== 'menu' ? cam : { x: C.WORLD.w / 2 + Math.sin(now / 9000) * 420, y: C.WORLD.h / 2 + Math.cos(now / 11000) * 260 };
    const zoom = (state === 'menu' ? 0.62 : cam.zoom) * (Math.min(W, H) < 560 ? 0.78 : 1);
    ctx.fillStyle = '#79a86b'; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-focus.x, -focus.y);
    const view = { x: focus.x - W / zoom / 2 - 80, y: focus.y - H / zoom / 2 - 80, w: W / zoom + 160, h: H / zoom + 160 };
    const visible = (x, y, w, h) => x + w > view.x && y + h > view.y && x < view.x + view.w && y < view.y + view.h;
    // blocks / parks / buildings
    for (const b of blocks) {
      if (!visible(b.x, b.y, b.w, b.h)) continue;
      if (b.park) {
        ctx.fillStyle = '#5d9c52'; roundRect(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
        const rnd = C.seededRand(b.seed);
        for (let i = 0; i < 14; i++) {
          const tx = b.x + 18 + rnd() * (b.w - 36), ty = b.y + 18 + rnd() * (b.h - 36);
          ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.arc(tx + 4, ty + 5, 13, 0, 7); ctx.fill();
          ctx.fillStyle = i % 3 ? '#3e7d3a' : '#4c9150'; ctx.beginPath(); ctx.arc(tx, ty, 12 + rnd() * 6, 0, 7); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + b.h / 2); ctx.lineTo(b.x + b.w - 10, b.y + b.h / 2); ctx.stroke();
      } else {
        ctx.fillStyle = '#cbbfa8'; roundRect(ctx, b.x - 6, b.y - 6, b.w + 12, b.h + 12, 14); ctx.fill(); // pavement
        const rnd = C.seededRand(b.seed);
        const cols = Math.max(1, Math.floor(b.w / 150)), rows = Math.max(1, Math.floor(b.h / 140));
        for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
          const bw = b.w / cols - 18, bh = b.h / rows - 18;
          const bx = b.x + 9 + i * (b.w / cols), by = b.y + 9 + j * (b.h / rows);
          if (save.settings.quality) { ctx.fillStyle = 'rgba(20,35,50,.30)'; roundRect(ctx, bx + 7, by + 9, bw, bh, 8); ctx.fill(); }
          ctx.fillStyle = buildingTints[(b.hue + i + j) % buildingTints.length];
          roundRect(ctx, bx, by, bw, bh, 8); ctx.fill();
          ctx.fillStyle = roofTints[(b.hue + i + j) % roofTints.length];
          roundRect(ctx, bx + 8, by + 8, bw - 16, bh - 16, 6); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          for (let wx = bx + 14; wx < bx + bw - 16; wx += 24) for (let wy = by + 14; wy < by + bh - 16; wy += 24)
            if (rnd() > 0.35) ctx.fillRect(wx, wy, 10, 7);
        }
      }
    }
    // roads
    ctx.fillStyle = '#3d4652';
    for (const x of C.ROADS_X) ctx.fillRect(x - C.ROAD_W / 2, 0, C.ROAD_W, C.WORLD.h);
    for (const y of C.ROADS_Y) ctx.fillRect(0, y - C.ROAD_W / 2, C.WORLD.w, C.ROAD_W);
    // kerbs + lane dashes + crossings
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.setLineDash([26, 30]);
    for (const x of C.ROADS_X) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, C.WORLD.h); ctx.stroke(); }
    for (const y of C.ROADS_Y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(C.WORLD.w, y); ctx.stroke(); }
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (const x of C.ROADS_X) for (const y of C.ROADS_Y)
      for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 26 - 8, y - C.ROAD_W / 2 - 26, 16, 18);
    // skid marks
    ctx.fillStyle = 'rgba(15,18,22,.5)';
    for (const s of skid) { ctx.globalAlpha = Math.min(0.6, s.life / 3); ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (level && state !== 'menu') {
      const pulse = 1 + Math.sin(now / 280) * 0.08;
      if (level.type === 'parking') {
        ctx.save(); ctx.translate(level.bay.x, level.bay.y); ctx.rotate(level.bay.a + Math.PI / 2);
        ctx.fillStyle = 'rgba(25,181,166,.30)'; roundRect(ctx, -34, -52, 68, 104, 10); ctx.fill();
        ctx.strokeStyle = '#19b5a6'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); roundRect(ctx, -34, -52, 68, 104, 10); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center'; ctx.fillText('P', 0, 16);
        ctx.restore();
      } else if (level.checkpoints) {
        level.checkpoints.forEach((cp, i) => {
          if (i < checkpointIdx) return;
          const active = i === checkpointIdx;
          ctx.strokeStyle = active ? '#ffd23f' : 'rgba(255,255,255,.45)';
          ctx.lineWidth = active ? 7 : 4;
          ctx.beginPath(); ctx.arc(cp.x, cp.y, (active ? 56 * pulse : 44), 0, 7); ctx.stroke();
          ctx.fillStyle = active ? 'rgba(255,210,63,.20)' : 'rgba(255,255,255,.08)';
          ctx.beginPath(); ctx.arc(cp.x, cp.y, active ? 56 * pulse : 44, 0, 7); ctx.fill();
          ctx.fillStyle = active ? '#0b1e33' : '#fff'; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), cp.x, cp.y + 11);
        });
      }
      for (const cone of cones) {
        if (cone.hit) continue;
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(cone.x + 3, cone.y + 4, 9, 0, 7); ctx.fill();
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(cone.x, cone.y - 13); ctx.lineTo(cone.x - 9, cone.y + 9); ctx.lineTo(cone.x + 9, cone.y + 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(cone.x - 5, cone.y - 2, 10, 4);
      }
      for (const t of traffic) drawCarShape(ctx, t.x, t.y, t.a, 32, 56, t.color, '#e8eef4', false);
      if (car) drawCarShape(ctx, car.x, car.y, car.a, car.veh.w, car.veh.h, save.paint || car.veh.color, car.veh.accent, true);
    } else if (traffic.length === 0) {
      traffic = C.makeTraffic(9, 99); // ambient menu traffic
    }
    if (state === 'menu') for (const t of traffic) drawCarShape(ctx, t.x, t.y, t.a, 32, 56, t.color, '#e8eef4', false);
    ctx.restore();
    drawMinimap();
  }
  function drawMinimap() {
    if (state === 'menu' || !car) return;
    const sx = mini.width / C.WORLD.w, sy = mini.height / C.WORLD.h;
    mctx.fillStyle = '#8fbf7a'; mctx.fillRect(0, 0, mini.width, mini.height);
    mctx.fillStyle = '#3d4652';
    for (const x of C.ROADS_X) mctx.fillRect(x * sx - 3, 0, 6, mini.height);
    for (const y of C.ROADS_Y) mctx.fillRect(0, y * sy - 3, mini.width, 6);
    const target = targetPoint();
    if (target) { mctx.fillStyle = '#ffd23f'; mctx.beginPath(); mctx.arc(target.x * sx, target.y * sy, 6, 0, 7); mctx.fill(); mctx.strokeStyle = '#0b1e33'; mctx.stroke(); }
    mctx.fillStyle = '#e23b3b';
    for (const t of traffic) mctx.fillRect(t.x * sx - 2, t.y * sy - 2, 4, 4);
    mctx.save(); mctx.translate(car.x * sx, car.y * sy); mctx.rotate(car.a);
    mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(8, 0); mctx.lineTo(-6, -5); mctx.lineTo(-6, 5); mctx.closePath(); mctx.fill();
    mctx.strokeStyle = '#0b1e33'; mctx.stroke(); mctx.restore();
  }

  /* ---------- loop ---------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (state === 'menu') C.stepTraffic(traffic, dt, null);
    update(dt);
    drawWorld(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- screens / UI ---------- */
  const screens = ['home', 'levels', 'garage', 'how', 'settings', 'brief', 'pause', 'result'];
  function showScreen(name) {
    screens.forEach(s => $('screen-' + s).classList.toggle('hidden', s !== name));
    if (name) state = name === 'pause' ? 'paused' : (state === 'playing' && name === 'result' ? 'result' : 'menu');
    if (name === 'levels') renderLevels();
    if (name === 'garage') renderGarage();
    refreshWallets();
  }
  function refreshWallets() {
    $('home-coins').textContent = save.coins; $('home-stars').textContent = totalStars();
    $('levels-coins').textContent = save.coins; $('garage-coins').textContent = save.coins;
  }
  function renderLevels() {
    const grid = $('level-grid'); grid.innerHTML = '';
    C.LEVELS.forEach(lv => {
      const locked = lv.id > save.unlocked;
      const btn = document.createElement('button');
      btn.className = 'level-card'; btn.disabled = locked;
      const stars = save.stars[lv.id] || 0;
      btn.innerHTML = '<div class="level-num">MISSION ' + lv.id + '</div><div class="level-name">' + lv.name + '</div>' +
        '<span class="mode-chip mode-' + lv.type + '">' + C.MODE_LABEL[lv.type] + '</span>' +
        '<div class="level-stars">' + [1, 2, 3].map(i => '<span class="' + (i <= stars ? 'on' : '') + '">★</span>').join('') + '</div>' +
        (locked ? '<svg class="lock" viewBox="0 0 24 24"><path d="M6 11V8a6 6 0 1 1 12 0v3h2v10H4V11h2zm2 0h8V8a4 4 0 1 0-8 0v3z"/></svg>' : '');
      btn.addEventListener('click', () => { ensureAudio(); sfx.click(); openBrief(lv); });
      grid.appendChild(btn);
    });
  }
  let briefLevel = null;
  function openBrief(lv) {
    briefLevel = lv;
    $('brief-mode').textContent = C.MODE_LABEL[lv.type] + ' · Mission ' + lv.id;
    $('brief-title').textContent = lv.name;
    $('brief-text').textContent = lv.brief;
    $('brief-time').textContent = lv.time + 's';
    $('brief-traffic').textContent = lv.traffic <= 4 ? 'Light' : lv.traffic <= 8 ? 'Busy' : 'Heavy';
    $('brief-reward').textContent = lv.reward + ' coins';
    $('brief-best').textContent = save.stars[lv.id] ? '★'.repeat(save.stars[lv.id]) : '—';
    showScreen('brief');
  }
  const UPGRADES = [
    { id: 'engine', name: 'Engine', desc: '+speed and acceleration per level', base: 180 },
    { id: 'tyres', name: 'Tyres', desc: '+grip and sharper steering per level', base: 150 },
    { id: 'armour', name: 'Body armour', desc: 'Less damage from bumps per level', base: 150 },
  ];
  function renderGarage() {
    const list = $('vehicle-list'); list.innerHTML = '';
    C.VEHICLES.forEach(v => {
      const owned = save.owned.includes(v.id), selected = save.vehicle === v.id;
      const row = document.createElement('div'); row.className = 'vehicle' + (selected ? ' selected' : '');
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 88;
      drawCarShape(cv.getContext('2d'), 32, 44, -Math.PI / 2, v.w, v.h, selected && save.paint ? save.paint : v.color, v.accent, false);
      const info = document.createElement('div');
      info.innerHTML = '<h3>' + v.name + '</h3><p>' + v.desc + '</p><div class="stats">Speed ' + Math.round(v.maxSpeed * 0.36) + ' km/h · Grip ' + v.grip.toFixed(2) + ' · Armour ' + v.armour.toFixed(1) + '</div>';
      const btn = document.createElement('button'); btn.className = 'btn' + (!owned || selected ? '' : ' primary');
      btn.textContent = selected ? 'Selected' : owned ? 'Select' : 'Buy · ' + v.price;
      btn.disabled = selected || (!owned && save.coins < v.price);
      btn.addEventListener('click', () => {
        ensureAudio();
        if (!owned) { save.coins -= v.price; save.owned.push(v.id); sfx.buy(); toast(v.name + ' unlocked!', 1400); }
        else sfx.click();
        save.vehicle = v.id; persist(); renderGarage(); refreshWallets();
      });
      row.append(cv, info, btn); list.appendChild(row);
    });
    const paints = $('paint-row'); paints.innerHTML = '';
    C.PAINTS.forEach(col => {
      const b = document.createElement('button');
      b.className = 'paint' + ((save.paint || currentVehicle().color) === col ? ' selected' : '');
      b.style.background = col; b.setAttribute('aria-label', 'Paint ' + col);
      b.addEventListener('click', () => { save.paint = col; persist(); sfx.click(); renderGarage(); });
      paints.appendChild(b);
    });
    const ups = $('upgrade-list'); ups.innerHTML = '';
    UPGRADES.forEach(u => {
      const lvl = save.upgrades[u.id], cost = u.base * (lvl + 1);
      const row = document.createElement('div'); row.className = 'upgrade';
      row.innerHTML = '<div><h3>' + u.name + '</h3><p>' + u.desc + '</p></div>' +
        '<div class="pips">' + [0, 1, 2].map(i => '<span class="pip' + (i < lvl ? ' on' : '') + '"></span>').join('') + '</div>';
      const btn = document.createElement('button'); btn.className = 'btn';
      btn.textContent = lvl >= 3 ? 'Max' : 'Upgrade · ' + cost;
      btn.disabled = lvl >= 3 || save.coins < cost;
      btn.addEventListener('click', () => { save.coins -= cost; save.upgrades[u.id]++; persist(); sfx.buy(); renderGarage(); refreshWallets(); });
      row.appendChild(btn); ups.appendChild(row);
    });
  }

  function updateTouchVisibility() {
    const mode = save.settings.touch;
    const show = mode === 'on' || (mode === 'auto' && ('ontouchstart' in window || navigator.maxTouchPoints > 0));
    $('touch').classList.toggle('show', show);
  }
  function applySettings() {
    $('set-sound').checked = save.settings.sound;
    $('set-quality').checked = save.settings.quality;
    $('set-touch').value = save.settings.touch;
    $('set-steer').value = save.settings.steer;
    $('btn-sound').classList.toggle('off', !save.settings.sound);
    updateTouchVisibility();
  }

  /* ---------- wiring ---------- */
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { sfx.click(); $('hud').classList.add('hidden'); showScreen(b.dataset.go); }));
  $('btn-play').addEventListener('click', () => { ensureAudio(); sfx.click(); showScreen('levels'); });
  $('btn-garage').addEventListener('click', () => { ensureAudio(); sfx.click(); showScreen('garage'); });
  $('btn-how').addEventListener('click', () => showScreen('how'));
  $('btn-settings').addEventListener('click', () => { applySettings(); showScreen('settings'); });
  $('btn-start').addEventListener('click', () => { sfx.click(); startLevel(briefLevel); });
  $('btn-pause').addEventListener('click', pauseGame);
  $('btn-resume').addEventListener('click', () => { state = 'playing'; showScreen(null); });
  $('btn-restart').addEventListener('click', () => level && startLevel(level));
  $('btn-pause-restart').addEventListener('click', () => level && startLevel(level));
  $('btn-quit').addEventListener('click', () => { $('hud').classList.add('hidden'); if (engineGain) engineGain.gain.value = 0; showScreen('levels'); });
  $('btn-retry').addEventListener('click', () => level && startLevel(level));
  $('btn-next').addEventListener('click', () => { const next = C.LEVELS.find(l => l.id === level.id + 1); if (next) openBrief(next); });
  $('btn-sound').addEventListener('click', () => { save.settings.sound = !save.settings.sound; persist(); applySettings(); if (save.settings.sound) ensureAudio(); else if (engineGain) engineGain.gain.value = 0; });
  $('btn-camera').addEventListener('click', cycleCamera);
  $('btn-reset').addEventListener('click', () => { save = defaultSave(); persist(); applySettings(); refreshWallets(); toast('Progress reset', 1400); showScreen('home'); });
  $('set-sound').addEventListener('change', e => { save.settings.sound = e.target.checked; persist(); applySettings(); });
  $('set-quality').addEventListener('change', e => { save.settings.quality = e.target.checked; persist(); });
  $('set-touch').addEventListener('change', e => { save.settings.touch = e.target.value; persist(); updateTouchVisibility(); });
  $('set-steer').addEventListener('input', e => { save.settings.steer = Number(e.target.value); persist(); });
  function pauseGame() { if (state === 'playing') { if (engineGain) engineGain.gain.value = 0; showScreen('pause'); } }
  function cycleCamera() { cam.zoom = cam.zoom >= 1.25 ? 0.8 : cam.zoom + 0.22; toast('Camera zoom ' + cam.zoom.toFixed(2) + '×', 800); }
  function toggleGear() { if (car && Math.abs(car.speed) < 60) { car.gear = car.gear === 'D' ? 'R' : 'D'; beep(520, 0.07, 'triangle', 0.09); } else if (car) toast('Slow down to change gear', 900); }
  $('hud-gear').addEventListener('click', toggleGear);
  $('touch-gear').addEventListener('click', toggleGear);

  const KEYMAP = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand' };
  window.addEventListener('keydown', (e) => {
    if (KEYMAP[e.code]) { input[KEYMAP[e.code]] = true; if (state === 'playing') e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'KeyG') toggleGear();
    if (e.code === 'KeyC' && state === 'playing') cycleCamera();
    if (e.code === 'KeyP' || e.code === 'Escape') { if (state === 'playing') pauseGame(); else if (state === 'paused') { state = 'playing'; showScreen(null); } }
    if (e.code === 'KeyR' && level && (state === 'playing' || state === 'paused' || state === 'result')) startLevel(level);
  });
  window.addEventListener('keyup', (e) => { if (KEYMAP[e.code]) input[KEYMAP[e.code]] = false; });
  document.querySelectorAll('.touch-btn[data-k]').forEach(btn => {
    const k = btn.dataset.k;
    const on = (e) => { e.preventDefault(); ensureAudio(); input[k] = true; btn.classList.add('pressed'); };
    const off = (e) => { e.preventDefault(); input[k] = false; btn.classList.remove('pressed'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('pointerleave', off);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  applySettings(); refreshWallets(); showScreen('home');
})();
