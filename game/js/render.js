// SIX ROUNDS LEFT — canvas renderer.
// A moonlit clearing seen from above: textured grass, pines with layered
// canopies, mossy boulders and a burnt-out car. Zombies shamble with arms
// out (the rare ones are bigger and glow sickly purple), bullets leave
// tracers, shots flash, blood splats stay on the ground, and the dark is
// cut by moonlight or the flashlight cone. The HUD shows kills, high score,
// six bullet icons with a reload ring, and the light switch. Reads the
// state and draws it; it never changes the rules.
//
// One CSS pixel is one world unit and the camera works as before, because
// game.js turns mouse positions into world positions with getCam().
(function (root) {
'use strict';
const D = root.SIXROUNDSLEFT_DATA;
const { WORLD, PLAYER } = D;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TAU = Math.PI * 2;
const FONT = "'Trebuchet MS',Verdana,sans-serif";
const MAX_RATIO = 2;
const calmQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let cam = { x: 0, y: 0 };
const look = { last: 0, ammo: PLAYER.ammoMax, flash: 0 };
const mask = document.createElement('canvas');
const mctx = mask.getContext('2d');

/** Kept for game.js; the canvas is sized every frame in draw(). */
function resize() {}

/** Sizes the canvas to the window at device resolution, 1 world unit per CSS pixel. */
function begin() {
  const ratio = Math.min(MAX_RATIO, root.devicePixelRatio || 1);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  const pw = Math.max(1, Math.round(cw * ratio)), ph = Math.max(1, Math.round(ch * ratio));
  if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
  const v = FX.view, now = performance.now() / 1000;
  v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now;
  v.t += v.dt; v.calm = calmQuery.matches;
  v.k = ratio; v.x = 0; v.y = 0; v.w = cw; v.h = ch;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  return { v, cw, ch, ratio };
}

// ---------- world pieces ----------
function paintGrass(g) {
  g.fillStyle = '#1a2f17'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = i % 4 ? 'rgba(80,130,60,.4)' : 'rgba(0,0,0,.35)'; g.lineWidth = 1;
    const x = FX.rnd(i) * 256, y = FX.rnd(i * 3) * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + FX.rnd(i * 5) * 3 - 1.5, y - 4); g.stroke();
  }
  for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(40,30,15,.35)'; FX.disc(g, FX.rnd(i * 9) * 256, FX.rnd(i * 13) * 256, 6 + FX.rnd(i) * 14, 4 + FX.rnd(i * 2) * 8); g.fill(); }
}
function splat(b) {
  ctx.fillStyle = `rgba(110,8,8,${b.a})`;
  const seed = Math.floor(b.x * 7 + b.y * 13);
  FX.disc(ctx, b.x, b.y, b.r, b.r * 0.8); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = FX.rnd(seed + i) * TAU, d = b.r * (0.8 + FX.rnd(seed + i * 3) * 0.7);
    FX.disc(ctx, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, b.r * (0.15 + FX.rnd(seed + i * 5) * 0.2)); ctx.fill();
  }
}
function tree(o) {
  FX.shadow(ctx, o.x + 10, o.y + 12, o.r * 1.1, o.r * 0.7, 0.45);
  for (let i = 0; i < 3; i++) {
    const r = o.r * (1 - i * 0.25), oy = -i * 4;
    const pts = []; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + i; const rr = r * (k % 2 ? 0.78 : 1); pts.push(o.x + Math.cos(a) * rr, o.y + oy + Math.sin(a) * rr); }
    FX.poly(ctx, pts); ctx.fillStyle = ['#0e260c', '#143312', '#1b4318'][i]; ctx.fill();
  }
  ctx.fillStyle = 'rgba(180,220,170,.08)'; FX.disc(ctx, o.x - o.r * 0.3, o.y - o.r * 0.35, o.r * 0.3); ctx.fill();
}
function rock(o) {
  FX.shadow(ctx, o.x + 6, o.y + 8, o.r, o.r * 0.6, 0.45);
  const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; const rr = o.r * (0.85 + FX.rnd(o.x + k) * 0.2); pts.push(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr); }
  FX.poly(ctx, pts); FX.ink(ctx, FX.fade(ctx, o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r, ['#6b6e70', '#3b3d3e', '#232425']), 2, '#151616');
  ctx.fillStyle = 'rgba(80,120,60,.45)'; FX.disc(ctx, o.x - o.r * 0.2, o.y - o.r * 0.45, o.r * 0.45, o.r * 0.2); ctx.fill();
}
function car(o) {
  ctx.save(); ctx.translate(o.x, o.y);
  FX.shadow(ctx, 8, 10, o.w * 0.55, o.h * 0.6, 0.5);
  FX.box(ctx, -o.w / 2, -o.h / 2, o.w, o.h, 14); FX.ink(ctx, FX.fade(ctx, 0, -o.h / 2, 0, o.h / 2, ['#6a2a20', '#3e1712', '#241008']), 2, '#120806');
  FX.box(ctx, -o.w / 2 + 26, -o.h / 2 + 7, 38, o.h - 14, 6); FX.ink(ctx, '#151a1e', 1.5, '#050607');
  ctx.strokeStyle = 'rgba(200,220,230,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-o.w / 2 + 30, -o.h / 2 + 10); ctx.lineTo(-o.w / 2 + 48, 4); ctx.lineTo(-o.w / 2 + 40, o.h / 2 - 10); ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,.45)'; FX.disc(ctx, 20, -6, 16, 10); ctx.fill();                       // scorch
  for (const [x, y] of [[-o.w / 2 + 16, -o.h / 2 - 2], [o.w / 2 - 22, -o.h / 2 - 2], [-o.w / 2 + 16, o.h / 2 - 4], [o.w / 2 - 22, o.h / 2 - 4]]) { ctx.fillStyle = '#0a0a0a'; ctx.fillRect(x, y, 10, 6); }
  ctx.restore();
}
function zombie(z, t) {
  const rare = z.type === 'rare', r = z.r;
  FX.shadow(ctx, z.x + 4, z.y + 6, r, r * 0.6, 0.45);
  if (rare) FX.glow(ctx, z.x, z.y, r * 2.2, '#b388ff', 0.25 + Math.sin(t * 4) * 0.08);
  ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.angle);
  const sway = FX.view.calm ? 0 : Math.sin(t * 6 + z.x * 0.01) * 3;
  const skin = rare ? '#8e9b6a' : '#6f8f4a', shirt = rare ? '#3f2a52' : '#3a3f2a';
  for (const s of [-1, 1]) { FX.box(ctx, 0, s * r * 0.55 - 3 + (s > 0 ? sway : -sway) * 0.4, r * 1.2, 6, 3); FX.ink(ctx, skin, 1.2, '#14200c'); }   // arms reaching
  FX.disc(ctx, 0, 0, r * 0.7, r); FX.ink(ctx, shirt, 1.6, '#0b0d08');                               // shoulders
  ctx.fillStyle = 'rgba(120,10,10,.55)'; FX.disc(ctx, -2, r * 0.3, 4, 3); ctx.fill();
  FX.disc(ctx, 2, 0, r * 0.52); FX.ink(ctx, skin, 1.4, '#14200c');                                   // head
  ctx.fillStyle = '#2b3a1a'; FX.disc(ctx, -2, -1, r * 0.35, r * 0.45); ctx.fill();                   // hair patch
  for (const s of [-1, 1]) { FX.disc(ctx, r * 0.35, s * 3.5, 2.2); ctx.fillStyle = rare ? '#e1bee7' : '#e6f0b8'; ctx.fill(); }
  ctx.restore();
  if (rare && z.hp < D.ZOMBIE.rare.hp) FX.bar(ctx, z.x - 14, z.y - r - 12, 28, 5, z.hp / D.ZOMBIE.rare.hp, ['#e1bee7', '#8e24aa']);
}
function survivor(p) {
  FX.shadow(ctx, p.x + 4, p.y + 6, p.r, p.r * 0.6, 0.45);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  FX.box(ctx, 4, -5, 16, 10, 4); FX.ink(ctx, '#d7b49a', 1.2, '#1a120c');                             // arms forward
  FX.box(ctx, 16, -2.5, 12, 5, 1.5); FX.ink(ctx, '#263238', 1, '#000');                              // pistol
  FX.disc(ctx, 0, 0, p.r * 0.72, p.r); FX.ink(ctx, '#2f5577', 1.6, '#0a1520');                       // jacket
  FX.disc(ctx, 2, 0, p.r * 0.5); FX.ink(ctx, '#d7b49a', 1.2, '#1a120c');                             // head
  FX.disc(ctx, 0, 0, p.r * 0.5, p.r * 0.42); ctx.fillStyle = '#3e2723'; ctx.fill();                  // hair
  ctx.restore();
}

