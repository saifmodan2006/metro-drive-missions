/* Run: node tests/core.test.js */
const assert = require('assert');
const C = require('../js/core.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };

ok('15 levels, all six modes present', () => {
  assert.strictEqual(C.LEVELS.length, 15);
  const types = new Set(C.LEVELS.map(l => l.type));
  ['parking','speed','drift','fuel','highway','vip'].forEach(t => assert(types.has(t), t));
  C.LEVELS.forEach(l => { assert(l.time > 0 && l.reward > 0 && l.start); if (l.type==='parking') assert(l.bay); else assert(l.checkpoints.length >= 2); });
});
ok('car accelerates, brakes and reverses', () => {
  const car = C.makeCar(500, 500, 0);
  for (let i=0;i<120;i++) C.stepCar(car, {gas:true}, 1/60);
  assert(car.speed > 150 && car.x > 500);
  for (let i=0;i<240;i++) C.stepCar(car, {brake:true}, 1/60);
  assert(car.speed < 0, 'brake creeps into reverse');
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
console.log('\n' + n + ' tests passed');
