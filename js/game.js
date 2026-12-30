/* Metro Drive Missions v4 — browser game (rendering, input, UI). Logic lives in core.js. */
(function () {
  'use strict';
  const C = window.MetroCore;
  const $ = (id) => document.getElementById(id);
  const canvas = $('game'), ctx = canvas.getContext('2d');
  const mini = $('minimap'), mctx = mini.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, DPR = 1;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * DPR; canvas.height = H * DPR;
  }
  window.addEventListener('resize', resize); resize();

  /* ---------- save (v1 saves migrate forward) ---------- */
  const SAVE_KEY = 'metro-drive-missions-v1';
  const defaultSave = () => ({
    coins: 0, stars: {}, unlocked: 1, vehicle: 'hatch', owned: ['hatch'], paint: null,
    upgrades: { engine: 0, tyres: 0, armour: 0 }, xp: 0, achievements: [], bestTimes: {},
    dailyDone: {}, discoveries: [], stats: { wins: 0, parkingWins: 0, driftWins: 0, nitroUses: 0, roamMeters: 0 },
    settings: { sound: true, quality: true, touch: 'auto', steer: 100, time: 'day', weather: 'clear', steering: 'buttons' },
  });
  let save = defaultSave();
  try { const raw = localStorage.getItem(SAVE_KEY); if (raw) save = Object.assign(defaultSave(), JSON.parse(raw)); } catch (e) { /* private mode */ }
  const dflt = defaultSave();
  save.settings = Object.assign({}, dflt.settings, save.settings || {});
  save.upgrades = Object.assign({}, dflt.upgrades, save.upgrades || {});
  save.stats = Object.assign({}, dflt.stats, save.stats || {});
  save.achievements = save.achievements || []; save.bestTimes = save.bestTimes || {}; save.dailyDone = save.dailyDone || {};
  save.discoveries = Array.isArray(save.discoveries) ? save.discoveries : [];
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
  const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
  const currentVehicle = () => C.VEHICLES.find(v => v.id === save.vehicle) || C.VEHICLES[0];
  const P = window.MetroPhotos;
  const vehicleImages = new Map();
  const paintCache = new Map();
  for (const [id, url] of Object.entries(window.MetroVehicleSprites || {})) {
    const image = new Image();
    image.addEventListener('load', () => {
      if (!$('screen-garage').classList.contains('hidden')) drawShowroom();
    });
    image.src = url;
    vehicleImages.set(id, image);
  }
  const carArt = (el, veh) => { const n = $(el); if (n && P) n.innerHTML = P.img(veh.id, veh.name + ' — real photograph', 'photo'); };
  function applyPhotoBackdrops() {
    if (!P) return;
    const home = $('screen-home'), splash = $('splash');
    const bg = 'linear-gradient(180deg,rgba(5,6,8,.26),rgba(5,6,8,.48) 62%,rgba(5,6,8,.76)),url(' + P.PHOTOS.city + ')';
    if (home) { home.style.backgroundImage = bg; home.style.backgroundSize = 'cover'; home.style.backgroundPosition = 'center 34%'; }
    if (splash) { splash.style.backgroundImage = bg; splash.style.backgroundSize = 'cover'; splash.style.backgroundPosition = 'center 34%'; }
    const cards = { 'btn-play': 'city', 'btn-free': 'sedan', 'btn-daily': 'gt', 'btn-garage': 'coupe', 'btn-electric': 'ev' };
    for (const [id, photo] of Object.entries(cards)) { const b = $(id); if (b) b.style.setProperty('--card-photo', 'url(' + P.PHOTOS[photo] + ')'); }
    const credits = $('credits-list');
    if (credits && !credits.children.length) credits.innerHTML = P.CREDITS.map(c =>
      '<p><strong>' + c.label + '</strong> — ' + c.title + '<br>' + c.author + ' · <a href="' + c.licenseUrl + '" target="_blank" rel="noopener">' + c.license + '</a> · <a href="' + c.source + '" target="_blank" rel="noopener">Wikimedia Commons</a> (cropped/resized)</p>').join('');
  }
  const todayStr = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  /* ---------- sound (synthesised, no assets) ---------- */
  let audio = null, engineOsc = null, engineGain = null, roadGain = null;
  function ensureAudio() {
    if (audio || !save.settings.sound) return;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = audio.createOscillator(); engineGain = audio.createGain();
      engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55; engineGain.gain.value = 0;
      const filter = audio.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineOsc.connect(filter).connect(engineGain).connect(audio.destination); engineOsc.start();
      // road/tyre noise: filtered white noise, gain follows speed (v4)
      const noiseBuf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
      const nd = noiseBuf.getChannelData(0); let lastN = 0;
      for (let i = 0; i < nd.length; i++) { const white = Math.random() * 2 - 1; lastN = (lastN + 0.03 * white) / 1.03; nd[i] = lastN * 3.2; }
      const noise = audio.createBufferSource(); noise.buffer = noiseBuf; noise.loop = true;
      const nf = audio.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 520;
      roadGain = audio.createGain(); roadGain.gain.value = 0;
      noise.connect(nf).connect(roadGain).connect(audio.destination); noise.start();
    } catch (e) { audio = null; }
  }
  function beep(freq, dur, type, vol, delay) {
    if (!audio || !save.settings.sound) return;
    const t0 = audio.currentTime + (delay || 0);
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + dur);
  }
  const sfx = {
    click: () => beep(660, 0.07, 'triangle', 0.07),
    checkpoint: () => { beep(880, 0.12, 'sine', 0.14); beep(1320, 0.16, 'sine', 0.14, 0.09); },
    crash: () => beep(90, 0.28, 'square', 0.18),
    win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 'triangle', 0.15, i * 0.12)),
    fail: () => [392, 330, 262].forEach((f, i) => beep(f, 0.25, 'triangle', 0.13, i * 0.15)),
    buy: () => { beep(1046, 0.1, 'sine', 0.13); beep(1568, 0.18, 'sine', 0.13, 0.08); },
    horn: () => { beep(392, 0.34, 'square', 0.1); beep(494, 0.34, 'square', 0.1); },
    achieve: () => [784, 988, 1175].forEach((f, i) => beep(f, 0.18, 'triangle', 0.14, i * 0.09)),
    redlight: () => { beep(220, 0.16, 'square', 0.13); beep(220, 0.16, 'square', 0.13, 0.2); },
  };

  /* ---------- world art data ---------- */
  const blocks = C.cityBlocks();
  const buildingTints = ['#d9c7a7', '#c8d4de', '#e3b7a0', '#b9cdb4', '#d6c2d9'];
  const roofTints = ['#b49b74', '#93a7b8', '#c08a6e', '#8ba888', '#a98db3'];
  const SHOPS = [
    { name: 'CAFE', col: '#e23b3b' }, { name: 'HOTEL', col: '#3b82f6' }, { name: 'MART', col: '#22c55e' },
    { name: 'GYM', col: '#f97316' }, { name: 'BANK', col: '#0ea5e9' }, { name: 'AUTO', col: '#8b5cf6' },
    { name: 'PIZZA', col: '#eab308' }, { name: 'BOOKS', col: '#19b5a6' },
  ];
  // precompute per-building decor once (signs, roof units, trees, lamps) for perf
  const decor = blocks.map((b) => {
    const rnd = C.seededRand(b.seed);
    const d = { trees: [], roofs: [], sign: null };
    if (b.park) { for (let i = 0; i < 16; i++) d.trees.push({ x: b.x + 20 + rnd() * (b.w - 40), y: b.y + 20 + rnd() * (b.h - 40), r: 11 + rnd() * 8, tone: rnd() }); }
    else {
      const cols = Math.max(1, Math.floor(b.w / 150)), rows = Math.max(1, Math.floor(b.h / 140));
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const bw = b.w / cols - 18, bh = b.h / rows - 18;
        const bx = b.x + 9 + i * (b.w / cols), by = b.y + 9 + j * (b.h / rows);
        const wins = [];
        for (let wx = bx + 14; wx < bx + bw - 16; wx += 24) for (let wy = by + 14; wy < by + bh - 16; wy += 24)
          if (rnd() > 0.32) wins.push({ x: wx, y: wy, lit: rnd() > 0.45 });
        d.roofs.push({ x: bx, y: by, w: bw, h: bh, tint: (b.hue + i + j) % 5, wins, ac: { x: bx + bw * (0.2 + rnd() * 0.5), y: by + bh * (0.2 + rnd() * 0.5) } });
      }
      if (rnd() > 0.35 && d.roofs.length) d.sign = Object.assign({}, SHOPS[Math.floor(rnd() * SHOPS.length)], { roof: d.roofs[0] });
    }
    return d;
  });
  const lamps = [];
  for (const x of C.ROADS_X) for (let y = 120; y < C.WORLD.h; y += 300) lamps.push({ x: x - C.ROAD_W / 2 - 10, y });
  for (const y of C.ROADS_Y) for (let x = 150; x < C.WORLD.w; x += 320) lamps.push({ x, y: y - C.ROAD_W / 2 - 10 });

  /* ---------- game state ---------- */
  let state = 'menu'; // menu | playing | paused | result
  let level = null, car = null, traffic = [], cones = [], skid = [], particles = [];
  let timeLeft = 0, checkpointIdx = 0, driftScore = 0, fuel = 100, comfort = 100, elapsed = 0, finished = false;
  let route = null;
  let nitro = 60, nitroWasOn = false, shake = 0, violations = 0;
  let session = null; // {kind:'mission'|'free'|'daily', daily?, time, weather}
  let cam = { x: C.WORLD.w / 2, y: C.WORLD.h / 2, zoom: 1, baseZoom: 1 };
  const input = { gas: false, brake: false, left: false, right: false, hand: false, nitro: false, steerAnalog: null };
  const inputSources = new Map();
  const inputIndicators = [...document.querySelectorAll('[data-drive]')];
  let wheelPointer = null;
  let toastTimer = null, achTimer = null;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms || 1700);
  }
  function achieveToast(ach) {
    const t = $('achieve-toast');
    t.innerHTML = 'Achievement unlocked<small>' + ach.name + ' — ' + ach.desc + '</small>';
    t.classList.add('show'); sfx.achieve();
    clearTimeout(achTimer); achTimer = setTimeout(() => t.classList.remove('show'), 3200);
  }
  let pendingAchievements = [];
  function unlock(id) {
    if (save.achievements.includes(id)) return;
    save.achievements.push(id); persist();
    const ach = C.ACHIEVEMENTS.find(a => a.id === id);
    if (ach) { pendingAchievements.push(ach); achieveToast(ach); }
  }
  function checkMetaAchievements() {
    if (save.coins >= 1500) unlock('rich');
    if (save.owned.length >= 3) unlock('garage');
    if (save.unlocked >= 13) unlock('halfway');
    if (save.stats.nitroUses >= 20) unlock('nitro');
    if (save.stats.roamMeters >= 2000) unlock('roamer');
  }
  const envTime = () => (session && session.time) || save.settings.time || 'day';
  const envWeather = () => (session && session.weather) || save.settings.weather || 'clear';
  const isTour = () => session?.kind === 'electric';
  const isFree = () => session?.kind === 'free' || isTour();
  const nextMission = () => C.LEVELS.find(lv => !save.stars[lv.id] && lv.id <= save.unlocked);

  function targetPoint() {
    if (!level) return null;
    if (isFree()) return session.waypoint;
    if (level.type === 'parking') return level.bay;
    if (level.checkpoints && checkpointIdx < level.checkpoints.length) return level.checkpoints[checkpointIdx];
    return null;
  }
  function objectiveText() {
    if (isTour()) {
      if (session.charging) return 'Charging at ' + session.charging.name;
      if (session.charge <= 0) return 'Battery empty. Open the city map for roadside recovery.';
      if (session.waypoint) return 'Stop at ' + session.waypoint.name;
      return 'Use the city map to visit landmarks or find a charger';
    }
    if (isFree()) return session.waypoint ? 'Head to ' + session.waypoint.name : 'Explore the city and earn coins by distance';
    if (!level) return '';
    switch (level.type) {
      case 'parking': return 'Park inside the glowing bay and stop';
      case 'drift': return driftScore >= level.driftTarget ? 'Meter full — finish at the ring!' : 'Drift through corners to fill the meter';
      case 'fuel': return 'Reach the ring — gently, save fuel';
      case 'vip': return 'Drop your passenger at the ring, smoothly';
      case 'highway': return 'Weave to the next ring — nitro on straights';
      case 'slalom': return 'Thread every gate ring in order';
      case 'delivery': return 'Deliver to every drop-off ring';
      default: return 'Clear the checkpoint rings in order';
    }
  }

  function startSession(lv, kind, daily) {
    clearControls();
    level = lv; finished = false; elapsed = 0; violations = 0; simAccumulator = 0;
    session = { kind: kind || 'mission', daily: daily || null,
      time: daily?.mod.time || lv.timeOfDay, weather: daily?.mod.weather || lv.weather,
      roamStart: save.stats.roamMeters, roamCoins: 0, waypoint: null, charge: 0, charging: null, tourCoins: 0 };
    const veh = C.applyUpgrades(isTour() ? C.VEHICLES.find(v => v.id === 'ev') : currentVehicle(), save.upgrades);
    if (isTour()) {
      session.charge = 24;
      session.waypoint = C.TOUR_PLACES.find(place => place.id === 'depot');
    }
    car = C.makeCar(lv.start.x, lv.start.y, lv.start.a, veh);
    car.gripMul = envWeather() === 'rain' ? 0.82 : 1;
    car.wheelSpin = 0;
    traffic = C.makeTraffic(lv.traffic, lv.id + (kind === 'free' ? 500 : 0));
    cones = C.coneField(lv); skid = []; particles = [];
    timeLeft = lv.time; checkpointIdx = 0; driftScore = 0; nitro = 60;
    shake = 0; nitroWasOn = false;
    fuel = lv.fuel || 100; comfort = 100;
    cam.x = car.x; cam.y = car.y; cam.baseZoom = 1.35; cam.zoom = 1.35;
    state = 'playing'; pendingAchievements = [];
    showScreen(null); $('hud').classList.remove('hidden');
    canvas.focus({ preventScroll: true });
    $('hud-mode').textContent = isFree() ? lv.name : (kind === 'daily' ? 'Daily · ' + daily.mod.name + ' · ' : '') + C.MODE_LABEL[lv.type] + ' · ' + lv.name;
    $('btn-map').classList.toggle('hidden', !isFree());
    $('btn-pause-map').classList.toggle('hidden', !isFree());
    $('nitro-hud').classList.toggle('hidden', isTour());
    $('touch').classList.toggle('no-nitro', isTour());
    updateHud(targetPoint());
    updateTouchVisibility(); ensureAudio();
    if (engineOsc) engineOsc.type = veh.id === 'ev' ? 'sine' : 'sawtooth';
    toast(isTour() ? 'First stop: charge at Central Depot' : isFree() ? 'Free Roam' : lv.name, 1600);
  }
  const startLevel = (lv) => startSession(lv, 'mission');
  function startFreeRoam(electric = false) {
    startSession({ id: 0, name: electric ? 'Electric Tour' : 'Free Roam', type: 'free', time: 9999, traffic: 10, cones: 0, reward: 0,
      start: { x: electric ? 260 : 1140, y: 1000, a: 0 }, checkpoints: [] }, electric ? 'electric' : 'free');
  }
  function startDaily() {
    const daily = C.dailyChallenge(todayStr());
    const lv = C.LEVELS.find(l => l.id === daily.levelId);
    startSession(lv, 'daily', daily);
  }

  function endMission(success, reason) {
    if (finished) return; finished = true; state = 'result';
    if (engineGain) engineGain.gain.value = 0; if (roadGain) roadGain.gain.value = 0;
    let stars = 0, coins = 0, xpGain = 0, bestNote = '';
    if (isFree()) {
      coins = session.roamCoins; xpGain = Math.round(coins / 4);
      save.coins += coins; save.xp += xpGain; checkMetaAchievements(); persist(); sfx.win();
      coins += session.tourCoins;
      $('result-kicker').textContent = isTour() ? 'Electric Tour complete' : 'Free Roam complete';
      $('result-title').textContent = 'Nice drive!';
    } else if (success) {
      const scored = C.scoreMission(level, Math.max(0, timeLeft), car.damage);
      stars = scored.stars; coins = scored.coins;
      if (level.type === 'vip' && comfort < 55) stars = Math.min(stars, 2);
      if (violations > 0) stars = Math.min(stars, 2);
      if (level.type === 'fuel') coins += Math.round(Math.max(0, fuel) * 0.8);
      if (session.kind === 'daily' && !save.dailyDone[session.daily.date]) {
        coins += session.daily.mod.bonus; save.dailyDone[session.daily.date] = true; unlock('daily');
        reason += ' Daily bonus +' + session.daily.mod.bonus + ' coins.';
      }
      xpGain = 20 + stars * 25 + Math.round(coins / 10);
      save.coins += coins; save.xp += xpGain;
      save.stats.wins++;
      if (level.type === 'parking') save.stats.parkingWins++;
      if (level.type === 'drift') save.stats.driftWins++;
      if (session.kind === 'mission') {
        save.stars[level.id] = Math.max(save.stars[level.id] || 0, stars);
        save.unlocked = Math.max(save.unlocked, Math.min(C.LEVELS.length, level.id + 1));
      }
      const prevBest = save.bestTimes[level.id];
      const roundedTime = Math.round(elapsed * 10) / 10;
      if (session.kind === 'mission' && (!prevBest || roundedTime < prevBest)) { save.bestTimes[level.id] = roundedTime; bestNote = prevBest ? ' New best time!' : ''; }
      unlock('first-win');
      if (stars === 3) unlock('perfect');
      if (car.damage < 0.5) unlock('clean');
      if (save.stats.parkingWins >= 3) unlock('park-pro');
      if (save.stats.driftWins >= 2) unlock('drift-king');
      if (level.id === 24 && session.kind === 'mission') unlock('champion');
      checkMetaAchievements(); persist(); sfx.win();
      $('result-kicker').textContent = session.kind === 'daily' ? 'Daily challenge complete' : 'Mission complete';
      $('result-title').textContent = stars === 3 ? 'Perfect driving!' : stars === 2 ? 'Clean driving!' : 'Mission done';
    } else {
      sfx.fail();
      $('result-kicker').textContent = 'Mission failed';
      $('result-title').textContent = 'Not this time';
    }
    carArt('result-car-art', car.veh);
    $('result-detail').textContent = reason + bestNote + (violations ? ' Red-light violations: ' + violations + '.' : '');
    [...$('result-stars').children].forEach((el, i) => { el.className = i < stars ? 'on' : ''; });
    $('result-stars').style.display = isFree() ? 'none' : '';
    $('result-coins').textContent = '+' + coins;
    $('result-xp').textContent = '+' + xpGain;
    $('result-damage').textContent = Math.round(car.damage) + '%';
    $('result-time').textContent = isFree() ? fmtTime(elapsed) : Math.max(0, Math.ceil(timeLeft)) + 's left';
    $('result-ach').innerHTML = pendingAchievements.map(a =>
      '<div class="ach-line">Achievement: ' + a.name + ' — ' + a.desc + '</div>').join('');
    $('btn-next').style.display = success && !isFree() && session.kind === 'mission' && level.id < C.LEVELS.length ? '' : 'none';
    $('btn-retry').textContent = isTour() ? 'Tour again' : isFree() ? 'Roam again' : 'Retry mission';
    $('hud').classList.add('hidden');
    showScreen('result'); refreshWallets();
  }
  function fmtTime(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  /* ---------- particles ---------- */
  function spawnParticles(x, y, n, opts) {
    if (!save.settings.quality) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = (opts.spread || 40) * Math.random();
      particles.push({ x, y, vx: Math.cos(a) * sp + (opts.vx || 0), vy: Math.sin(a) * sp + (opts.vy || 0),
        life: opts.life || 0.7, maxLife: opts.life || 0.7, r: (opts.r || 4) * (0.6 + Math.random() * 0.8),
        col: opts.col, grow: opts.grow || 0 });
    }
    if (particles.length > 420) particles.splice(0, particles.length - 420);
  }

  /* ---------- update ---------- */
  function updateTour(dt) {
    const stopped = Math.abs(car.speed) < 6;
    const place = stopped && C.TOUR_PLACES.find(point => C.dist(car, point) < 55);
    session.charging = place?.kind === 'charger' && !input.gas && session.charge < 100 ? place : null;
    session.charge = C.batteryStep(session.charge, input, car.speed, dt, session.charging);
    if (!place) return;
    if (place.kind === 'landmark' && !save.discoveries.includes(place.id)) {
      save.discoveries.push(place.id);
      save.coins += C.TOUR_REWARD;
      session.tourCoins += C.TOUR_REWARD;
      persist(); sfx.checkpoint();
      toast(place.name + ' discovered · +' + C.TOUR_REWARD + ' coins', 2000);
    }
    if (place === session.waypoint && (place.kind === 'landmark' || session.charge >= 100)) {
      session.waypoint = null;
      if (place.kind === 'charger') toast('Charge complete. Choose your next stop on the map.', 2400);
    }
  }

  function update(dt) {
    // particles + skid always tick so menus/results stay alive
    for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.grow * dt; }
    particles = particles.filter(p => p.life > 0);
    skid.forEach(s => s.life -= dt); skid = skid.filter(s => s.life > 0);
    if (state !== 'playing') return;
    elapsed += dt;
    const signalTime = elapsed + 6;
    if (!isFree()) timeLeft -= dt;
    shake = Math.max(0, shake - dt * 26);

    // nitro
    const wantNitro = !isTour() && input.nitro && !input.brake && nitro > 1;
    if (wantNitro && !nitroWasOn && input.gas) { save.stats.nitroUses++; checkMetaAchievements(); }
    nitroWasOn = wantNitro;
    nitro = C.nitroStep(nitro, { nitro: wantNitro, gas: input.gas }, car, dt);
    const effInput = Object.assign({}, input, { nitro: wantNitro });
    if (isTour() && session.charge <= 0) effInput.gas = false;
    if (save.settings.steering !== 'wheel') effInput.steerAnalog = null;

    const steerScale = save.settings.steer / 100;
    const prevX = car.x, prevY = car.y, before = car.damage, previousSpeed = car.speed;
    C.stepCar(car, effInput, dt);
    if (steerScale !== 1) car.a += car.steer * (steerScale - 1) * 1.4 * dt * Math.sign(car.speed || 1) * C.clamp(Math.abs(car.speed) / 130, 0, 1);
    car.wheelSpin = (car.wheelSpin || 0) + car.speed * dt / 9;
    // Visually move the body over its axles as the suspension loads up.
    const pitch = C.clamp((car.speed - previousSpeed) / Math.max(dt, 0.001) / 180, -2.2, 2.2);
    const roll = -car.steer * C.clamp(Math.abs(car.speed) / 115, 0, 2.1);
    const damping = 1 - Math.exp(-dt * 10);
    car.pitch = C.lerp(car.pitch || 0, pitch, damping);
    car.roll = C.lerp(car.roll || 0, roll, damping);

    if (isFree()) {
      const moved = Math.hypot(car.x - prevX, car.y - prevY) / 8; // metres
      save.stats.roamMeters += moved;
      const earned = Math.floor((save.stats.roamMeters - session.roamStart) / 250) * 15;
      if (earned > session.roamCoins) { session.roamCoins = earned; toast('+' + earned + ' roam coins', 900); }
      if (Math.floor(elapsed) % 5 === 0) checkMetaAchievements();
    }

    const solids = [];
    for (const b of blocks) if (!b.park && Math.abs(b.x + b.w / 2 - car.x) < 560 && Math.abs(b.y + b.h / 2 - car.y) < 560) solids.push(b);
    for (const t of traffic) if (C.dist(t, car) < 130) solids.push({ x: t.x - 17, y: t.y - 17, w: 34, h: 34 });
    const hits = C.collide(car, solids);
    if (hits > 0 && car.damage > before) {
      sfx.crash(); shake = Math.min(14, 4 + (car.damage - before));
      spawnParticles(car.x, car.y, 16, { col: '255,190,80', spread: 130, life: 0.45, r: 3 });
      toast('Crash! Damage ' + Math.round(car.damage) + '%', 1100);
    }
    for (const cone of cones) {
      if (!cone.hit && C.dist(cone, car) < 26) {
        cone.hit = true; cone.flyA = car.a; cone.fly = 1;
        car.damage = C.clamp(car.damage + 2.5 / car.veh.armour, 0, 100);
        car.speed *= 0.82; beep(220, 0.12, 'square', 0.09); toast('Cone down!', 800);
      }
      if (cone.fly > 0) { cone.x += Math.cos(cone.flyA) * 260 * cone.fly * dt; cone.y += Math.sin(cone.flyA) * 260 * cone.fly * dt; cone.fly -= dt * 2.2; }
    }
    C.stepTraffic(traffic, dt, car, signalTime);
    if (isTour()) updateTour(dt);
    else if (isFree() && session.waypoint && C.inZone(car, session.waypoint, 55)) {
      toast('Arrived at ' + session.waypoint.name, 1400);
      session.waypoint = null;
    }

    if (!isFree() && C.crossedRedLight({ x: prevX, y: prevY }, car, signalTime)) {
      violations++; timeLeft -= 3; sfx.redlight();
      toast('Red light! −3s', 1400);
    }

    // skid, smoke, spray, nitro flame
    const rearX = car.x - Math.cos(car.a) * 20, rearY = car.y - Math.sin(car.a) * 20;
    if (Math.abs(car.drift) > 0.08 && Math.abs(car.speed) > 90) {
      skid.push({ x: rearX, y: rearY, life: 3.2 });
      if (skid.length > 320) skid.shift();
      spawnParticles(rearX, rearY, 2, { col: '230,235,240', spread: 26, life: 0.8, r: 6, grow: 9 });
    }
    if (wantNitro && input.gas && car.speed > 60)
      spawnParticles(rearX, rearY, 3, { col: '96,190,255', spread: 18, life: 0.32, r: 6, vx: -Math.cos(car.a) * 190, vy: -Math.sin(car.a) * 190 });
    if (envWeather() === 'rain' && Math.abs(car.speed) > 110)
      spawnParticles(rearX, rearY, 2, { col: '190,215,240', spread: 55, life: 0.5, r: 4, grow: 6 });
    if (car.damage > 55 && Math.random() < dt * 14)
      spawnParticles(car.x + Math.cos(car.a) * 18, car.y + Math.sin(car.a) * 18, 1, { col: '70,75,82', spread: 14, life: 1.1, r: 5, grow: 11 });

    // mode logic
    if (!isFree()) {
      if (level.type === 'drift') driftScore += C.driftEarned(car, input, dt);
      if (level.type === 'fuel') {
        fuel -= C.fuelBurn(input, car.speed, dt) * (wantNitro ? 1.8 : 1);
        if (fuel <= 0 && Math.abs(car.speed) < 6) return endMission(false, 'Out of fuel. Gentle throttle and early coasting keep the tank alive.');
        fuel = Math.max(0, fuel);
      }
      if (level.type === 'vip') {
        comfort = C.comfortStep(comfort, car, input, dt, hits > 0);
        if (comfort <= 0) return endMission(false, 'Your passenger had enough. Brake earlier, turn gently, no handbrake.');
      }
      const target = targetPoint();
      if (level.type === 'parking') {
        if (C.parkQuality(car, level.bay).ok) return endMission(true, 'Parked clean and straight. The examiner approves.');
      } else if (target && C.inZone(car, target, 62)) {
        checkpointIdx++; sfx.checkpoint();
        spawnParticles(target.x, target.y, 26, { col: '255,210,63', spread: 150, life: 0.7, r: 4 });
        if (checkpointIdx >= level.checkpoints.length) {
          if (level.type === 'drift' && driftScore < level.driftTarget) {
            checkpointIdx = level.checkpoints.length - 1;
            toast('Drift meter not full yet — keep sliding!', 1600);
          } else {
            return endMission(true, level.type === 'fuel' ? 'Made it with ' + Math.round(fuel) + '% fuel left. Eco champion.' :
              level.type === 'vip' ? 'Passenger delivered at ' + Math.round(comfort) + '% comfort.' :
              level.type === 'drift' ? 'Drift meter filled with style.' :
              level.type === 'delivery' ? 'Every parcel delivered on time.' :
              level.type === 'slalom' ? 'Slalom threaded clean.' : 'All checkpoints cleared.');
          }
        } else toast('Checkpoint ' + checkpointIdx + '/' + level.checkpoints.length, 1100);
      }
      if (car.damage >= 100) return endMission(false, 'The car is wrecked. Slow down near traffic and corners.');
      if (timeLeft <= 0) return endMission(false, 'Out of time. Retry — you know the route now.');
    } else if (car.damage >= 100) {
      car.damage = 55; car.speed = 0; toast('Repaired at the roadside (damage 55%)', 1600);
    }

    // camera: look-ahead + speed zoom + shake handled in draw
    const look = 0.55;
    cam.x = C.lerp(cam.x, car.x + Math.cos(car.a) * car.speed * look * 0.35, C.clamp(dt * 3.2, 0, 1));
    cam.y = C.lerp(cam.y, car.y + Math.sin(car.a) * car.speed * look * 0.35, C.clamp(dt * 3.2, 0, 1));
    const speedZoom = reducedMotion.matches ? 1 : 1 - C.clamp(Math.abs(car.speed) / 1400, 0, 0.22);
    cam.zoom = C.lerp(cam.zoom, cam.baseZoom * speedZoom, C.clamp(dt * 2.4, 0, 1));
    if (engineOsc && save.settings.sound) {
      const speed = Math.abs(car.speed), electric = car.veh.id === 'ev';
      engineOsc.frequency.value = electric ? 100 + speed * 1.4 : 52 + speed * 0.42 + (input.gas ? 16 : 0) + (wantNitro ? 34 : 0);
      engineGain.gain.value = electric ? Math.min(0.018, speed / 16000) : 0.028 + speed / 9000;
      if (roadGain) roadGain.gain.value = Math.min(0.075, Math.abs(car.speed) / 5200) * (envWeather() === 'rain' ? 1.5 : 1);
    }
    updateHud(targetPoint());
  }

  function updateHud(target) {
    route = target ? C.roadRoute(car, target) : null;
    $('hud-time').textContent = isFree() ? fmtTime(elapsed) : fmtTime(timeLeft);
    $('hud-time').className = !isFree() && timeLeft < 12 ? 'low' : '';
    $('hud-objective').textContent = objectiveText();
    const kmh = Math.round(Math.abs(car.speed) * 0.36);
    $('hud-speed').textContent = kmh;
    const needle = $('dial-needle');
    if (needle) needle.style.transform = 'rotate(' + (-120 + C.clamp(kmh, 0, 200) / 200 * 240) + 'deg)';
    $('hud-damage').style.width = car.damage + '%';
    $('hud-nitro').style.width = nitro + '%';
    document.querySelector('.nitro-wrap').classList.toggle('full', nitro > 92);
    const gear = $('hud-gear');
    if (gear.textContent !== car.gear) {
      gear.textContent = car.gear;
      gear.classList.toggle('reverse', car.gear === 'R');
      gear.setAttribute('aria-label', car.gear === 'R' ? 'Reverse gear. Switch to drive' : 'Drive gear. Switch to reverse');
    }
    $('touch-gear').textContent = car.gear === 'D' ? 'R' : 'D';
    let pct = 0, label = '';
    if (isTour()) {
      pct = session.charge;
      label = (session.charging ? 'Charging ' : 'Battery ') + Math.ceil(session.charge) + '% · ' + save.discoveries.length + '/3 landmarks';
    } else if (isFree()) { pct = C.clamp((save.stats.roamMeters - session.roamStart) / 20, 0, 100); label = 'Roamed ' + Math.round(save.stats.roamMeters - session.roamStart) + ' m · +' + session.roamCoins + ' coins banked on exit'; }
    else if (level.type === 'drift') { pct = C.clamp(driftScore / level.driftTarget * 100, 0, 100); label = 'Drift ' + driftScore.toFixed(1) + ' / ' + level.driftTarget + 's'; }
    else if (level.type === 'fuel') { pct = fuel; label = 'Fuel ' + Math.round(fuel) + '%'; }
    else if (level.type === 'vip') { pct = comfort; label = 'Passenger comfort ' + Math.round(comfort) + '%'; }
    else if (level.type === 'parking') {
      const q = C.parkQuality(car, level.bay);
      pct = C.clamp(100 - q.dist / 4, 0, 100);
      label = q.dist >= 60 ? Math.round(q.dist / 8) + ' m to the bay' : q.align >= 0.38 ? 'Straighten the car' : !q.inside ? 'Fit the whole car inside' : 'Stop fully';
    }
    else if (level.checkpoints) { pct = checkpointIdx / level.checkpoints.length * 100; label = (level.type === 'delivery' ? 'Drop-off ' : 'Checkpoint ') + Math.min(checkpointIdx + 1, level.checkpoints.length) + ' / ' + level.checkpoints.length; }
    $('hud-meter').style.width = pct + '%';
    $('hud-meter-label').textContent = label;
    const arrow = $('guide-arrow');
    if (route) {
      arrow.style.display = '';
      const next = route.points.find(p => C.dist(car, p) > 28) || target;
      const ang = Math.atan2(next.y - car.y, next.x - car.x) - car.a;
      arrow.querySelector('svg').style.transform = 'rotate(' + (ang * 180 / Math.PI + 90) + 'deg)';
      $('guide-dist').textContent = Math.round(route.distance / 8) + ' m';
    } else arrow.style.display = 'none';
  }

  /* ---------- drawing ---------- */
  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2); g.beginPath();
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const r = C.clamp(((n >> 16) & 255) * f, 0, 255), g = C.clamp(((n >> 8) & 255) * f, 0, 255), b = C.clamp((n & 255) * f, 0, 255);
    return 'rgb(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ')';
  }
  /* Detailed top-down car. opts: {steer, spin, brake, reverse, indicator, night, player, truck} */
  // Glass start and length, roof depth, nose/tail taper and axle positions
  // are fractions so the same silhouettes scale up for the garage preview.
  const bodyProfiles = {
    hatch: { glass: [-0.32, 0.63, 0.36], taper: [0.14, 0.08], axles: [-0.29, 0.32] },
    sedan: { glass: [-0.29, 0.52, 0.30], taper: [0.12, 0.12], axles: [-0.29, 0.28] },
    coupe: { glass: [-0.21, 0.49, 0.24], taper: [0.16, 0.13], axles: [-0.30, 0.31] },
    truck: { glass: [-0.36, 0.43, 0.31], taper: [0.06, 0.03], axles: [-0.30, 0.30] },
    ev: { glass: [-0.34, 0.63, 0.36], taper: [0.18, 0.16], axles: [-0.31, 0.31] },
    gt: { glass: [-0.22, 0.43, 0.23], taper: [0.21, 0.10], axles: [-0.31, 0.30] },
  };

  function paintedVehicle(model, paint) {
    const source = vehicleImages.get(model);
    if (!source?.naturalWidth) return null;
    const cacheKey = model + paint;
    if (paintCache.has(cacheKey)) return paintCache.get(cacheKey);
    const image = document.createElement('canvas');
    image.width = source.naturalWidth; image.height = source.naturalHeight;
    const g = image.getContext('2d', { willReadFrequently: true });
    g.drawImage(source, 0, 0);
    const pixels = g.getImageData(0, 0, image.width, image.height);
    const rgb = paint.slice(1).match(/../g).map(channel => parseInt(channel, 16));
    const rgba = pixels.data;
    for (let i = 0; i < rgba.length; i += 4) {
      if (rgba[i + 3] === 0) continue;
      const r = rgba[i], green = rgba[i + 1], b = rgba[i + 2];
      const light = r * 0.21 + green * 0.72 + b * 0.07;
      // Blue studio paint supplies the mask. Preserve dark glass, red lamps
      // and white reflections while carrying the source shading into the paint.
      const mask = C.clamp((b - r - 4) / 20, 0, 1) * C.clamp((light - 18) / 31, 0, 1);
      const shade = C.clamp(light / 93, 0, 1);
      const highlight = C.clamp((light - 93) / 190, 0, 0.72);
      for (let channel = 0; channel < 3; channel++) {
        const lit = C.lerp(rgb[channel] * shade, 255, highlight);
        rgba[i + channel] = C.lerp(rgba[i + channel], lit, mask);
      }
    }
    g.putImageData(pixels, 0, 0);
    paintCache.set(cacheKey, image);
    return image;
  }

  function drawPaintedBody(g, image, w, h, opts) {
    const width = w * 1.115;
    g.drawImage(image, -width / 2, -h / 2, width, h);
    if (opts.brake || opts.night || opts.reverse) {
      const glow = (x, y, rgb, radius) => {
        const light = g.createRadialGradient(x, y, 0, x, y, radius);
        light.addColorStop(0, 'rgba(' + rgb + ',.8)');
        light.addColorStop(0.32, 'rgba(' + rgb + ',.38)');
        light.addColorStop(1, 'rgba(' + rgb + ',0)');
        g.fillStyle = light; g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      };
      for (const side of [-1, 1]) {
        if (opts.night) glow(side * w * 0.32, -h * 0.40, '228,242,255', 8);
        if (opts.brake) glow(side * w * 0.33, h * 0.40, '255,45,45', 9);
        if (opts.reverse) glow(side * w * 0.16, h * 0.43, '235,246,255', 5);
      }
    }
  }

  function drawCarShape(g, x, y, a, w, h, body, accent, opts) {
    opts = opts || {};
    g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2);
    const profile = bodyProfiles[opts.model] || bodyProfiles.sedan;
    const [glassStart, glassLength, roofDepth] = profile.glass;
    const [nose, tail] = profile.taper.map(value => value * w);
    const halfW = w / 2, halfH = h / 2;
    const sprite = opts.model ? paintedVehicle(opts.model, body) : null;
    const outline = () => {
      g.beginPath(); g.moveTo(-halfW + nose, -halfH);
      g.lineTo(halfW - nose, -halfH); g.quadraticCurveTo(halfW, -halfH, halfW, -halfH + 12);
      g.lineTo(halfW, halfH - 10); g.quadraticCurveTo(halfW, halfH, halfW - tail, halfH);
      g.lineTo(-halfW + tail, halfH); g.quadraticCurveTo(-halfW, halfH, -halfW, halfH - 10);
      g.lineTo(-halfW, -halfH + 12); g.quadraticCurveTo(-halfW, -halfH, -halfW + nose, -halfH);
      g.closePath();
    };
    const night = opts.night;
    if (night) { // headlight cones (drawn under body, ahead = -y)
      const grad = g.createLinearGradient(0, -h / 2, 0, -h / 2 - 190);
      grad.addColorStop(0, 'rgba(255,240,180,.34)'); grad.addColorStop(1, 'rgba(255,240,180,0)');
      g.fillStyle = grad;
      for (const sx of [-w / 2 + 6, w / 2 - 6]) {
        g.beginPath(); g.moveTo(sx, -h / 2); g.lineTo(sx - 34, -h / 2 - 190); g.lineTo(sx + 34, -h / 2 - 190); g.closePath(); g.fill();
      }
    }
    if (sprite) {
      g.save(); g.translate(2, 3);
      g.scale(w * 0.65, h * 0.61);
      const shadow = g.createRadialGradient(0, 0, 0.46, 0, 0, 1);
      shadow.addColorStop(0, 'rgba(5,8,14,.7)'); shadow.addColorStop(1, 'rgba(5,8,14,0)');
      g.fillStyle = shadow; g.fillRect(-1, -1, 2, 2); g.restore();
    } else if (save.settings.quality) { g.fillStyle = 'rgba(0,0,0,.30)'; roundRect(g, -w / 2 + 4, -h / 2 + 6, w, h, 10); g.fill(); }
    // wheels (front pair steers, all spin)
    const wheel = (wx, wy, steer) => {
      g.save(); g.translate(wx, wy); g.rotate(steer || 0);
      g.fillStyle = '#101216'; roundRect(g, -4, -8, 8, 16, 3.5); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
      const s = (opts.spin || 0) % (Math.PI * 2);
      g.beginPath(); g.moveTo(Math.cos(s) * 3, Math.sin(s) * 5); g.lineTo(-Math.cos(s) * 3, -Math.sin(s) * 5); g.stroke();
      g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(0, 0, 2.2, 0, 7); g.fill();
      g.restore();
    };
    const steerA = (opts.steer || 0) * 0.42;
    const axleWidth = sprite ? halfW - 2 : halfW;
    wheel(-axleWidth, h * profile.axles[0], steerA); wheel(axleWidth, h * profile.axles[0], steerA);
    wheel(-axleWidth, h * profile.axles[1], 0); wheel(axleWidth, h * profile.axles[1], 0);
    g.translate(opts.roll || 0, opts.pitch || 0);
    if (sprite) {
      drawPaintedBody(g, sprite, w, h, opts);
      g.restore();
      return;
    }
    // body with gradient shading
    const bg = g.createLinearGradient(-w / 2, 0, w / 2, 0);
    bg.addColorStop(0, shade(body, 0.72)); bg.addColorStop(0.32, shade(body, 1.14));
    bg.addColorStop(0.55, body); bg.addColorStop(1, shade(body, 0.66));
    g.fillStyle = bg; outline(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.13)'; roundRect(g, -halfW + 5, -halfH + 5, w - 10, h * (0.39 + glassStart), 4); g.fill();
    if (opts.model === 'gt') { g.fillStyle = accent; g.fillRect(-1.5, -halfH + 4, 3, h - 8); }
    // cabin / glasshouse
    const glass = g.createLinearGradient(0, -h * 0.36, 0, h * 0.3);
    glass.addColorStop(0, night ? '#2b4a68' : '#7fb2d9'); glass.addColorStop(0.5, '#182b3d'); glass.addColorStop(1, '#223d55');
    const glassY = h * glassStart;
    g.fillStyle = glass; roundRect(g, -halfW + 4, glassY, w - 8, h * glassLength, 6); g.fill();
    g.fillStyle = opts.model === 'ev' ? '#26394b' : shade(body, 0.92);
    roundRect(g, -halfW + 6, glassY + h * 0.13, w - 12, h * roofDepth, 4); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; roundRect(g, -halfW + 7, glassY + 2, w * 0.40, 4, 2); g.fill();
    if (opts.model === 'truck') {
      g.fillStyle = '#22282e'; roundRect(g, -halfW + 4, h * 0.12, w - 8, h * 0.31, 2); g.fill();
      g.fillStyle = '#444c55';
      for (let rail = -halfW + 8; rail < halfW - 5; rail += 5) g.fillRect(rail, h * 0.15, 1, h * 0.24);
    }
    const sheen = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,.20)'); sheen.addColorStop(0.38, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.72, 'rgba(0,0,0,.14)'); sheen.addColorStop(1, 'rgba(255,255,255,.08)');
    g.fillStyle = sheen; outline(); g.fill();
    // door seams, handles, shark-fin antenna, DRL strip (v3 detail)
    g.strokeStyle = 'rgba(5,12,22,.35)'; g.lineWidth = 1.3;
    for (const dy of [-h * 0.05, h * 0.22]) { g.beginPath(); g.moveTo(-w / 2 + 2, dy); g.lineTo(-w / 2 + 7, dy); g.moveTo(w / 2 - 7, dy); g.lineTo(w / 2 - 2, dy); g.stroke(); }
    g.fillStyle = shade(body, 0.7); g.beginPath(); g.moveTo(-3, h * 0.2); g.lineTo(3, h * 0.2); g.lineTo(0, h * 0.3); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(125,211,252,.9)'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(-w / 2 + 3, -h / 2 + 7); g.lineTo(-w / 2 + 11, -h / 2 + 7); g.moveTo(w / 2 - 11, -h / 2 + 7); g.lineTo(w / 2 - 3, -h / 2 + 7); g.stroke();
    // mirrors
    g.fillStyle = shade(body, 0.8);
    roundRect(g, -w / 2 - 4, -h * 0.3, 5, 8, 2); g.fill(); roundRect(g, w / 2 - 1, -h * 0.3, 5, 8, 2); g.fill();
    // grille + lights
    g.fillStyle = opts.model === 'ev' ? shade(body, 0.82) : '#111827';
    roundRect(g, -halfW + 8, -halfH + 2, w - 16, 4, 2); g.fill();
    const headGlow = night ? '#fff3b0' : '#fff7c2';
    g.fillStyle = headGlow;
    roundRect(g, -w / 2 + 3, -h / 2 + 1, 8, 4.5, 2); g.fill(); roundRect(g, w / 2 - 11, -h / 2 + 1, 8, 4.5, 2); g.fill();
    if (night) { g.fillStyle = 'rgba(255,243,176,.5)'; g.beginPath(); g.arc(-w / 2 + 7, -h / 2 + 3, 9, 0, 7); g.arc(w / 2 - 7, -h / 2 + 3, 9, 0, 7); g.fill(); }
    g.fillStyle = opts.brake ? '#ff2d2d' : '#c73e3e';
    if (opts.brake) { g.shadowColor = '#ff2d2d'; g.shadowBlur = 13; }
    roundRect(g, -w / 2 + 3, h / 2 - 5.5, 8, 4.5, 2); g.fill(); roundRect(g, w / 2 - 11, h / 2 - 5.5, 8, 4.5, 2); g.fill();
    g.shadowBlur = 0;
    if (opts.reverse) { g.fillStyle = '#ffffff'; g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillRect(-4, h / 2 - 5, 8, 4); g.shadowBlur = 0; }
    if (opts.indicator && Math.floor(performance.now() / 380) % 2 === 0) {
      g.fillStyle = '#ffb020'; g.shadowColor = '#ffb020'; g.shadowBlur = 9;
      const ix = opts.indicator < 0 ? -w / 2 + 1 : w / 2 - 6;
      g.fillRect(ix, -h / 2 + 6, 5, 5); g.fillRect(ix, h / 2 - 11, 5, 5); g.shadowBlur = 0;
    }
    // spoiler for sporty cars
    if (opts.model === 'gt' || opts.model === 'coupe') {
      const wing = opts.model === 'gt' ? halfW + 1 : halfW - 3;
      g.fillStyle = '#111827'; roundRect(g, -wing, halfH - 9, wing * 2, 4, 2); g.fill();
    }
    if (opts.player) {
      // Small locator dots keep the player visible without outlining the body.
      g.fillStyle = '#ffd23f'; g.fillRect(-halfW - 9, -1, 3, 3); g.fillRect(halfW + 6, -1, 3, 3);
    }
    g.restore();
  }
  const playerOpts = () => ({
    steer: car.steer, spin: car.wheelSpin || 0, brake: input.brake, reverse: car.gear === 'R',
    indicator: Math.abs(car.steer) > 0.35 ? Math.sign(car.steer) : 0,
    night: envTime() !== 'day', player: true, model: car.veh.id,
    roll: reducedMotion.matches ? 0 : car.roll,
    pitch: reducedMotion.matches ? 0 : car.pitch,
  });

  function drawTrafficLight(x, y, nowSec) {
    // one signal head per junction showing NS state; EW head offset
    const draw = (hx, hy, axis) => {
      const st = C.trafficLightState(nowSec, axis);
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(hx + 2, hy + 3, 11, 0, 7); ctx.fill();
      ctx.fillStyle = '#1c2733'; roundRect(ctx, hx - 8, hy - 20, 16, 40, 5); ctx.fill();
      const cols = [['red', '#ff4040', -12], ['amber', '#ffb020', 0], ['green', '#2ee66b', 12]];
      for (const [name, col, dy] of cols) {
        ctx.fillStyle = st === name ? col : 'rgba(255,255,255,.14)';
        if (st === name) { ctx.shadowColor = col; ctx.shadowBlur = 11; }
        ctx.beginPath(); ctx.arc(hx, hy + dy, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      }
    };
    draw(x - C.ROAD_W / 2 - 16, y - C.ROAD_W / 2 - 16, 'ns');
    draw(x + C.ROAD_W / 2 + 16, y + C.ROAD_W / 2 + 16, 'ew');
  }

  function drawWorld(now) {
    const nowSec = state === 'menu' ? now / 1000 : elapsed + 6;
    const time = envTime(), weather = envWeather();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const inGame = car && state !== 'menu';
    const focus = inGame ? cam : { x: C.WORLD.w / 2 + Math.sin(now / 9000) * 420, y: C.WORLD.h / 2 + Math.cos(now / 11000) * 260 };
    const zoom = (state === 'menu' ? 0.62 : cam.zoom) * (Math.min(W, H) < 560 ? 0.78 : 1);
    const grass = time === 'night' ? '#2e4a33' : time === 'dusk' ? '#6d8a52' : '#79a86b';
    ctx.fillStyle = grass; ctx.fillRect(0, 0, W, H);
    ctx.save();
    const cameraShake = reducedMotion.matches ? 0 : shake;
    const shX = cameraShake ? (Math.random() - 0.5) * cameraShake : 0, shY = cameraShake ? (Math.random() - 0.5) * cameraShake : 0;
    ctx.translate(W / 2 + shX, H / 2 + shY); ctx.scale(zoom, zoom); ctx.translate(-focus.x, -focus.y);
    const view = { x: focus.x - W / zoom / 2 - 90, y: focus.y - H / zoom / 2 - 90, w: W / zoom + 180, h: H / zoom + 180 };
    const visible = (x, y, w, h) => x + w > view.x && y + h > view.y && x < view.x + view.w && y < view.y + view.h;

    // blocks / parks / buildings
    blocks.forEach((b, bi) => {
      if (!visible(b.x, b.y, b.w, b.h)) return;
      const d = decor[bi];
      if (b.park) {
        ctx.fillStyle = time === 'night' ? '#33573a' : '#5d9c52'; roundRect(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.32)'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(b.x + 10, b.y + b.h / 2); ctx.quadraticCurveTo(b.x + b.w / 2, b.y + b.h / 2 - 40, b.x + b.w - 10, b.y + b.h / 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(b.x + b.w / 2, b.y + 10); ctx.lineTo(b.x + b.w / 2, b.y + b.h - 10); ctx.stroke();
        for (const t of d.trees) {
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(t.x + 5, t.y + 6, t.r, 0, 7); ctx.fill();
          ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.arc(t.x, t.y, 3.5, 0, 7); ctx.fill();
          const g1 = ctx.createRadialGradient(t.x - 4, t.y - 4, 2, t.x, t.y, t.r);
          g1.addColorStop(0, t.tone > 0.5 ? '#5da653' : '#4c9150'); g1.addColorStop(1, time === 'night' ? '#22402a' : '#2f6630');
          ctx.fillStyle = g1; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.10)';
          for (const [ox, oy, rr] of [[-0.35,-0.3,0.45],[0.3,-0.15,0.38],[0.05,0.35,0.42]]) {
            ctx.beginPath(); ctx.arc(t.x + ox * t.r, t.y + oy * t.r, t.r * rr, 0, 7); ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = time === 'night' ? '#5c5a52' : '#cbbfa8'; roundRect(ctx, b.x - 7, b.y - 7, b.w + 14, b.h + 14, 14); ctx.fill(); // sidewalk
        ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 2; roundRect(ctx, b.x - 7, b.y - 7, b.w + 14, b.h + 14, 14); ctx.stroke();
        for (const r of d.roofs) {
          if (save.settings.quality) { ctx.fillStyle = 'rgba(20,35,50,.32)'; roundRect(ctx, r.x + 8, r.y + 10, r.w, r.h, 8); ctx.fill(); }
          ctx.fillStyle = buildingTints[r.tint]; roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
          ctx.fillStyle = roofTints[r.tint]; roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 6); ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 2; roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 6); ctx.stroke();
          ctx.fillStyle = 'rgba(0,0,0,.20)'; ctx.fillRect(r.x + 8, r.y + r.h - 14, r.w - 16, 6); // facade shadow line
          ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, 4);
          for (const win of r.wins) {
            ctx.fillStyle = 'rgba(20,30,42,.55)'; ctx.fillRect(win.x - 1, win.y - 1, 12, 9);
            ctx.fillStyle = time === 'day' ? 'rgba(190,220,240,.78)' : win.lit ? 'rgba(255,214,120,.95)' : 'rgba(30,45,60,.55)';
            ctx.fillRect(win.x, win.y, 10, 7);
            ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(win.x, win.y, 10, 2);
          }
          ctx.fillStyle = 'rgba(0,0,0,.22)'; roundRect(ctx, r.ac.x, r.ac.y, 22, 16, 3); ctx.fill(); // rooftop unit
          ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(r.ac.x + 11, r.ac.y + 8, 5, 0, 7); ctx.fill();
        }
        if (d.sign) {
          const r = d.sign.roof, sw = Math.min(r.w - 16, d.sign.name.length * 15 + 22);
          ctx.fillStyle = d.sign.col; roundRect(ctx, r.x + 8, r.y + r.h - 30, sw, 22, 5); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '900 14px system-ui'; ctx.textAlign = 'left';
          ctx.fillText(d.sign.name, r.x + 17, r.y + r.h - 14);
          ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(r.x + 8, r.y + r.h - 8, sw, 4); // awning shadow
        }
      }
    });

    // roads
    const asphalt = weather === 'rain' ? (time === 'night' ? '#232a33' : '#333c47') : (time === 'night' ? '#2b333e' : '#3d4652');
    ctx.fillStyle = asphalt;
    for (const x of C.ROADS_X) ctx.fillRect(x - C.ROAD_W / 2, 0, C.ROAD_W, C.WORLD.h);
    for (const y of C.ROADS_Y) ctx.fillRect(0, y - C.ROAD_W / 2, C.WORLD.w, C.ROAD_W);
    if (window.Realism && save.settings.quality) { // procedural asphalt grain/cracks/patches (v4)
      const pat = window.Realism.asphaltPattern(ctx, weather === 'rain');
      if (pat) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = pat;
        for (const x of C.ROADS_X) ctx.fillRect(x - C.ROAD_W / 2, 0, C.ROAD_W, C.WORLD.h);
        for (const y of C.ROADS_Y) ctx.fillRect(0, y - C.ROAD_W / 2, C.WORLD.w, C.ROAD_W);
        ctx.restore(); }
    }
    if (weather === 'rain') { // wet shine
      ctx.fillStyle = 'rgba(170,205,240,.10)';
      for (const x of C.ROADS_X) ctx.fillRect(x - C.ROAD_W / 2 + 12, 0, 26, C.WORLD.h);
      for (const y of C.ROADS_Y) ctx.fillRect(0, y - C.ROAD_W / 2 + 12, C.WORLD.w, 26);
    }
    // edge lines + lane dashes
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    for (const x of C.ROADS_X) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * (C.ROAD_W / 2 - 6), 0); ctx.lineTo(x + s * (C.ROAD_W / 2 - 6), C.WORLD.h); ctx.stroke(); }
    for (const y of C.ROADS_Y) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, y + s * (C.ROAD_W / 2 - 6)); ctx.lineTo(C.WORLD.w, y + s * (C.ROAD_W / 2 - 6)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,230,150,.85)'; ctx.lineWidth = 4; ctx.setLineDash([26, 30]);
    for (const x of C.ROADS_X) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, C.WORLD.h); ctx.stroke(); }
    for (const y of C.ROADS_Y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(C.WORLD.w, y); ctx.stroke(); }
    ctx.setLineDash([]);
    // crossings + stop lines + traffic lights
    for (const x of C.ROADS_X) for (const y of C.ROADS_Y) {
      if (!visible(x - 110, y - 110, 220, 220)) continue;
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(x + i * 26 - 8, y - C.ROAD_W / 2 - 28, 16, 18);
        ctx.fillRect(x + i * 26 - 8, y + C.ROAD_W / 2 + 10, 16, 18);
        ctx.fillRect(x - C.ROAD_W / 2 - 28, y + i * 26 - 8, 18, 16);
        ctx.fillRect(x + C.ROAD_W / 2 + 10, y + i * 26 - 8, 18, 16);
      }
      drawTrafficLight(x, y, nowSec);
    }
    // street lamps
    for (const l of lamps) {
      if (!visible(l.x - 30, l.y - 30, 60, 60)) continue;
      ctx.fillStyle = '#2b3542'; ctx.beginPath(); ctx.arc(l.x, l.y, 4, 0, 7); ctx.fill();
      if (time !== 'day') {
        const lg = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, 64);
        lg.addColorStop(0, 'rgba(255,214,120,.5)'); lg.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(l.x, l.y, 64, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffd678'; ctx.beginPath(); ctx.arc(l.x, l.y, 5, 0, 7); ctx.fill();
      }
    }
    // skid marks
    for (const s of skid) {
      ctx.fillStyle = 'rgba(15,18,22,' + Math.min(0.55, s.life / 4) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, 5.5, 0, 7); ctx.fill();
    }

    if (inGame && isFree()) {
      for (const place of C.TOUR_PLACES) {
        if (place.kind === 'charger' && !isTour()) continue;
        if (!visible(place.x - 100, place.y - 100, 200, 200)) continue;
        const selected = place === session.waypoint;
        const color = place.kind === 'charger' ? '#7dd3fc' : '#ffd28c';
        ctx.beginPath(); ctx.arc(place.x, place.y, 52, 0, Math.PI * 2);
        ctx.strokeStyle = color; ctx.lineWidth = selected ? 4 : 2; ctx.stroke();
        if (selected) drawBeacon(place.x, place.y, now, color);
        ctx.textAlign = 'center'; ctx.font = '700 16px system-ui';
        const label = place.name + (place.kind === 'charger' ? ' · Charge' : '');
        const width = ctx.measureText(label).width;
        ctx.fillStyle = '#121a23'; ctx.fillRect(place.x - width / 2 - 8, place.y + 57, width + 16, 24);
        ctx.fillStyle = color; ctx.fillText(label, place.x, place.y + 74);
      }
    }
    if (level && state !== 'menu') {
      const pulse = 1 + Math.sin(now / 280) * 0.08;
      if (level.type === 'parking' && !isFree()) {
        ctx.save(); ctx.translate(level.bay.x, level.bay.y); ctx.rotate(level.bay.a + Math.PI / 2);
        const q = car ? C.parkQuality(car, level.bay) : null;
        const good = q && q.inside && q.align < 0.38;
        const { w, h } = C.PARKING_BAY;
        roundRect(ctx, -w / 2, -h / 2, w, h, 5);
        ctx.fillStyle = good ? 'rgba(34,197,94,.38)' : 'rgba(25,181,166,.30)'; ctx.fill();
        ctx.strokeStyle = good ? '#22c55e' : '#19b5a6'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff'; ctx.font = '900 44px system-ui'; ctx.textAlign = 'center'; ctx.fillText('P', 0, 16);
        ctx.restore();
        drawBeacon(level.bay.x, level.bay.y, now, '#19b5a6');
      } else if (level.checkpoints && !isFree()) {
        level.checkpoints.forEach((cp, i) => {
          if (i < checkpointIdx) return;
          const active = i === checkpointIdx;
          if (active) drawBeacon(cp.x, cp.y, now, '#ffd23f');
          ctx.strokeStyle = active ? '#ffd23f' : 'rgba(255,255,255,.45)';
          ctx.lineWidth = active ? 7 : 4;
          ctx.beginPath(); ctx.arc(cp.x, cp.y, (active ? 56 * pulse : 44), 0, 7); ctx.stroke();
          ctx.fillStyle = active ? 'rgba(255,210,63,.20)' : 'rgba(255,255,255,.08)';
          ctx.beginPath(); ctx.arc(cp.x, cp.y, active ? 56 * pulse : 44, 0, 7); ctx.fill();
          // rotating dashes on active ring
          if (active) {
            ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; ctx.setLineDash([14, 18]);
            ctx.lineDashOffset = -now / 24;
            ctx.beginPath(); ctx.arc(cp.x, cp.y, 66 * pulse, 0, 7); ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.fillStyle = active ? '#0b1e33' : '#fff'; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(String(i + 1), cp.x, cp.y + 11);
        });
      }
      for (const cone of cones) {
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(cone.x + 3, cone.y + 4, 9, 0, 7); ctx.fill();
        ctx.save(); ctx.translate(cone.x, cone.y); if (cone.hit) ctx.rotate(1.25);
        ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(-9, 9); ctx.lineTo(9, 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(-5, -2, 10, 4);
        ctx.fillStyle = '#c2410c'; ctx.fillRect(-10, 8, 20, 4);
        ctx.restore();
      }
    }
    // traffic + player
    const night = time !== 'day';
    for (const t of traffic) drawCarShape(ctx, t.x, t.y, t.a, 32, 56, t.color, '#e8eef4', { night, spin: now / 90, brake: t.braking });
    if (inGame && car) drawCarShape(ctx, car.x, car.y, car.a, car.veh.w, car.veh.h, save.paint || car.veh.color, car.veh.accent, playerOpts());
    // particles
    for (const p of particles) {
      ctx.fillStyle = 'rgba(' + p.col + ',' + (0.55 * p.life / p.maxLife) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    ctx.restore();

    // atmosphere overlays (screen space)
    if (time === 'dusk') { ctx.fillStyle = 'rgba(255,140,60,.16)'; ctx.fillRect(0, 0, W, H); }
    if (time === 'night') {
      ctx.fillStyle = 'rgba(6,14,34,.42)'; ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,6,18,.55)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    }
    if (weather === 'rain') {
      ctx.strokeStyle = 'rgba(190,220,250,.5)'; ctx.lineWidth = 1.6; ctx.beginPath();
      const off = (now / 6) % 90;
      for (let i = 0; i < 130; i++) {
        const rx = ((i * 173) % (W + 120)) - 60, ry = ((i * 311 + off * 3) % (H + 90)) - 45;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 20);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(30,50,80,.12)'; ctx.fillRect(0, 0, W, H);
    }
    if (window.Realism) window.Realism.grade(ctx, W, H, time, inGame && car ? Math.abs(car.speed) : 0, now);
    drawMinimap(now);
  }
  function drawBeacon(x, y, now, col) {
    const bob = Math.sin(now / 330) * 7;
    ctx.fillStyle = col; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(x, y - 86 + bob); ctx.lineTo(x - 15, y - 116 + bob); ctx.lineTo(x + 15, y - 116 + bob); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.28;
    const bg = ctx.createLinearGradient(0, y - 110, 0, y);
    bg.addColorStop(0, col); bg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = bg; ctx.fillRect(x - 7, y - 110 + bob, 14, 110 - bob);
    ctx.globalAlpha = 1;
  }
  function drawMinimap(now) {
    if (state === 'menu' || !car) return;
    const sx = mini.width / C.WORLD.w, sy = mini.height / C.WORLD.h;
    mctx.fillStyle = envTime() === 'night' ? '#33513a' : '#8fbf7a'; mctx.fillRect(0, 0, mini.width, mini.height);
    mctx.fillStyle = '#3d4652';
    for (const x of C.ROADS_X) mctx.fillRect(x * sx - 3.5, 0, 7, mini.height);
    for (const y of C.ROADS_Y) mctx.fillRect(0, y * sy - 3.5, mini.width, 7);
    drawRoute(mctx, sx, sy, 2.5);
    const target = targetPoint();
    if (target) {
      const r = 5 + Math.sin(now / 240) * 1.6;
      mctx.fillStyle = '#ffd23f'; mctx.beginPath(); mctx.arc(target.x * sx, target.y * sy, r, 0, 7); mctx.fill();
      mctx.strokeStyle = '#0b1e33'; mctx.lineWidth = 1.6; mctx.stroke();
    }
    mctx.fillStyle = '#e23b3b';
    for (const t of traffic) mctx.fillRect(t.x * sx - 2, t.y * sy - 2, 4, 4);
    mctx.save(); mctx.translate(car.x * sx, car.y * sy); mctx.rotate(car.a);
    mctx.fillStyle = '#fff'; mctx.beginPath(); mctx.moveTo(9, 0); mctx.lineTo(-6, -5.5); mctx.lineTo(-6, 5.5); mctx.closePath(); mctx.fill();
    mctx.strokeStyle = '#0b1e33'; mctx.stroke(); mctx.restore();
  }

  function drawRoute(g, sx, sy, width) {
    if (!route) return;
    g.beginPath(); g.moveTo(car.x * sx, car.y * sy);
    for (const point of route.points) g.lineTo(point.x * sx, point.y * sy);
    g.lineJoin = 'round'; g.strokeStyle = '#73f3df'; g.lineWidth = width; g.stroke();
  }

  function renderCityMap() {
    const map = $('city-map');
    const g = map.getContext('2d');
    const sx = map.width / C.WORLD.w, sy = map.height / C.WORLD.h;
    g.fillStyle = '#243c3c'; g.fillRect(0, 0, map.width, map.height);
    for (const block of blocks) {
      g.fillStyle = block.park ? '#314f43' : '#344651';
      g.fillRect(block.x * sx, block.y * sy, block.w * sx, block.h * sy);
    }
    g.fillStyle = '#141e27';
    for (const x of C.ROADS_X) g.fillRect((x - C.ROAD_W / 2) * sx, 0, C.ROAD_W * sx, map.height);
    for (const y of C.ROADS_Y) g.fillRect(0, (y - C.ROAD_W / 2) * sy, map.width, C.ROAD_W * sy);
    drawRoute(g, sx, sy, 5);
    g.save(); g.translate(car.x * sx, car.y * sy); g.rotate(car.a);
    g.beginPath(); g.moveTo(13, 0); g.lineTo(-9, -9); g.lineTo(-5, 0); g.lineTo(-9, 9); g.closePath();
    g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111821'; g.stroke(); g.restore();
    $('city-map-charge').textContent = isTour() ? 'Battery ' + Math.ceil(session.charge) + '%' : 'Free Roam';
    $('map-legend-charge').classList.toggle('hidden', !isTour());
    $('btn-map-clear').disabled = !session.waypoint;
    $('btn-map-recover').classList.toggle('hidden', !isTour() || session.charge > 0);
    for (const pin of $('city-map-pins').children) {
      pin.setAttribute('aria-pressed', pin.dataset.place === session.waypoint?.id);
    }
    const point = session.waypoint;
    $('city-map-route').textContent = point ? point.name + ' · ' + Math.round(route.distance / 8) + ' m by road' +
      (isTour() && point.kind === 'charger' ? ' · Stop and release the accelerator to charge.' : '') :
      'Choose a destination to set a route.';
  }

  function openCityMap() {
    if (!isFree() || !['playing', 'paused'].includes(state)) return;
    pauseGame();
    const pins = $('city-map-pins'); pins.replaceChildren();
    for (const place of C.TOUR_PLACES) {
      if (place.kind === 'charger' && !isTour()) continue;
      const button = document.createElement('button');
      const visited = isTour() && save.discoveries.includes(place.id);
      button.className = 'map-pin ' + place.kind + (visited ? ' discovered' : '');
      button.dataset.place = place.id;
      button.style.left = (place.x / C.WORLD.w * 100) + '%';
      button.style.top = (place.y / C.WORLD.h * 100) + '%';
      button.textContent = place.pin;
      button.title = place.name + (place.kind === 'charger' ? ' charger' : visited ? ' · Discovered' : '');
      button.setAttribute('aria-label', button.title);
      button.addEventListener('click', () => setWaypoint(place));
      pins.append(button);
    }
    showScreen('city-map');
    renderCityMap();
    $('btn-map-close').focus();
  }

  function setWaypoint(point) {
    session.waypoint = point;
    updateHud(targetPoint());
    renderCityMap();
  }

  function resumeDrive() {
    state = 'playing'; showScreen(null); $('hud').classList.remove('hidden');
    canvas.focus({ preventScroll: true });
  }

  /* ---------- loop ---------- */
  const SIM_STEP = 1 / 60;
  let last = performance.now(), simAccumulator = 0;
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
    if (state === 'menu') {
      if (traffic.length === 0) traffic = C.makeTraffic(10, 99);
      C.stepTraffic(traffic, dt, null, now / 1000);
    }
    if (state === 'playing') {
      simAccumulator += dt;
      while (simAccumulator >= SIM_STEP && state === 'playing') {
        simAccumulator -= SIM_STEP;
        update(SIM_STEP);
      }
    } else simAccumulator = 0;
    drawWorld(now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- screens / UI ---------- */
  const screens = ['home', 'levels', 'garage', 'achievements', 'how', 'settings', 'brief', 'pause', 'city-map', 'result'];
  function showScreen(name) {
    screens.forEach(s => $('screen-' + s).classList.toggle('hidden', s !== name));
    if (name) state = name === 'pause' || name === 'city-map' ? 'paused' : name === 'result' ? 'result' : 'menu';
    if (name === 'city-map') $('hud').classList.add('hidden');
    if (name === 'levels') renderLevels();
    if (name === 'garage') renderGarage();
    if (name === 'achievements') renderAchievements();
    if (name === 'home') { drawHero(); traffic = C.makeTraffic(10, 99); }
    refreshWallets();
  }
  function refreshWallets() {
    $('home-coins').textContent = save.coins; $('home-stars').textContent = totalStars();
    $('levels-coins').textContent = save.coins; $('levels-stars').textContent = totalStars();
    $('garage-coins').textContent = save.coins;
    const xp = C.xpLevel(save.xp || 0);
    $('profile-level').textContent = 'Level ' + xp.level + ' · ' + xp.into + '/' + xp.need + ' XP';
    $('xp-fill').style.width = xp.pct + '%';
    const daily = C.dailyChallenge(todayStr());
    const dlv = C.LEVELS.find(l => l.id === daily.levelId);
    $('daily-label').textContent = save.dailyDone[todayStr()] ? 'Done today — replay for fun' :
      daily.mod.name + ': ' + dlv.name + ' · +' + daily.mod.bonus;
    $('garage-label').textContent = currentVehicle().name + ' · ' + save.owned.length + '/6 cars';
    $('electric-label').textContent = save.discoveries.length ? save.discoveries.length + '/3 landmarks discovered' : 'Drive the Volt EV · Visit 3 landmarks';
    const next = nextMission();
    $('btn-continue').hidden = !next;
    if (next) $('btn-continue').textContent = (next.id === 1 ? 'Start ' : 'Continue · ') + next.name;
  }
  function drawHero() {
    const v = currentVehicle();
    carArt('hero-car-art', v, save.paint || v.color, true);
    const name = $('hero-car-name'); if (name) name.textContent = v.name;
  }
  const CHAPTERS = [
    { n: 1, name: 'Chapter 1 · City Basics', range: [1, 8] },
    { n: 2, name: 'Chapter 2 · Pro Streets', range: [9, 16] },
    { n: 3, name: 'Chapter 3 · Metro Champion', range: [17, 24] },
  ];
  function renderLevels() {
    const grid = $('level-grid'); grid.innerHTML = '';
    for (const ch of CHAPTERS) {
      const head = document.createElement('div'); head.className = 'chapter-head';
      const got = C.LEVELS.filter(l => l.id >= ch.range[0] && l.id <= ch.range[1])
        .reduce((a, l) => a + (save.stars[l.id] || 0), 0);
      head.innerHTML = '<h3>' + ch.name + '</h3><span>★ ' + got + '/24</span>';
      grid.appendChild(head);
      C.LEVELS.filter(l => l.id >= ch.range[0] && l.id <= ch.range[1]).forEach(lv => {
        const locked = lv.id > save.unlocked;
        const btn = document.createElement('button');
        btn.className = 'level-card'; btn.disabled = locked;
        const stars = save.stars[lv.id] || 0;
        const best = save.bestTimes[lv.id];
        btn.innerHTML = '<div class="level-media">' + (P ? P.img(P.MODE_PHOTO[lv.type] || 'city', '', 'level-thumb') : '') +
          (locked ? '<svg class="lock" viewBox="0 0 24 24"><path d="M6 11V8a6 6 0 1 1 12 0v3h2v10H4V11h2zm2 0h8V8a4 4 0 1 0-8 0v3z"/></svg>' : '') + '</div><div class="level-body"><div class="level-num">MISSION ' + lv.id + '</div><div class="level-name">' + lv.name + '</div>' +
          '<span class="mode-chip mode-' + lv.type + '">' + C.MODE_LABEL[lv.type] + '</span>' +
          '<div class="level-stars">' + [1, 2, 3].map(i => '<span class="' + (i <= stars ? 'on' : '') + '">★</span>').join('') + '</div>' +
          (best ? '<div class="best-time">Best ' + best.toFixed(1) + 's</div>' : '') +
          '</div>';
        btn.addEventListener('click', () => { ensureAudio(); sfx.click(); openBrief(lv); });
        grid.appendChild(btn);
      });
    }
  }
  let briefLevel = null;
  function openBrief(lv) {
    briefLevel = lv;
    carArt('brief-car-art', currentVehicle(), save.paint || currentVehicle().color, true);
    $('brief-mode').textContent = C.MODE_LABEL[lv.type] + ' · Mission ' + lv.id + ' · Chapter ' + C.chapterOf(lv.id);
    $('brief-title').textContent = lv.name;
    $('brief-text').textContent = lv.brief;
    $('brief-time').textContent = lv.time + 's';
    $('brief-traffic').textContent = lv.traffic <= 4 ? 'Light' : lv.traffic <= 8 ? 'Busy' : 'Heavy';
    $('brief-reward').textContent = lv.reward + ' coins';
    $('brief-best').textContent = save.bestTimes[lv.id] ? save.bestTimes[lv.id].toFixed(1) + 's' :
      save.stars[lv.id] ? '★'.repeat(save.stars[lv.id]) : '—';
    showScreen('brief');
  }
  const ACH_ICONS = {
    flag: 'M5 3h2v18H5zM7 4h11l-3 4 3 4H7z', star: 'M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8z',
    park: 'M6 3h7a6 6 0 0 1 0 12H9v6H6zm3 3v6h4a3 3 0 0 0 0-6z',
    drift: 'M3 17c6 0 6-8 12-8h6v3h-6c-4 0-4 8-12 8zm0-6c4 0 5-4 9-5l1 3c-3 1-4 4-10 4z',
    coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z',
    car: 'M4 16l1.6-6A2 2 0 0 1 7.5 8.5h9A2 2 0 0 1 18.4 10L20 16v4h-2.5v-2h-11v2H4v-4zm3.5-1.5A1.8 1.8 0 1 0 7.5 18a1.8 1.8 0 0 0 0-3.5zm9 0A1.8 1.8 0 1 0 16.5 18a1.8 1.8 0 0 0 0-3.5z',
    map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.3l6 2v11.4l-6-2z',
    trophy: 'M5 3h14v2h3v4a5 5 0 0 1-5 5h-.4A6 6 0 0 1 13 17.9V20h4v2H7v-2h4v-2.1A6 6 0 0 1 7.4 14H7a5 5 0 0 1-5-5V5h3zm14 4v5a3 3 0 0 0 3-3V7zM5 7H2v2a3 3 0 0 0 3 3z',
    sun: 'M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10zm0-15l1.5 3h-3L12 2zm7 3l-1 3.2-2.6-1.6L17 5l2 0zm-14 0l1.6 1.6L4 8.2 3 5h2zM2 12h4v2H2zm16 0h4v2h-4z',
    road: 'M5 21L10 3h2L9 21H5zm12 0L14 3h2l4 18h-3zM11 5h2v3h-2zm0 6h2v3h-2zm0 6h2v3h-2z',
    shield: 'M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5z',
    bolt: 'M13 2L4 14h6l-1 8 9-12h-6z',
  };
  function renderAchievements() {
    const grid = $('ach-grid'); grid.innerHTML = '';
    $('ach-count').textContent = save.achievements.length;
    for (const ach of C.ACHIEVEMENTS) {
      const got = save.achievements.includes(ach.id);
      const card = document.createElement('div');
      card.className = 'ach-card' + (got ? ' unlocked' : '');
      card.innerHTML = '<div class="ach-ico"><svg viewBox="0 0 24 24"><path d="' + (ACH_ICONS[ach.icon] || ACH_ICONS.star) + '"/></svg></div>' +
        '<h3>' + ach.name + '</h3><p>' + ach.desc + '</p>' +
        '<div class="ach-state">' + (got ? 'Unlocked' : 'Locked') + '</div>';
      grid.appendChild(card);
    }
  }
  const UPGRADES = [
    { id: 'engine', name: 'Engine', desc: '+speed and acceleration per level', base: 180 },
    { id: 'tyres', name: 'Tyres', desc: '+grip and sharper steering per level', base: 150 },
    { id: 'armour', name: 'Body armour', desc: 'Less damage from bumps per level', base: 150 },
  ];
  function statBars(v) {
    const up = C.applyUpgrades(v, save.upgrades);
    const rows = [
      ['Speed', Math.round(up.maxSpeed * 0.36) + ' km/h', up.maxSpeed / 520 * 100],
      ['Accel', Math.round(up.accel), up.accel / 430 * 100],
      ['Grip', up.grip.toFixed(2), up.grip / 1.6 * 100],
      ['Armour', up.armour.toFixed(1), up.armour / 2.6 * 100],
    ];
    return rows.map(r => '<div class="stat-row"><span>' + r[0] + '</span><div class="bar"><div style="width:' +
      C.clamp(r[2], 4, 100) + '%"></div></div><output>' + r[1] + '</output></div>').join('');
  }
  function drawShowroom() {
    const v = currentVehicle();
    carArt('showroom-car-art', v);
    $('showroom-name').textContent = v.name;
    $('showroom-desc').textContent = v.desc;
    $('showroom-stats').innerHTML = statBars(C.applyUpgrades(v, save.upgrades));
    const preview = $('paint-preview');
    const g = preview.getContext('2d');
    const paint = save.paint || v.color;
    g.clearRect(0, 0, preview.width, preview.height);
    g.save(); g.translate(preview.width / 2, preview.height / 2); g.scale(2, 2);
    drawCarShape(g, 0, 0, -Math.PI / 2 + 0.28, v.w, v.h, paint, v.accent, { model: v.id });
    g.restore();
    preview.setAttribute('aria-label', v.name + ' in-game paint preview, ' + paint);
  }
  function renderGarage() {
    drawShowroom();
    const list = $('vehicle-list'); list.innerHTML = '';
    C.VEHICLES.forEach(v => {
      const owned = save.owned.includes(v.id), selected = save.vehicle === v.id;
      const row = document.createElement('div'); row.className = 'vehicle' + (selected ? ' selected' : '');
      const cv = document.createElement('div'); cv.className = 'vehicle-art';
      cv.innerHTML = P ? P.img(v.id, v.name + ' — real photograph', 'photo') : '';
      const info = document.createElement('div');
      info.innerHTML = '<h3>' + v.name + '</h3><p>' + v.desc + '</p><div class="stats">Speed ' + Math.round(v.maxSpeed * 0.36) + ' km/h · Grip ' + v.grip.toFixed(2) + ' · Armour ' + v.armour.toFixed(1) + '</div>';
      const btn = document.createElement('button'); btn.className = 'btn' + (!owned || selected ? '' : ' primary');
      btn.textContent = selected ? 'Selected' : owned ? 'Select' : 'Buy · ' + v.price;
      btn.disabled = selected || (!owned && save.coins < v.price);
      btn.addEventListener('click', () => {
        ensureAudio();
        if (!owned) { save.coins -= v.price; save.owned.push(v.id); sfx.buy(); toast(v.name + ' unlocked!', 1400); checkMetaAchievements(); }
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
      b.setAttribute('aria-pressed', b.classList.contains('selected'));
      b.addEventListener('click', () => {
        save.paint = col; persist(); sfx.click(); drawShowroom();
        for (const swatch of paints.children) {
          swatch.classList.toggle('selected', swatch === b);
          swatch.setAttribute('aria-pressed', swatch === b);
        }
      });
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
    const wheel = save.settings.steering === 'wheel';
    $('touch-buttons').classList.toggle('hidden', wheel);
    $('touch-wheel-wrap').classList.toggle('hidden', !wheel);
    if (!wheel) input.steerAnalog = null;
  }
  function applySettings() {
    $('set-sound').checked = save.settings.sound;
    $('set-quality').checked = save.settings.quality;
    $('set-touch').value = save.settings.touch;
    $('set-steer').value = save.settings.steer;
    $('set-time').value = save.settings.time;
    $('set-weather').value = save.settings.weather;
    $('set-steering').value = save.settings.steering;
    $('btn-sound').classList.toggle('off', !save.settings.sound);
    updateTouchVisibility();
  }
  function savePhoto() {
    try {
      drawWorld(performance.now());
      const a = document.createElement('a');
      a.download = 'metro-drive-' + Date.now() + '.png';
      a.href = canvas.toDataURL('image/png');
      a.click(); toast('Photo saved', 1200);
    } catch (e) { toast('Photo not available here', 1400); }
  }
  function horn() { ensureAudio(); sfx.horn(); if (car) spawnParticles(car.x, car.y - 30, 6, { col: '255,210,63', spread: 60, life: 0.5, r: 3 }); }

  applyPhotoBackdrops();
  /* ---------- wiring ---------- */
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { sfx.click(); $('hud').classList.add('hidden'); showScreen(b.dataset.go); }));
  $('btn-play').addEventListener('click', () => { ensureAudio(); sfx.click(); showScreen('levels'); });
  $('btn-continue').addEventListener('click', () => { const next = nextMission(); if (next) { ensureAudio(); openBrief(next); } });
  $('btn-free').addEventListener('click', () => { ensureAudio(); sfx.click(); startFreeRoam(); });
  $('btn-electric').addEventListener('click', () => { ensureAudio(); sfx.click(); startFreeRoam(true); });
  $('btn-daily').addEventListener('click', () => { ensureAudio(); sfx.click(); startDaily(); });
  $('btn-garage').addEventListener('click', () => { ensureAudio(); sfx.click(); showScreen('garage'); });
  $('btn-achievements').addEventListener('click', () => { sfx.click(); showScreen('achievements'); });
  $('btn-how').addEventListener('click', () => showScreen('how'));
  $('btn-settings').addEventListener('click', () => { applySettings(); showScreen('settings'); });
  $('btn-start').addEventListener('click', () => { sfx.click(); startLevel(briefLevel); });
  $('btn-pause').addEventListener('click', pauseGame);
  $('btn-resume').addEventListener('click', resumeDrive);
  $('btn-map').addEventListener('click', openCityMap);
  $('btn-pause-map').addEventListener('click', openCityMap);
  $('btn-map-close').addEventListener('click', resumeDrive);
  $('btn-map-clear').addEventListener('click', () => setWaypoint(null));
  $('btn-map-recover').addEventListener('click', () => {
    if (!isTour() || session.charge > 0) return;
    const chargers = C.TOUR_PLACES.filter(place => place.kind === 'charger');
    const station = chargers.reduce((nearest, place) => C.dist(car, place) < C.dist(car, nearest) ? place : nearest);
    car.x = cam.x = station.x; car.y = cam.y = station.y;
    car.speed = 0; input.gas = false;
    session.charge = 5;
    setWaypoint(station);
    resumeDrive();
    toast('Recovered to ' + station.name + '. Stay put to charge.', 2000);
  });
  $('btn-restart').addEventListener('click', () => level && restartCurrent());
  $('btn-pause-restart').addEventListener('click', () => level && restartCurrent());
  $('btn-quit').addEventListener('click', () => {
    if (isFree() && !finished) {
      const distance = Math.round(save.stats.roamMeters - session.roamStart);
      endMission(true, 'You drove ' + distance + ' m.' + (isTour() ? ' Tour discoveries: ' + save.discoveries.length + '/3.' : ''));
      return;
    }
    $('hud').classList.add('hidden'); if (engineGain) engineGain.gain.value = 0; if (roadGain) roadGain.gain.value = 0; showScreen('levels');
  });
  $('btn-retry').addEventListener('click', () => level && restartCurrent());
  $('btn-next').addEventListener('click', () => { const next = C.LEVELS.find(l => l.id === level.id + 1); if (next) openBrief(next); });
  $('btn-sound').addEventListener('click', () => { save.settings.sound = !save.settings.sound; persist(); applySettings(); if (save.settings.sound) ensureAudio(); else if (engineGain) engineGain.gain.value = 0; if (roadGain) roadGain.gain.value = 0; });
  $('btn-camera').addEventListener('click', cycleCamera);
  $('btn-horn').addEventListener('click', horn);
  $('btn-photo').addEventListener('click', savePhoto);
  $('btn-pause-photo').addEventListener('click', savePhoto);
  $('btn-reset').addEventListener('click', () => { save = defaultSave(); persist(); applySettings(); refreshWallets(); toast('Progress reset', 1400); showScreen('home'); });
  $('set-sound').addEventListener('change', e => { save.settings.sound = e.target.checked; persist(); applySettings(); });
  $('set-quality').addEventListener('change', e => { save.settings.quality = e.target.checked; persist(); });
  $('set-touch').addEventListener('change', e => { save.settings.touch = e.target.value; persist(); updateTouchVisibility(); });
  $('set-steer').addEventListener('input', e => { save.settings.steer = Number(e.target.value); persist(); });
  $('set-time').addEventListener('change', e => { save.settings.time = e.target.value; persist(); drawHero(); });
  $('set-weather').addEventListener('change', e => { save.settings.weather = e.target.value; persist(); if (car) car.gripMul = e.target.value === 'rain' ? 0.82 : 1; });
  $('set-steering').addEventListener('change', e => { save.settings.steering = e.target.value; persist(); updateTouchVisibility(); });
  function restartCurrent() {
    if (isFree()) startFreeRoam(isTour());
    else if (session && session.kind === 'daily') startSession(level, 'daily', session.daily);
    else startLevel(level);
  }
  function pauseGame() {
    if (state === 'playing') {
      clearControls();
      if (engineGain) engineGain.gain.value = 0; if (roadGain) roadGain.gain.value = 0;
      $('pause-sub').textContent = isFree() ? level.name + ' · ' + Math.round(save.stats.roamMeters - session.roamStart) + ' m driven' :
        level.name + ' · ' + C.MODE_LABEL[level.type] + ' · ' + fmtTime(timeLeft) + ' left';
      $('btn-pause-restart').textContent = isFree() ? 'Restart drive' : 'Restart mission';
      $('btn-quit').textContent = isFree() ? 'Finish drive' : 'Quit to mission map';
      showScreen('pause');
      $('btn-resume').focus({ preventScroll: true });
    }
  }
  function cycleCamera() {
    cam.baseZoom = cam.baseZoom >= 1.6 ? 0.95 : cam.baseZoom >= 1.35 ? 1.65 : 1.35;
    toast('Camera zoom ' + cam.baseZoom.toFixed(2) + '×', 800);
  }
  function toggleGear() {
    if (state !== 'playing' || !car) return;
    if (Math.abs(car.speed) >= 60) return toast('Slow down to change gear', 900);
    car.gear = car.gear === 'D' ? 'R' : 'D';
    toast(car.gear === 'R' ? 'Reverse · Use the accelerator' : 'Drive', 950);
    beep(520, 0.07, 'triangle', 0.09);
  }
  $('hud-gear').addEventListener('click', toggleGear);
  $('touch-gear').addEventListener('click', toggleGear);

  const KEYMAP = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand', ShiftLeft: 'nitro', ShiftRight: 'nitro' };
  const FALLBACK_KEYS = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', g: 'KeyG', h: 'KeyH', c: 'KeyC', m: 'KeyM', p: 'KeyP', r: 'KeyR', Shift: 'ShiftLeft', ' ': 'Space' };
  const keyCode = e => e.code && e.code !== 'Unidentified' ? e.code : FALLBACK_KEYS[e.key.toLowerCase()] || FALLBACK_KEYS[e.key] || e.key;

  function syncControls() {
    const active = new Set(inputSources.values());
    for (const control of ['gas', 'brake', 'left', 'right', 'hand', 'nitro']) input[control] = active.has(control);
    for (const key of inputIndicators) key.classList.toggle('active', input[key.dataset.drive]);
  }
  function clearControls() {
    inputSources.clear();
    syncControls();
    resetWheel();
    document.querySelectorAll('.touch-btn.pressed').forEach(btn => btn.classList.remove('pressed'));
  }

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
    const code = keyCode(e);
    const control = KEYMAP[code];
    if (control && state === 'playing') {
      e.preventDefault();
      if (!e.repeat) {
        inputSources.set(code, control);
        syncControls();
      }
      return;
    }
    if (e.repeat) return;
    if (code === 'KeyG' && state === 'playing') toggleGear();
    if (code === 'KeyH' && state === 'playing') horn();
    if (code === 'KeyC' && state === 'playing') cycleCamera();
    if (code === 'KeyM' && isFree()) {
      if (!$('screen-city-map').classList.contains('hidden')) resumeDrive();
      else openCityMap();
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeDrive();
    }
    if (code === 'KeyR' && level && ['playing', 'paused', 'result'].includes(state)) restartCurrent();
  });
  window.addEventListener('keyup', (e) => {
    if (inputSources.delete(keyCode(e))) syncControls();
  });

  document.querySelectorAll('.touch-btn[data-k]').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      if (state !== 'playing' || e.button !== 0) return;
      e.preventDefault(); ensureAudio();
      btn.setPointerCapture(e.pointerId);
      inputSources.set(e.pointerId, btn.dataset.k);
      btn.classList.add('pressed');
      syncControls();
    });
    const release = e => {
      if (!inputSources.delete(e.pointerId)) return;
      btn.classList.toggle('pressed', [...inputSources].some(([id, control]) => typeof id === 'number' && control === btn.dataset.k));
      syncControls();
    };
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(event, release);
    btn.addEventListener('contextmenu', e => e.preventDefault());
  });

  const wheel = $('steer-wheel');
  const wheelArt = wheel.querySelector('svg');
  let wheelAngle = 0, lastPointerAngle = 0;
  function pointerAngle(e) {
    const r = wheel.getBoundingClientRect();
    return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY);
  }
  function resetWheel() {
    wheelPointer = null;
    wheelAngle = 0;
    input.steerAnalog = null;
    wheelArt.style.transform = '';
    wheel.setAttribute('aria-valuenow', '0');
  }
  wheel.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || wheelPointer !== null || e.button !== 0) return;
    e.preventDefault(); ensureAudio();
    wheelPointer = e.pointerId;
    lastPointerAngle = pointerAngle(e);
    wheel.setPointerCapture(e.pointerId);
  });
  wheel.addEventListener('pointermove', (e) => {
    if (e.pointerId !== wheelPointer) return;
    const angle = pointerAngle(e);
    wheelAngle = C.clamp(wheelAngle + C.angleDiff(angle, lastPointerAngle), -1.5, 1.5);
    lastPointerAngle = angle;
    input.steerAnalog = wheelAngle / 1.5;
    wheelArt.style.transform = 'rotate(' + (wheelAngle * 180 / Math.PI) + 'deg)';
    wheel.setAttribute('aria-valuenow', Math.round(input.steerAnalog * 100));
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    wheel.addEventListener(event, e => { if (e.pointerId === wheelPointer) resetWheel(); });
  }
  wheel.addEventListener('contextmenu', e => e.preventDefault());
  function releaseControls() {
    clearControls();
    pauseGame();
  }
  window.addEventListener('blur', releaseControls);
  document.addEventListener('visibilitychange', () => { if (document.hidden) releaseControls(); });

  /* speedometer dial ticks */
  (function buildDial() {
    const g = $('dial-ticks'); if (!g) return;
    let html = '';
    for (let kmh = 0; kmh <= 200; kmh += 20) {
      const a = (-120 + kmh / 200 * 240 - 90) * Math.PI / 180;
      const x1 = 60 + Math.cos(a) * 46, y1 = 60 + Math.sin(a) * 46;
      const x2 = 60 + Math.cos(a) * 52, y2 = 60 + Math.sin(a) * 52;
      const tx = 60 + Math.cos(a) * 37, ty = 60 + Math.sin(a) * 37 + 3.5;
      html += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>' +
        '<text x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '">' + kmh + '</text>';
    }
    g.innerHTML = html;
  })();

  applySettings(); refreshWallets(); showScreen('home');
  setTimeout(() => { const sp = $('splash'); if (sp) sp.classList.add('done'); }, 650);
})();