// ---------- light ----------
function darkness(s, sx, sy, cw, ch, ratio) {
  const pw = canvas.width, ph = canvas.height;
  if (mask.width !== pw || mask.height !== ph) { mask.width = pw; mask.height = ph; }
  mctx.setTransform(ratio, 0, 0, ratio, 0, 0); mctx.globalCompositeOperation = 'source-over';
  mctx.clearRect(0, 0, cw, ch);
  mctx.fillStyle = 'rgba(2,4,12,.86)'; mctx.fillRect(0, 0, cw, ch);
  mctx.globalCompositeOperation = 'destination-out';
  const hole = (r0, r1, a) => { const g = mctx.createRadialGradient(sx, sy, r0, sx, sy, r1); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); mctx.fillStyle = g; mctx.fillRect(0, 0, cw, ch); };
  hole(30, Math.max(cw, ch) * 0.5, 0.8);                                 // moonlight around the player
  if (s.flashlight) {
    const a = s.player.angle, R = 420;
    const g = mctx.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.8, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = g; mctx.beginPath(); mctx.moveTo(sx, sy); mctx.arc(sx, sy, R, a - 0.45, a + 0.45); mctx.closePath(); mctx.fill();
    hole(0, 70, 0.8);
  }
  if (look.flash > 0) hole(0, 260, look.flash * 6);                        // muzzle flash lights the area
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(mask, 0, 0); ctx.restore();
  if (s.flashlight) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const a = s.player.angle, g = ctx.createRadialGradient(sx, sy, 10, sx, sy, 380); g.addColorStop(0, 'rgba(255,230,160,.22)'); g.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.arc(sx, sy, 380, a - 0.45, a + 0.45); ctx.closePath(); ctx.fill(); ctx.restore();
  }
}

