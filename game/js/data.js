// Faithful to the decoded Construct 2 event sheets (see wiki/known.md):
// 3000x3000 arena, zombie spawns 80-2900, chase radii 300/400,
// score +1/+5, ammo 6, reload 3.8s, flashlight keys 1/2, waves at
// data did not expose readable constants.

(function (root) {
'use strict';

const WORLD = 3000;
const SPAWN_MIN = 80, SPAWN_MAX = 2900;

const PLAYER = {
  radius: 14,
  speed: 210,          //
  startX: 1500, startY: 1500,
  ammoMax: 6,
  reloadTime: 3.8,     // literal from docs
  fireInterval: 0.28,  //
  bulletSpeed: 720,
  bulletLife: 1.4,
};

const ZOMBIE = {
  std:  { speed: 68,  radius: 16, detect: 300, score: 1, spawnEvery: 7,   hp: 1 },
  rare: { speed: 92,  radius: 20, detect: 400, score: 5, spawnEvery: 70,  hp: 25 }, // -25/hit per docs -> hp 25 means one bullet? docs: "health -25/hit" ambiguous; hp=25 => 1 hit? make 2 hits: see sim
};
ZOMBIE.rare.hp = 50;    // two bullet hits at 25 dmg each
ZOMBIE.rare.bulletDamage = 25;
ZOMBIE.std.bulletDamage = 999;

const WAVES = [
  { score: 10, label: 'Wave 1' },
  { score: 20, label: 'Wave 2' },
  { score: 30, label: 'Wave 3' },
];
const EXTRA_SPAWN = [
  { score: 10, every: 20 },
  { score: 20, every: 20 },
  { score: 30, every: 20 },
];

// deterministic-ish obstacle field: trees + one car, solid for move & bullets
function buildObstacles(rng) {
  const obs = [];
  let seed = 1234567;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  // keep center spawn clearing
  while (obs.length < 46) {
    const x = 120 + rand() * (WORLD - 240);
    const y = 120 + rand() * (WORLD - 240);
    if (Math.hypot(x - PLAYER.startX, y - PLAYER.startY) < 320) continue;
    if (obs.some(o => Math.hypot(o.x - x, o.y - y) < 130)) continue;
    obs.push({ x, y, r: 26 + rand() * 14, kind: rand() < 0.85 ? 'tree' : 'rock' });
  }
  // the car — one bigger solid prop
  obs.push({ x: 1500, y: 2350, r: 60, kind: 'car', w: 120, h: 60 });
  return obs;
}

root.SIXROUNDSLEFT_DATA = { WORLD, SPAWN_MIN, SPAWN_MAX, PLAYER, ZOMBIE, WAVES, EXTRA_SPAWN, buildObstacles };
})(typeof window !== 'undefined' ? window : globalThis);
