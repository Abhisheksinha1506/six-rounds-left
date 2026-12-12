// SIX ROUNDS LEFT — simulation core (headless-testable)
// Rules decoded from data.js event sheets; see wiki/known.md.

(function (root) {
'use strict';
const D = root.SIXROUNDSLEFT_DATA;
const { WORLD, SPAWN_MIN, SPAWN_MAX, PLAYER, ZOMBIE, WAVES, EXTRA_SPAWN } = D;

function newGame() {
  return {
    scene: 'title',           // title | play | dead
    player: { x: PLAYER.startX, y: PLAYER.startY, angle: 0, r: PLAYER.radius },
    zombies: [], bullets: [], blood: [],
    obstacles: D.buildObstacles(),
    ammo: PLAYER.ammoMax,
    reloading: 0,
    fireCd: 0,
    flashlight: false,        // docs: keys 1/2 = OFF/ON; starts off
    score: 0, kills: 0,
    wave: 0, waveT: 0,
    spawnT: ZOMBIE.std.spawnEvery,   // first zombie after 7s
    extraT: [20, 20, 20],            // per-threshold 20s rolls
    rareT: ZOMBIE.rare.spawnEvery,
    time: 0,
    highScore: 0,
    msg: '', msgT: 0,
  };
}

function start(s) { s.scene = 'play'; s.time = 0; }

function say(s, t, d) { s.msg = t; s.msgT = d || 2; }

function spawnZombie(s, type) {
  const zt = ZOMBIE[type];
  // uniform 80-2900 on both axes (literal from docs)
  for (let i = 0; i < 60; i++) {
    const x = SPAWN_MIN + Math.random() * (SPAWN_MAX - SPAWN_MIN);
    const y = SPAWN_MIN + Math.random() * (SPAWN_MAX - SPAWN_MIN);
    const d = Math.hypot(x - s.player.x, y - s.player.y);
    if (d < 350) continue;                      // don't spawn on top of player
    if (circleHitObstacles(s, x, y, zt.radius)) continue;
    s.zombies.push({
      x, y, r: zt.radius, type,
      angle: Math.random() * Math.PI * 2,       // random 0-360 birth heading
      hp: zt.hp,
      speed: zt.speed * (0.85 + Math.random() * 0.3),
    });
    return;
  }
}

function circleHitObstacles(s, x, y, r) {
  for (const o of s.obstacles) {
    if (o.kind === 'car') {
      // approximated as circle for collision simplicity? use ellipse via clamp
      const cx = Math.max(o.x - o.w / 2, Math.min(x, o.x + o.w / 2));
      const cy = Math.max(o.y - o.h / 2, Math.min(y, o.y + o.h / 2));
      if (Math.hypot(x - cx, y - cy) < r + 8) return true;
    } else if (Math.hypot(x - o.x, y - o.y) < r + o.r) return true;
  }
  return false;
}

function moveWithCollision(s, ent, dx, dy) {
  // axis-separated slide
  if (!circleHitObstacles(s, ent.x + dx, ent.y, ent.r)) ent.x += dx;
  if (!circleHitObstacles(s, ent.x, ent.y + dy, ent.r)) ent.y += dy;
  ent.x = Math.max(ent.r, Math.min(WORLD - ent.r, ent.x));
  ent.y = Math.max(ent.r, Math.min(WORLD - ent.r, ent.y));
}

function aimAt(s, wx, wy) { s.player.angle = Math.atan2(wy - s.player.y, wx - s.player.x); }

function tryShoot(s) {
  if (s.scene !== 'play') return;
  if (s.flashlight) { say(s, 'Cannot shoot while the light is on.', 1.5); return; }
  if (s.reloading > 0) return;
  if (s.fireCd > 0) return;
  if (s.ammo <= 0) { startReload(s); return; }
  s.ammo--; s.fireCd = PLAYER.fireInterval;
  const a = s.player.angle;
  s.bullets.push({
    x: s.player.x + Math.cos(a) * (s.player.r + 8),
    y: s.player.y + Math.sin(a) * (s.player.r + 8),
    vx: Math.cos(a) * PLAYER.bulletSpeed,
    vy: Math.sin(a) * PLAYER.bulletSpeed,
    life: PLAYER.bulletLife,
  });
}

function startReload(s) {
  if (s.reloading > 0 || s.ammo === PLAYER.ammoMax) return;
  s.reloading = PLAYER.reloadTime;
  say(s, 'Reloading...', PLAYER.reloadTime);
}

function setFlashlight(s, on) {
  s.flashlight = !!on;
  if (s.flashlight) say(s, 'Flashlight ON — weapon safe.', 1.2);
}

function update(s, dt) {
  if (s.scene !== 'play') return;
  s.time += dt;
  if (s.msgT > 0) s.msgT -= dt;
  if (s.waveT > 0) s.waveT -= dt;
  if (s.fireCd > 0) s.fireCd -= dt;

  // reload
  if (s.reloading > 0) {
    s.reloading -= dt;
    if (s.reloading <= 0) { s.reloading = 0; s.ammo = PLAYER.ammoMax; }
  }

  // spawns (literal timers from docs)
  s.spawnT -= dt;
  if (s.spawnT <= 0) { spawnZombie(s, 'std'); s.spawnT = ZOMBIE.std.spawnEvery; }
  s.rareT -= dt;
  if (s.rareT <= 0) { spawnZombie(s, 'rare'); s.rareT = ZOMBIE.rare.spawnEvery; }
  EXTRA_SPAWN.forEach((ex, i) => {
    if (s.score >= ex.score) {
      s.extraT[i] -= dt;
      if (s.extraT[i] <= 0) { spawnZombie(s, 'std'); s.extraT[i] = ex.every; }
    }
  });

  // waves
  for (const w of WAVES) {
    if (s.score >= w.score && s.wave < WAVES.indexOf(w) + 1) {
      s.wave = WAVES.indexOf(w) + 1;
      s.waveT = 3;
      say(s, w.label, 3);
    }
  }

  // bullets
  for (let i = s.bullets.length - 1; i >= 0; i--) {
    const b = s.bullets[i];
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    let dead = b.life <= 0 || b.x < 0 || b.y < 0 || b.x > WORLD || b.y > WORLD;
    if (!dead && circleHitObstacles(s, b.x, b.y, 3)) {
      dead = true; s.blood.push({ x: b.x, y: b.y, r: 8 + Math.random() * 14, a: 0.5 });
    }
    if (!dead) {
      for (let j = s.zombies.length - 1; j >= 0; j--) {
        const z = s.zombies[j];
        if (Math.hypot(b.x - z.x, b.y - z.y) < z.r + 4) {
          z.hp -= ZOMBIE[z.type].bulletDamage;
          s.blood.push({ x: b.x, y: b.y, r: 10 + Math.random() * 18, a: 0.7 });
          dead = true;
          if (z.hp <= 0) {
            s.score += ZOMBIE[z.type].score;
            s.kills++;
            s.blood.push({ x: z.x, y: z.y, r: 26, a: 0.8 });
            s.zombies.splice(j, 1);
          }
          break;
        }
      }
    }
    if (dead) s.bullets.splice(i, 1);
  }

  // zombies: birth heading until player in detect range, then steer to player
  const p = s.player;
  for (const z of s.zombies) {
    const zt = ZOMBIE[z.type];
    const d = Math.hypot(p.x - z.x, p.y - z.y);
    if (d < zt.detect) z.angle = Math.atan2(p.y - z.y, p.x - z.x);
    moveWithCollision(s, z, Math.cos(z.angle) * z.speed * dt, Math.sin(z.angle) * z.speed * dt);
    // touch = jumpscare = run ends
    if (Math.hypot(p.x - z.x, p.y - z.y) < z.r + p.r - 4) {
      s.scene = 'dead';
      s.highScore = Math.max(s.highScore, s.score);
      return;
    }
  }

  // blood decals fade slowly
  for (let i = s.blood.length - 1; i >= 0; i--) {
    s.blood[i].a -= dt * 0.02;
    if (s.blood[i].a <= 0) s.blood.splice(i, 1);
    if (s.blood.length > 400) s.blood.splice(0, s.blood.length - 400);
  }
}

function movePlayer(s, dx, dy, dt) {
  if (s.scene !== 'play') return;
  const n = Math.hypot(dx, dy);
  if (n > 0) moveWithCollision(s, s.player, (dx / n) * PLAYER.speed * dt, (dy / n) * PLAYER.speed * dt);
}

root.SIXROUNDSLEFT_SIM = { newGame, start, update, movePlayer, aimAt, tryShoot, startReload, setFlashlight, spawnZombie, say };
})(typeof window !== 'undefined' ? window : globalThis);