// ---------- HUD ----------
function hud(s, cw, ch, t) {
  FX.box(ctx, 14, 14, 220, 58, 12); FX.ink(ctx, 'rgba(8,8,10,.7)', 1.2, 'rgba(255,255,255,.18)');
  FX.text(ctx, '☠', 34, 48, { size: 26, weight: 900, font: FONT, color: '#e0e0e0' });
  FX.text(ctx, `${s.kills}`, 56, 46, { size: 26, weight: 900, font: FONT, align: 'left', color: '#fff' });
  FX.text(ctx, 'ZOMBIES KILLED', 100, 34, { size: 10, weight: 900, font: FONT, align: 'left', color: '#9e9e9e' });
  FX.text(ctx, `HIGH ${Math.max(s.highScore, s.score)}`, 100, 54, { size: 14, weight: 900, font: FONT, align: 'left', color: '#ffd54f' });
  const narrow = cw < 520;                                                 // phones: ammo panel on a second row
  const x0 = narrow ? 14 : cw - 14 - 262;
  ctx.save(); if (narrow) ctx.translate(0, 66);
  FX.box(ctx, x0, 14, 262, 58, 12); FX.ink(ctx, 'rgba(8,8,10,.7)', 1.2, 'rgba(255,255,255,.18)');
  for (let i = 0; i < PLAYER.ammoMax; i++) {                               // six rounds
    const x = x0 + 18 + i * 18, full = i < s.ammo;
    FX.box(ctx, x, 26, 10, 24, 4); FX.ink(ctx, full ? FX.fade(ctx, x, 0, x + 10, 0, ['#ffe082', '#c79100']) : 'rgba(255,255,255,.06)', 1, full ? '#5d4000' : 'rgba(255,255,255,.25)');
    if (full) { ctx.fillStyle = '#b87333'; ctx.fillRect(x + 1, 40, 8, 9); }
  }
  if (s.reloading > 0) {
    const k = 1 - s.reloading / PLAYER.reloadTime, cx = x0 + 138, cy = 43;
    ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.lineWidth = 4; FX.disc(ctx, cx, cy, 12); ctx.stroke();
    ctx.strokeStyle = '#ffd54f'; ctx.beginPath(); ctx.arc(cx, cy, 12, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.stroke();
    FX.text(ctx, 'RELOAD', cx + 20, cy + 4, { size: 11, weight: 900, font: FONT, align: 'left', color: '#ffd54f' });
  } else {
    FX.text(ctx, `${s.ammo}/${PLAYER.ammoMax}`, x0 + 128, 48, { size: 16, weight: 900, font: FONT, align: 'left', color: '#fff' });
  }
  const on = s.flashlight;
  FX.box(ctx, x0 + 208, 30, 42, 26, 13); FX.ink(ctx, on ? '#ffe9a0' : '#303030', 1.2, on ? '#c79100' : '#666');
  FX.disc(ctx, on ? x0 + 237 : x0 + 221, 43, 9); FX.ink(ctx, on ? '#fff' : '#9e9e9e', 1, '#000');
  FX.text(ctx, on ? 'LIGHT' : 'GUN', x0 + 229, 24, { size: 9, weight: 900, font: FONT, color: on ? '#ffe9a0' : '#9e9e9e' });
  ctx.restore();
  if (s.waveT > 0 && D.WAVES[s.wave - 1]) {
    ctx.globalAlpha = Math.min(1, s.waveT);
    FX.text(ctx, D.WAVES[s.wave - 1].label.toUpperCase(), cw / 2, ch / 2 - 40, { size: 72, weight: 900, font: FONT, color: '#ff3d2e', line: '#000', width: 10 });
    ctx.globalAlpha = 1;
  }
  if (s.msgT > 0 && s.msg !== D.WAVES[s.wave - 1]?.label) {
    ctx.globalAlpha = Math.min(1, s.msgT * 2);
    ctx.font = `700 16px ${FONT}`; const w = ctx.measureText(s.msg).width + 34;
    FX.box(ctx, cw / 2 - w / 2, ch - 64, w, 32, 16); FX.ink(ctx, 'rgba(8,8,10,.8)', 1.2, 'rgba(232,216,160,.5)');
    FX.text(ctx, s.msg, cw / 2, ch - 42.5, { size: 16, weight: 700, font: FONT, color: '#e8d8a0' });
    ctx.globalAlpha = 1;
  }
}
function reticle(m, s) {
  const col = s.flashlight ? 'rgba(255,233,160,.6)' : s.reloading > 0 ? 'rgba(255,213,79,.9)' : 'rgba(255,255,255,.9)';
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 4; FX.disc(ctx, m.x, m.y, 11); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 1.8; FX.disc(ctx, m.x, m.y, 11); ctx.stroke();
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.moveTo(m.x + dx * 6, m.y + dy * 6); ctx.lineTo(m.x + dx * 16, m.y + dy * 16); }
  ctx.stroke();
  FX.disc(ctx, m.x, m.y, 1.5); ctx.fillStyle = '#ff5252'; ctx.fill();
}

