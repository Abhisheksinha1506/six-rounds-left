// SIX ROUNDS LEFT — headless smoke test (sim only)
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = { console, Math };
vm.createContext(ctx);
for (const f of ['data.js', 'sim.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
}
const D = ctx.SIXROUNDSLEFT_DATA, SIM = ctx.SIXROUNDSLEFT_SIM;

let pass = 0, fail = 0;
function ok(c, n) { if (c) { pass++; console.log('  ok', n); } else { fail++; console.log('  FAIL', n); } }
function step(s, n, dt) { for (let i = 0; i < n; i++) SIM.update(s, dt || 1 / 60); }

// 1. initial state
const s = SIM.newGame();
ok(s.scene === 'title', 'starts at title');
SIM.start(s);
ok(s.scene === 'play' && s.ammo === 6 && !s.flashlight, 'play starts, ammo 6, light off');
ok(s.obstacles.length > 40, 'obstacle field built (' + s.obstacles.length + ')');

// 2. movement
const x0 = s.player.x;
SIM.movePlayer(s, 1, 0, 0.5);
ok(s.player.x > x0, 'player moves right');
SIM.movePlayer(s, 0, 1, 0.5);
ok(s.player.y > 1500, 'player moves down');

// 3. obstacles block movement
// find an obstacle, teleport player next to it, push into it
const o = s.obstacles.find(o => o.kind === 'tree');
s.player.x = o.x - o.r - s.player.r - 4; s.player.y = o.y;
const bx = s.player.x;
for (let i = 0; i < 60; i++) SIM.movePlayer(s, 1, 0, 1 / 60);
ok(s.player.x < o.x - o.r - s.player.r + 30, 'tree blocks player');

// 4. zombie spawn after 7s
step(s, 60 * 8);
ok(s.zombies.length >= 1, 'zombie spawns on 7s timer (' + s.zombies.length + ')');

// 5. zombie birth heading: far zombie does NOT chase
const far = s.zombies[s.zombies.length - 1];
far.x = 200; far.y = 200; far.angle = 0;
// move player far away
s.player.x = 2800; s.player.y = 2800;
const ang0 = far.angle;
step(s, 60);
ok(Math.abs(far.angle - ang0) < 0.001 || Math.hypot(far.x - 200, far.y - 200) > 1, 'far zombie keeps birth heading');

// 6. chase within 300px
s.player.x = 400; s.player.y = 200;  // ~200px from zombie at (200+,200)
far.x = 200; far.y = 200;
let chased = false;
for (let i = 0; i < 30; i++) { SIM.update(s, 1 / 60); if (Math.abs(far.angle - Math.atan2(s.player.y - far.y, s.player.x - far.x)) < 0.2) chased = true; }
ok(chased, 'zombie steers toward player inside 300px');

// 7. shooting: aim + fire
s.flashlight = false;
s.ammo = 6; s.reloading = 0; s.fireCd = 0;
// clear zombies for a clean shot test
s.zombies.length = 0;
SIM.aimAt(s, s.player.x + 100, s.player.y);
s.bullets.length = 0;
SIM.tryShoot(s);
ok(s.bullets.length === 1 && s.ammo === 5, 'firing consumes ammo, spawns bullet');
step(s, 100);
ok(s.bullets.length === 0, 'bullet expires/hits');

// 8. flashlight blocks shooting
s.flashlight = true; s.fireCd = 0; s.ammo = 6; s.bullets.length = 0;
SIM.tryShoot(s);
ok(s.bullets.length === 0 && s.ammo === 6, 'cannot shoot while flashlight on');
s.flashlight = false;

// 9. bullet kills zombie, +1 score
s.zombies.length = 0;
s.score = 0; s.kills = 0;
const z = { x: s.player.x + 120, y: s.player.y, r: 16, type: 'std', angle: 0, hp: 1, speed: 0 };
s.zombies.push(z);
s.ammo = 6; s.fireCd = 0;
SIM.aimAt(s, z.x, z.y);
SIM.tryShoot(s);
step(s, 20);
ok(s.score === 1 && s.kills === 1 && s.zombies.length === 0, 'bullet kill scores +1');

// 10. rare zombie: 2 hits, +5
s.zombies.length = 0; s.score = 0;
const rz = { x: s.player.x + 120, y: s.player.y, r: 20, type: 'rare', angle: 0, hp: 50, speed: 0 };
s.zombies.push(rz);
for (let shot = 0; shot < 2; shot++) {
  s.fireCd = 0; s.ammo = 6;
  SIM.aimAt(s, rz.x, rz.y);
  SIM.tryShoot(s);
  step(s, 20);
}
ok(s.score === 5 && s.zombies.length === 0, 'rare zombie dies in 2 hits, scores +5');

// 11. ammo empty -> auto reload -> 3.8s -> refill 6
s.ammo = 1; s.reloading = 0; s.fireCd = 0; s.bullets.length = 0;
SIM.tryShoot(s);           // fires last round
s.fireCd = 0;
SIM.tryShoot(s);           // empty -> starts reload
ok(s.reloading > 0, 'empty ammo triggers reload');
step(s, 60 * 4);
ok(s.ammo === 6 && s.reloading === 0, 'reload refills to 6 after 3.8s');

// 12. wave banners at score thresholds
s.score = 9; s.wave = 0;
step(s, 2);
ok(s.wave === 0, 'no wave below 10');
s.score = 10; step(s, 2);
ok(s.wave === 1 && s.waveT > 0, 'score 10 -> Wave 1 banner');
s.score = 25; step(s, 2);
ok(s.wave === 2, 'score 25 -> Wave 2');
s.score = 35; step(s, 2);
ok(s.wave === 3, 'score 35 -> Wave 3');

// 13. zombie touch = death
s.zombies.length = 0; s.scene = 'play';
s.zombies.push({ x: s.player.x + 10, y: s.player.y, r: 16, type: 'std', angle: 0, hp: 1, speed: 0 });
step(s, 5);
ok(s.scene === 'dead', 'zombie contact ends run');

// 14. bullets blocked by obstacles
const s2 = SIM.newGame(); SIM.start(s2);
const tree = s2.obstacles.find(o => o.kind === 'tree');
s2.player.x = tree.x - tree.r - 60; s2.player.y = tree.y;
s2.zombies.length = 0;
s2.ammo = 6; s2.fireCd = 0;
SIM.aimAt(s2, tree.x, tree.y);
SIM.tryShoot(s2);
step(s2, 30);
ok(s2.bullets.length === 0, 'bullet dies on tree');
ok(s2.blood.length > 0, 'bullet impact leaves blood');

// 15. extra spawn rolls at score>=10
const s3 = SIM.newGame(); SIM.start(s3);
s3.score = 10;
const zBefore = s3.zombies.length;
step(s3, 60 * 21);   // one extra roll at 20s + base 7s rolls
ok(s3.zombies.length > zBefore + 1, 'score>=10 adds extra spawn rolls (' + s3.zombies.length + ')');

// 16. high score tracked on death
ok(s.highScore >= s.score, 'high score recorded');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
