/* Run: node tests/core.test.js */
const assert = require('assert');
const C = require('../js/core.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };

ok('24 levels, all modes present', () => {
  assert.strictEqual(C.LEVELS.length, 24);
  const types = new Set(C.LEVELS.map(l => l.type));
  ['parking','speed','drift','fuel','highway','vip','slalom','delivery'].forEach(t => assert(types.has(t), t));
  C.LEVELS.forEach(l => { assert(l.time > 0 && l.reward > 0 && l.start); if (l.type==='parking') assert(l.bay); else assert(l.checkpoints.length >= 2); });
});
ok('car accelerates, brakes and reverses', () => {
  const car = C.makeCar(500, 500, 0);
  for (let i=0;i<120;i++) C.stepCar(car, {gas:true}, 1/60);
  assert(car.speed > 150 && car.x > 500);
  for (let i=0;i<240;i++) C.stepCar(car, {brake:true}, 1/60);
  assert.strictEqual(car.speed, 0, 'brake holds the car at rest');
  car.gear='R'; car.speed=0;
  for (let i=0;i<60;i++) C.stepCar(car, {gas:true}, 1/60);
  assert(car.speed < -50, 'R gear drives backwards');
});
ok('steering only turns while moving, handbrake drifts', () => {
  const parked = C.makeCar(500,500,0); C.stepCar(parked,{left:true},1/60);
  assert(Math.abs(parked.a) < 0.001);
  const car = C.makeCar(500,500,0); car.speed = 220;
  for (let i=0;i<30;i++) C.stepCar(car,{gas:true,right:true,hand:true},1/60);
  assert(car.a > 0.2 && Math.abs(car.drift) > 0.05);
  assert(C.driftEarned(car,{hand:true},1) > 0);
  assert.strictEqual(C.driftEarned(car,{hand:false},1), 0);
});
ok('collision pushes out and damages at speed', () => {
  const car = C.makeCar(500,500,0); car.speed = 260;
  const hits = C.collide(car, [{x:510,y:470,w:80,h:60}]);
  assert(hits >= 1 && car.damage > 0 && car.speed < 60);
});
ok('park quality needs centre, alignment, stop', () => {
  const bay = {x:700,y:620,a:0};
  const good = C.makeCar(705,618,0.05); good.speed = 0;
  assert(C.parkQuality(good,bay).ok);
  const moving = C.makeCar(700,620,0); moving.speed = 80;
  assert(!C.parkQuality(moving,bay).ok);
  const backwards = C.makeCar(700,620,Math.PI); backwards.speed = 0;
  assert(C.parkQuality(backwards,bay).ok, 'tail-first parking counts');
});
ok('scoring: stars and coins reward clean fast runs', () => {
  const lv = C.LEVELS[0];
  assert.strictEqual(C.scoreMission(lv, lv.time*0.6, 0).stars, 3);
  assert.strictEqual(C.scoreMission(lv, 1, 60).stars, 1);
  assert(C.scoreMission(lv, 40, 0).coins > C.scoreMission(lv, 1, 60).coins);
});
ok('fuel: flooring it burns far more than coasting', () => {
  const hard = C.fuelBurn({gas:true}, 300, 1), coast = C.fuelBurn({}, 120, 1);
  assert(hard > coast * 3);
});
ok('VIP comfort falls on abuse, recovers when calm', () => {
  const car = C.makeCar(0,0,0); car.speed = 240; car.steer = 1;
  assert(C.comfortStep(80, car, {brake:true, hand:true}, 1, true) < 65);
  car.speed = 90; car.steer = 0;
  assert(C.comfortStep(80, car, {gas:true}, 1, false) > 80);
});
ok('upgrades improve the car, capped by level', () => {
  const base = C.VEHICLES[0], up = C.applyUpgrades(base, {engine:3, tyres:3, armour:3});
  assert(up.maxSpeed > base.maxSpeed && up.grip > base.grip && up.armour > base.armour);
  assert.strictEqual(C.applyUpgrades(base, {}).maxSpeed, base.maxSpeed);
});
ok('city, cones and traffic are deterministic and sane', () => {
  assert(C.cityBlocks().length > 15);
  assert.strictEqual(C.coneField(C.LEVELS[5]).length, C.LEVELS[5].cones);
  const traffic = C.makeTraffic(8, 3);
  assert.strictEqual(traffic.length, 8);
  const x0 = traffic[0].x; C.stepTraffic(traffic, 1, null);
  assert(traffic[0].x !== x0 || traffic[0].y !== 0);
  traffic.forEach(t => assert(t.x >= 0 && t.x <= C.WORLD.w && t.y >= 0 && t.y <= C.WORLD.h));
});
ok('v2: nitro boosts top speed and drains/refills meter', () => {
  const car = C.makeCar(500, 500, 0); car.speed = 300;
  for (let i=0;i<180;i++) C.stepCar(car, {gas:true, nitro:true}, 1/60);
  assert(car.speed > C.VEHICLES[0].maxSpeed, 'nitro exceeds stock top speed');
  assert(C.nitroStep(80, {nitro:true, gas:true}, car, 1) < 50);
  car.drift = 0.3; assert(C.nitroStep(50, {}, car, 1) > 55, 'drift refills nitro');
});
ok('v2: analog steering (wheel) turns proportionally', () => {
  const a = C.makeCar(500,500,0); a.speed=200;
  const b = C.makeCar(500,500,0); b.speed=200;
  for (let i=0;i<30;i++){ C.stepCar(a,{gas:true,steerAnalog:0.3},1/60); C.stepCar(b,{gas:true,steerAnalog:1},1/60); }
  assert(b.a > a.a * 1.8 && a.a > 0);
});
ok('v2: traffic lights cycle and never both green', () => {
  for (let t=0;t<24;t+=0.5){
    const ns=C.trafficLightState(t,'ns'), ew=C.trafficLightState(t,'ew');
    assert(!(ns==='green' && ew==='green'), 'both green at '+t);
  }
  assert.strictEqual(C.trafficLightState(2,'ns'),'green');
  assert.strictEqual(C.trafficLightState(8,'ew'),'green');
  assert.strictEqual(C.trafficLightState(8,'ns'),'red');
});
ok('v2: traffic stops at red lights', () => {
  const mk=()=>({route:[{x:260,y:240},{x:700,y:240},{x:700,y:620},{x:260,y:620}],seg:0,t:0.82,speed:120,color:'#fff',x:0,y:0,a:0,lane:34,segLen:440});
  const run=(now)=>{ const cc=mk(); C.stepTraffic([cc],0.0001,null,now); const x0=cc.x; for(let i=0;i<45;i++) C.stepTraffic([cc],1/60,null,now); return cc.x-x0; };
  // heading east (ew): red at t=2, green at t=8
  assert(run(2) < run(8) * 0.6, 'red light holds traffic, green lets it flow');
});
ok('red light penalty detects entry and ignores cars already inside a junction', () => {
  assert(C.crossedRedLight({x: 620, y: 620}, {x: 630, y: 620}, 2));
  assert(C.crossedRedLight({x: 780, y: 620}, {x: 770, y: 620}, 2));
  assert(!C.crossedRedLight({x: 695, y: 620}, {x: 705, y: 620}, 2));
  assert(!C.crossedRedLight({x: 620, y: 500}, {x: 630, y: 500}, 2));
  assert(!C.crossedRedLight({x: 620, y: 620}, {x: 630, y: 620}, 8));
});
ok('v2: xp levels, achievements, daily challenge deterministic', () => {
  assert.strictEqual(C.xpLevel(0).level, 1);
  assert(C.xpLevel(100).level >= 2 && C.xpLevel(5000).level > C.xpLevel(500).level);
  assert.strictEqual(C.ACHIEVEMENTS.length, 12);
  const d1=C.dailyChallenge('2026-12-31'), d2=C.dailyChallenge('2026-12-31');
  assert.deepStrictEqual(d1,d2);
  assert(d1.levelId>=1 && d1.levelId<=24 && d1.mod.bonus>0);
  assert.strictEqual(C.chapterOf(1),1); assert.strictEqual(C.chapterOf(24),3);
  assert.match(C.VERSION, /^\d+\.\d+\.\d+$/);
  assert.strictEqual(C.VEHICLES.length,6);
});
ok('v4: real licensed photos embedded with credits', () => {
  const P = require('../js/photos.js');
  const fs = require('fs');
  const ids = C.VEHICLES.map(v => v.id).concat(['city']);
  for (const id of ids) {
    const uri = P.PHOTOS[id];
    assert(uri && uri.startsWith('data:image/jpeg;base64,'), id + ' data uri');
    const buf = Buffer.from(uri.split(',')[1], 'base64');
    assert(buf.length > 20000 && buf.length < 160000, id + ' sane size ' + buf.length);
    assert.strictEqual(buf[0], 0xff); assert.strictEqual(buf[1], 0xd8); // JPEG SOI
  }
  assert.strictEqual(P.CREDITS.length, 7);
  for (const c of P.CREDITS) {
    assert(c.author && c.source.includes('commons.wikimedia.org'), c.id + ' attribution');
    assert(/^(CC0|CC BY|CC BY-SA|Public domain)/.test(c.license), c.id + ' open license ' + c.license);
    assert(!/NC|ND/.test(c.license), c.id + ' no NC/ND');
  }
  const credits = fs.readFileSync(__dirname + '/../docs/credits.md', 'utf8');
  for (const c of P.CREDITS) assert(credits.includes(c.author) && credits.includes(c.license), c.id + ' in credits.md');
  for (const mode of ['parking','speed','drift','fuel','highway','vip','slalom','delivery'])
    assert(P.PHOTOS[P.MODE_PHOTO[mode]], mode + ' thumbnail');
  assert(P.img('gt', 'Apex GT').includes('<img'));
  const R = require('../js/car-art.js'); // v4 realism helpers (legacy filename)
  assert.strictEqual(R.asphaltPattern(null, false), null, 'no DOM -> null pattern');
  assert.strictEqual(typeof R.grade, 'function');
});

ok('v4.1: cache-busted subresources, photos wired, no emoji UI', () => {
  const fs = require('fs');
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  const game = fs.readFileSync(__dirname + '/../js/game.js', 'utf8');
  for (const sub of ['css/style.css','js/core.js','js/photos.js','js/car-art.js','js/vehicle-sprites.js','js/game.js'])
    assert(html.includes(sub + '?v=' + C.VERSION), sub + ' must carry ?v=' + C.VERSION);
  const subs = [...html.matchAll(/(?:src|href)="((?:css|js)\/[^"]+)"/g)].map(m => m[1]);
  assert.strictEqual(subs.length, 6, 'exactly 6 local subresources');
  for (const s of subs) assert(s.endsWith('?v=' + C.VERSION), 'unversioned subresource: ' + s);
  assert(game.includes('window.MetroPhotos') && game.includes('MODE_PHOTO'), 'game.js references MetroPhotos + MODE_PHOTO');
  assert(game.includes("'level-thumb'") && game.includes("'photo'"), 'photo img classes used');
  assert(game.includes('level-media'), 'mission thumbnail wrapped for overlay/lock');
  assert(game.includes('rgba(5,6,8,.26)'), 'home backdrop overlay lightened');
  const css = fs.readFileSync(__dirname + '/../css/style.css', 'utf8');
  assert(css.includes('saturate(1.12) contrast(1.07)'), 'shared photo grade');
  assert(css.includes('.level-media::after') && css.includes('.vehicle.selected .vehicle-art::before'), 'photo overlays + selected badge');
  assert(css.includes('brightness(.72)'), 'locked thumbnail recognisable, not blacked out');
  // No emoji in UI strings; allow typographic symbols only (star, middot, arrows, check, multiplication)
  const allowed = new Set(['\u2605','\u00b7','\u2190','\u2191','\u2193','\u2713','\u00d7','\u2014','\u2013','\u2026']);
  for (const [name, src] of [['index.html', html], ['game.js', game]])
    for (const ch of src)
      if (ch.codePointAt(0) > 0x2500) assert(allowed.has(ch), name + ' emoji/symbol U+' + ch.codePointAt(0).toString(16));
});
ok('braking stops without changing direction, and rain extends the stop', () => {
  for (const gear of ['D', 'R']) {
    const dry = C.makeCar(500, 620, 0);
    dry.gear = gear;
    dry.speed = gear === 'D' ? 100 : -100;
    const wet = { ...dry, gripMul: 0.82 };
    for (let i = 0; i < 8; i++) {
      C.stepCar(dry, { brake: true }, 1 / 60);
      C.stepCar(wet, { brake: true }, 1 / 60);
    }
    assert(Math.abs(wet.speed) > Math.abs(dry.speed));
    for (let i = 0; i < 60; i++) C.stepCar(dry, { brake: true }, 1 / 60);
    assert.equal(dry.speed, 0);
  }
});
ok('brake overrides throttle in both gears', () => {
  for (const gear of ['D', 'R']) {
    const car = C.makeCar(500, 620, 0, C.VEHICLES.find(v => v.id === 'gt'));
    car.gear = gear;
    for (let i = 0; i < 120; i++) C.stepCar(car, { gas: true, brake: true, nitro: true }, 1 / 60);
    assert.equal(car.speed, 0);
    assert.equal(car.x, 500);
  }
});
ok('a centred-looking truck still has to fit inside the bay', () => {
  const bay = { x: 700, y: 620, a: Math.PI / 2 };
  const truck = C.makeCar(700, 640, bay.a, C.VEHICLES.find(v => v.id === 'truck'));
  assert(!C.parkQuality(truck, bay).inside);
  truck.y = 620; truck.a += Math.PI;
  assert(C.parkQuality(truck, bay).ok);
});
ok('routing traces streets to every mission destination', () => {
  const start = { x: 850, y: 620 };
  for (const level of C.LEVELS) for (const finish of level.checkpoints || [level.bay]) {
    assert(C.ROADS_X.includes(finish.x) && C.ROADS_Y.includes(finish.y));
    const { points } = C.roadRoute(start, finish);
    assert.deepEqual(points.at(-1), finish);
    let from = start;
    for (const to of points) {
      assert((from.x === to.x && C.ROADS_X.includes(to.x)) || (from.y === to.y && C.ROADS_Y.includes(to.y)));
      from = to;
    }
  }
});
ok('electric driving spends charge, regenerative braking recovers it, and stations cap it at full', () => {
  assert(C.batteryStep(24, { gas: true }, 180, 1, false) < 24);
  assert(C.batteryStep(24, { brake: true }, 100, 1, false) > 24);
  assert.strictEqual(C.batteryStep(0.1, { gas: true }, 180, 1, false), 0);
  assert.strictEqual(C.batteryStep(90, {}, 0, 1, true), 100);
  assert.strictEqual(C.batteryStep(24, {}, 0, 1, false), 24);
  assert.equal(new Set(C.TOUR_PLACES.map(place => place.id)).size, 6);
  for (const place of C.TOUR_PLACES) assert(C.ROADS_X.includes(place.x) && C.ROADS_Y.includes(place.y));
});
ok('traffic queues behind cars in its lane and leaves adjacent traffic alone', () => {
  const segment = [{ x: 260, y: 240 }, { x: 700, y: 240 }, { x: 700, y: 620 }, { x: 260, y: 620 }];
  const tail = { route: segment, seg: 0, t: 0.2, speed: 140, lane: 34, a: 0, segLen: 440, x: 348, y: 274 };
  const lead = { ...tail, t: 0.34, speed: 100, x: 409.6 };
  C.stepTraffic([tail, lead], 1 / 60, null, 8);
  assert(tail.braking && !lead.braking);
  const neighbour = { ...tail, y: 206, lane: -34 };
  C.stepTraffic([neighbour, lead], 1 / 60, null, 8);
  assert(!neighbour.braking);
});
console.log('\n' + n + ' tests passed');