function draw(s, mouse) {
  const { v, cw, ch, ratio } = begin(), t = v.t;
  const p = s.player;
  if (s.ammo < look.ammo) look.flash = 0.08;                               // a shot was fired
  look.ammo = s.ammo; look.flash = Math.max(0, look.flash - v.dt);

  // camera follows player (same rule game.js relies on)
  cam.x += (p.x - cw / 2 - cam.x) * 0.18;
  cam.y += (p.y - ch / 2 - cam.y) * 0.18;
  cam.x = Math.max(0, Math.min(WORLD - cw, cam.x));
  cam.y = Math.max(0, Math.min(WORLD - ch, cam.y));

  ctx.fillStyle = '#050805'; ctx.fillRect(0, 0, cw, ch);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  const x0 = cam.x - 60, y0 = cam.y - 60, x1 = cam.x + cw + 60, y1 = cam.y + ch + 60;
  const grass = ctx.createPattern(FX.layer('grass', 256, 256, paintGrass, ratio), 'repeat');
  grass.setTransform(new DOMMatrix().scale(1 / ratio));                    // the tile is drawn at device resolution
  ctx.fillStyle = grass;
  ctx.fillRect(Math.max(0, x0), Math.max(0, y0), Math.min(WORLD, x1) - Math.max(0, x0), Math.min(WORLD, y1) - Math.max(0, y0));
  ctx.strokeStyle = '#2a1d12'; ctx.lineWidth = 8; ctx.strokeRect(-4, -4, WORLD + 8, WORLD + 8);   // the fence at the edge

  for (const b of s.blood) if (b.x > x0 && b.x < x1 && b.y > y0 && b.y < y1) splat(b);
  for (const o of s.obstacles) {
    if (o.x < x0 - 80 || o.x > x1 + 80 || o.y < y0 - 80 || o.y > y1 + 80) continue;
    if (o.kind === 'car') car(o); else if (o.kind === 'rock') rock(o);
  }
  for (const z of s.zombies) if (z.x > x0 && z.x < x1 && z.y > y0 && z.y < y1) zombie(z, t);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const b of s.bullets) {
    const a = Math.atan2(b.vy || 0, b.vx || 1);
    ctx.strokeStyle = 'rgba(255,220,120,.85)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - Math.cos(a) * 22, b.y - Math.sin(a) * 22); ctx.stroke();
    FX.glow(ctx, b.x, b.y, 8, '#ffe9a0', 0.6);
  }
  ctx.restore();
  survivor(p);
  if (look.flash > 0) {
    const mx = p.x + Math.cos(p.angle) * 30, my = p.y + Math.sin(p.angle) * 30;
    FX.glow(ctx, mx, my, 26, '#ffecb3', 0.9);
  }
  for (const o of s.obstacles) if (o.kind === 'tree' && !(o.x < x0 - 80 || o.x > x1 + 80 || o.y < y0 - 80 || o.y > y1 + 80)) tree(o);   // canopies over everything
  ctx.restore();

  darkness(s, p.x - cam.x, p.y - cam.y, cw, ch, ratio);
  FX.vignette(ctx, 0.55);
  if (mouse && (mouse.x || mouse.y)) reticle(mouse, s);                  // no reticle until the mouse has moved
  if (s.scene === 'play') hud(s, cw, ch, t);
  if (s.scene === 'title') overlay(s, 'SIX ROUNDS LEFT', 'A horror zombie game where you can get a high score!', 'Click or press Enter to play');
  if (s.scene === 'dead') overlay(s, 'YOU DIED', `Score ${s.score} — Kills ${s.kills}`, 'Press Enter or click to run it back');
}

function overlay(s, title, sub, prompt) {
  const v = FX.view, cw = v.w, ch = v.h;
  ctx.fillStyle = s.scene === 'dead' ? 'rgba(40,0,0,.78)' : 'rgba(0,0,0,.72)'; ctx.fillRect(0, 0, cw, ch);
  if (s.scene === 'title') {
    FX.glow(ctx, cw * 0.82, ch * 0.16, 90, '#e3f2fd', 0.35);
    FX.disc(ctx, cw * 0.82, ch * 0.16, 30); ctx.fillStyle = '#eceff1'; ctx.fill();
    FX.disc(ctx, cw * 0.82 + 12, ch * 0.16 - 6, 27); ctx.fillStyle = 'rgba(0,0,0,.88)'; ctx.fill();
  }
  if (s.scene === 'title') {                                               // bullets fanned under the title
    for (let i = 0; i < 6; i++) {
      const a = -0.5 + i * 0.2, x = cw / 2 + Math.sin(a) * 160, y = ch / 2 - 150 + (1 - Math.cos(a)) * 160;
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      FX.box(ctx, -6, -18, 12, 34, 5); FX.ink(ctx, FX.fade(ctx, -6, 0, 6, 0, ['#ffe082', '#c79100']), 1.2, '#4a3300');
      ctx.fillStyle = '#b87333'; ctx.fillRect(-5, 4, 10, 11); ctx.restore();
    }
  }
  FX.text(ctx, title, cw / 2, ch / 2 - 40, { size: Math.min(84, cw / 9), weight: 900, font: FONT, color: '#e53935', line: '#000', width: 10 });
  FX.text(ctx, sub, cw / 2, ch / 2 + 6, { size: 18, weight: 700, font: FONT, color: '#e0e0e0', fit: cw - 40 });
  ctx.globalAlpha = v.calm ? 1 : 0.65 + Math.sin(v.t * 3) * 0.35;
  FX.text(ctx, prompt, cw / 2, ch / 2 + 52, { size: 18, weight: 900, font: FONT, color: '#ffe9a0' });
  ctx.globalAlpha = 1;
  if (s.scene === 'title') ['WASD move · mouse aim · click shoot · R reload', 'F / 1 / 2 flashlight — you cannot shoot with the light on']
    .forEach((l, i) => FX.text(ctx, l, cw / 2, ch / 2 + 96 + i * 22, { size: 14, weight: 700, font: FONT, color: '#9e9e9e' }));
  if (s.highScore > 0) FX.text(ctx, `High score: ${s.highScore}`, cw / 2, ch / 2 + (s.scene === 'title' ? 150 : 92), { size: 15, weight: 900, font: FONT, color: '#ffd54f' });
}

root.SIXROUNDSLEFT_RENDER = { draw, resize, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
