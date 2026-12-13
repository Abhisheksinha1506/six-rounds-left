// SIX ROUNDS LEFT — canvas renderer.
// Horror top-down arena at night: moonlit grass field, dense treeline,
// wrecked cars and rocks, shambling zombie hordes, blood decals,
// flashlight cone, gothic HUD and overlays. Same draw(s, mouse) API;
// camera math unchanged (getCam() stays live for game.js).
(function (root) {
'use strict';
const D = root.SIXROUNDSLEFT_DATA;
const { WORLD, PLAYER } = D;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 0 };
let TT = 0;

function resize() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function draw(s, mouse) {
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  TT += 1 / 60;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

  const p = s.player;
  cam.x += (p.x - cw / 2 - cam.x) * 0.18;
  cam.y += (p.y - ch / 2 - cam.y) * 0.18;
  cam.x = Math.max(0, Math.min(WORLD - cw, cam.x));
  cam.y = Math.max(0, Math.min(WORLD - ch, cam.y));

  drawWorld(s, cw, ch);

  // darkness + flashlight cone
  const px = p.x - cam.x, py = p.y - cam.y;
  if (s.flashlight) {
    // warm light pool
    const pool = ctx.createRadialGradient(px, py, 20, px, py, 460);
    pool.addColorStop(0, 'rgba(0,0,0,0)');
    pool.addColorStop(0.45, 'rgba(2,4,2,0.5)');
    pool.addColorStop(1, 'rgba(0,0,0,0.94)');
    ctx.fillStyle = pool; ctx.fillRect(0, 0, cw, ch);
    // cone toward aim
    ctx.save();
    ctx.translate(px, py); ctx.rotate(p.angle);
    const fg = ctx.createRadialGradient(0, 0, 15, 0, 0, 400);
    fg.addColorStop(0, 'rgba(255,232,170,0.5)');
    fg.addColorStop(0.4, 'rgba(255,220,150,0.22)');
    fg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, 400, -0.5, 0.5); ctx.closePath(); ctx.fill();
    // cone edge glow
    ctx.strokeStyle = 'rgba(255,230,170,0.12)'; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 400, -0.5, 0.5); ctx.closePath(); ctx.stroke();
    ctx.restore();
    // flashlight source glow
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.beginPath(); ctx.arc(px, py, 3.5, 0, 7); ctx.fill();
  } else {
    const g = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.18, cw / 2, ch / 2, ch * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.92)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  }

  // reticle
  if (mouse && s.scene === 'play') {
    ctx.strokeStyle = 'rgba(255,80,80,0.9)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mouse.x - 13, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
    ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 13, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 13); ctx.lineTo(mouse.x, mouse.y - 5);
    ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 13);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,80,80,0.9)';
    ctx.fillRect(mouse.x - 1, mouse.y - 1, 2, 2);
  }

  drawHUD(s, cw, ch);
  if (s.scene === 'title') overlay('SIX ROUNDS LEFT', 'A horror zombie game where you can get a high score!', 'Click PLAY or press ENTER', s.highScore);
  if (s.scene === 'dead') overlay('YOU DIED', `Score ${s.score} — Kills ${s.kills}`, 'Press ENTER to run it back', s.highScore);
}

function drawWorld(s, cw, ch) {
  const x0 = cam.x - 80, y0 = cam.y - 80, x1 = cam.x + cw + 80, y1 = cam.y + ch + 80;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // grass — mottled night field
  ctx.fillStyle = '#0b120a'; ctx.fillRect(cam.x - 20, cam.y - 20, cw + 40, ch + 40);
  const gx0 = Math.floor((cam.x - 20) / 46) * 46, gy0 = Math.floor((cam.y - 20) / 46) * 46;
  for (let gx = gx0; gx < cam.x + cw + 20; gx += 46) {
    for (let gy = gy0; gy < cam.y + ch + 20; gy += 46) {
      const h = hash(Math.floor(gx / 46), Math.floor(gy / 46));
      if (h < 0.5) {
        ctx.fillStyle = h < 0.25 ? 'rgba(30,60,25,0.5)' : 'rgba(20,45,18,0.5)';
        ctx.fillRect(gx, gy, 46, 46);
      }
      // grass tufts
      if (h > 0.7) {
        ctx.strokeStyle = 'rgba(70,120,50,0.5)'; ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          const tx = gx + hash(i, Math.floor(gx / 46)) * 40, ty = gy + hash(i, Math.floor(gy / 46)) * 40;
          ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 2, ty - 6 - hash(i, 3) * 5); ctx.stroke();
        }
      }
    }
  }
  // dirt path noise
  for (let i = 0; i < 30; i++) {
    const dx = cam.x + hash(i, Math.floor(cam.y / 200)) * cw;
    const dy = cam.y + hash(i + 50, Math.floor(cam.x / 200)) * ch;
    ctx.fillStyle = 'rgba(60,50,35,0.25)';
    ctx.beginPath(); ctx.ellipse(dx, dy, 14 + hash(i, 1) * 20, 8 + hash(i, 2) * 12, hash(i, 3) * 3, 0, 7); ctx.fill();
  }

  // blood decals (under entities)
  for (const b of s.blood) {
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    ctx.fillStyle = `rgba(110,8,8,${b.a})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    // spatter ring
    ctx.fillStyle = `rgba(90,6,6,${b.a * 0.6})`;
    for (let i = 0; i < 4; i++) {
      const a = hash(i, Math.floor(b.x)) * 6.28, rr = b.r * (1.2 + hash(i, 2) * 0.6);
      ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr, b.r * 0.2, 0, 7); ctx.fill();
    }
  }

  // obstacles
  for (const o of s.obstacles) {
    if (o.x < x0 - 90 || o.x > x1 + 90 || o.y < y0 - 90 || o.y > y1 + 90) continue;
    if (o.kind === 'car') drawCar(o);
    else if (o.kind === 'tree') drawTree(o);
    else drawRock(o);
  }

  // zombies
  for (const z of s.zombies) {
    if (z.x < x0 || z.x > x1 || z.y < y0 || z.y > y1) continue;
    drawZombie(z);
  }

  // bullets — tracer streaks
  for (const b of s.bullets) {
    const bx = b.x, by = b.y;
    const ang = Math.atan2(b.vy || 0, b.vx || 0);
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(255,230,150,0.35)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff8dc'; ctx.beginPath(); ctx.arc(bx, by, 2, 0, 7); ctx.fill();
  }

  // player
  drawPlayer(s.player, s.fireCd > PLAYER.fireInterval * 0.55);
  ctx.restore();
}

function drawTree(o) {
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(o.x + 6, o.y + 8, o.r * 1.1, o.r * 0.7, 0, 0, 7); ctx.fill();
  // trunk
  ctx.fillStyle = '#2a1c10';
  ctx.fillRect(o.x - 3, o.y - o.r * 0.4, 6, o.r * 0.8);
  // canopy — layered blobs
  const layers = [[1, '#0e2410'], [0.72, '#143018'], [0.45, '#1d4420']];
  for (const [k, col] of layers) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(o.x - o.r * 0.15 * k, o.y - o.r * 0.35 * k, o.r * 0.85 * k, 0, 7); ctx.fill();
  }
  // moonlit rim
  ctx.strokeStyle = 'rgba(160,200,140,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(o.x - o.r * 0.2, o.y - o.r * 0.45, o.r * 0.6, Math.PI * 0.9, Math.PI * 1.5); ctx.stroke();
}
function drawCar(o) {
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.rot || 0);
  ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(-o.w / 2 + 3, -o.h / 2 + 4, o.w, o.h);
  // body — rusted sedan
  const g = ctx.createLinearGradient(-o.w / 2, 0, o.w / 2, 0);
  g.addColorStop(0, '#4a1515'); g.addColorStop(0.5, '#6a2020'); g.addColorStop(1, '#4a1515');
  ctx.fillStyle = g; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
  ctx.strokeStyle = '#2a0c0c'; ctx.lineWidth = 1.5; ctx.strokeRect(-o.w / 2, -o.h / 2, o.w, o.h);
  // cabin
  ctx.fillStyle = '#1c2028'; ctx.fillRect(-o.w * 0.28, -o.h * 0.32, o.w * 0.56, o.h * 0.5);
  ctx.fillStyle = 'rgba(120,160,200,0.3)'; ctx.fillRect(-o.w * 0.24, -o.h * 0.28, o.w * 0.2, o.h * 0.3);
  ctx.fillRect(o.w * 0.04, -o.h * 0.28, o.w * 0.2, o.h * 0.3);
  // wheels
  ctx.fillStyle = '#0a0a0a';
  ctx.fillRect(-o.w / 2 - 2, -o.h * 0.3, 5, o.h * 0.18); ctx.fillRect(o.w / 2 - 3, -o.h * 0.3, 5, o.h * 0.18);
  ctx.fillRect(-o.w / 2 - 2, o.h * 0.12, 5, o.h * 0.18); ctx.fillRect(o.w / 2 - 3, o.h * 0.12, 5, o.h * 0.18);
  // rust spots
  ctx.fillStyle = 'rgba(140,80,40,0.3)';
  ctx.beginPath(); ctx.arc(-o.w * 0.2, -o.h * 0.2, 4, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(o.w * 0.25, o.h * 0.25, 5, 0, 7); ctx.fill();
  ctx.restore();
}
function drawRock(o) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(o.x + 3, o.y + 4, o.r * 1.1, o.r * 0.8, 0, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(o.x - o.r * 0.3, o.y - o.r * 0.3, 1, o.x, o.y, o.r);
  g.addColorStop(0, '#5a5a5a'); g.addColorStop(1, '#2e2e2e');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7, rr = o.r * (0.85 + hash(i, Math.floor(o.x)) * 0.3);
    ctx.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr * 0.8);
  }
  ctx.closePath(); ctx.fill();
}
function drawZombie(z) {
  const rare = z.type === 'rare';
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(z.x, z.y + z.r * 0.8, z.r, z.r * 0.4, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.angle);
  // shamble sway
  const sway = Math.sin(TT * 5 + z.x * 0.1) * 0.12;
  ctx.rotate(sway);
  // body — tattered torso
  const bg = ctx.createRadialGradient(-z.r * 0.3, -z.r * 0.3, 1, 0, 0, z.r);
  bg.addColorStop(0, rare ? '#6a9a3a' : '#4a7a24'); bg.addColorStop(1, rare ? '#33501a' : '#243a12');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 0, z.r * 0.85, z.r, 0, 0, 7); ctx.fill();
  // torn cloth strips
  ctx.fillStyle = 'rgba(30,50,15,0.7)';
  ctx.fillRect(-z.r * 0.5, z.r * 0.4, z.r * 0.3, z.r * 0.5);
  ctx.fillRect(z.r * 0.2, z.r * 0.45, z.r * 0.35, z.r * 0.45);
  // arms reaching forward
  ctx.strokeStyle = rare ? '#5a8a30' : '#3a5a1e'; ctx.lineWidth = z.r * 0.28; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-z.r * 0.6, -z.r * 0.3); ctx.lineTo(z.r * 0.9, -z.r * 0.45); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(z.r * 0.6, -z.r * 0.3); ctx.lineTo(z.r * 0.9, z.r * 0.1); ctx.stroke();
  // head
  ctx.fillStyle = rare ? '#7aaa45' : '#557a2a';
  ctx.beginPath(); ctx.arc(z.r * 0.75, -z.r * 0.15, z.r * 0.42, 0, 7); ctx.fill();
  // glowing eyes
  ctx.fillStyle = rare ? '#a0ff60' : '#d0e060';
  ctx.beginPath(); ctx.arc(z.r * 0.85, -z.r * 0.28, z.r * 0.09, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(z.r * 0.95, -z.r * 0.05, z.r * 0.09, 0, 7); ctx.fill();
  // jaw
  ctx.fillStyle = 'rgba(20,30,10,0.8)';
  ctx.beginPath(); ctx.ellipse(z.r * 0.85, z.r * 0.1, z.r * 0.2, z.r * 0.1, 0.3, 0, 7); ctx.fill();
  // rare zombie crown spikes
  if (rare) {
    ctx.fillStyle = '#8aaa50';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(z.r * (0.6 + i * 0.15), -z.r * 0.5);
      ctx.lineTo(z.r * (0.65 + i * 0.15), -z.r * 0.85); ctx.lineTo(z.r * (0.75 + i * 0.15), -z.r * 0.5); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // hp bar for rare
  if (rare && z.hp < z.maxHp) {
    const bw = z.r * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(z.x - bw / 2, z.y - z.r - 10, bw, 4);
    ctx.fillStyle = '#8ae060'; ctx.fillRect(z.x - bw / 2, z.y - z.r - 10, bw * z.hp / z.maxHp, 4);
  }
}
function drawPlayer(p, muzzle) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 3, p.r * 1.1, p.r * 0.7, 0, 0, 7); ctx.fill();
  // legs hint
  ctx.fillStyle = '#1a2a1a'; ctx.fillRect(-p.r * 0.5, -p.r * 0.8, p.r * 0.35, p.r * 0.5);
  ctx.fillRect(p.r * 0.15, -p.r * 0.8, p.r * 0.35, p.r * 0.5);
  // torso — jacket
  const g = ctx.createRadialGradient(-4, -4, 1, 0, 0, p.r);
  g.addColorStop(0, '#3a6a8a'); g.addColorStop(1, '#1a3a52');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#0e1c28'; ctx.lineWidth = 1.5; ctx.stroke();
  // backpack
  ctx.fillStyle = '#2a4a3a'; ctx.fillRect(-p.r - 3, -p.r * 0.4, 5, p.r * 0.8);
  // arms + pistol toward aim
  ctx.strokeStyle = '#2a4a6a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-p.r * 0.3, -p.r * 0.5); ctx.lineTo(p.r * 0.8, -p.r * 0.3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-p.r * 0.3, p.r * 0.5); ctx.lineTo(p.r * 0.8, p.r * 0.3); ctx.stroke();
  // pistol
  ctx.fillStyle = '#222'; ctx.fillRect(p.r * 0.7, -3, p.r * 0.9, 5);
  ctx.fillStyle = '#444'; ctx.fillRect(p.r * 0.7, -1, p.r * 0.6, 2);
  // head
  ctx.fillStyle = '#d8b090'; ctx.beginPath(); ctx.arc(p.r * 0.35, 0, p.r * 0.42, 0, 7); ctx.fill();
  // hair
  ctx.fillStyle = '#3a2a1a'; ctx.beginPath(); ctx.arc(p.r * 0.3, 0, p.r * 0.4, Math.PI * 0.6, Math.PI * 1.4); ctx.fill();
  ctx.restore();
  // muzzle flash
  if (muzzle) {
    const mx = p.x + Math.cos(p.angle) * (p.r + 14), my = p.y + Math.sin(p.angle) * (p.r + 14);
    ctx.fillStyle = 'rgba(255,230,140,0.9)';
    ctx.beginPath(); ctx.arc(mx, my, 7, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,0.9)';
    ctx.beginPath(); ctx.arc(mx, my, 3, 0, 7); ctx.fill();
  }
}

function drawHUD(s, cw, ch) {
  const p = s.player;
  // top-left vitals
  ctx.fillStyle = 'rgba(5,8,5,0.75)'; ctx.fillRect(14, 14, 250, 60);
  ctx.strokeStyle = 'rgba(160,200,120,0.3)'; ctx.strokeRect(14.5, 14.5, 249, 59);
  ctx.fillStyle = '#c03030'; ctx.font = 'bold 17px monospace'; ctx.textAlign = 'left';
  ctx.fillText(`Zombies Killed: ${s.kills}`, 24, 38);
  ctx.fillStyle = '#8aa88a'; ctx.font = '12px monospace';
  ctx.fillText(`High Score: ${Math.max(s.highScore, s.score)}`, 24, 58);
  // ammo — bottom right styled
  ctx.fillStyle = 'rgba(5,8,5,0.75)'; ctx.fillRect(cw - 190, 14, 176, 60);
  ctx.strokeStyle = 'rgba(160,200,120,0.3)'; ctx.strokeRect(cw - 189.5, 14.5, 175, 59);
  ctx.fillStyle = '#e8d8a0'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'right';
  ctx.fillText(`${s.ammo}/${PLAYER.ammoMax}`, cw - 24, 42);
  if (s.reloading > 0) {
    ctx.fillStyle = '#ff9040'; ctx.font = 'bold 12px monospace';
    ctx.fillText('RELOADING', cw - 24, 60);
  }
  ctx.fillStyle = s.flashlight ? '#ffe9a0' : '#667'; ctx.font = '12px monospace';
  ctx.fillText(s.flashlight ? '◉ LIGHT: ON' : '○ LIGHT: OFF', cw - 24, 76);
  // wave banner
  if (s.waveT > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(cw / 2 - 200, ch / 2 - 80, 400, 110);
    ctx.fillStyle = '#ff5040'; ctx.font = 'bold 58px monospace';
    ctx.globalAlpha = Math.min(1, s.waveT);
    ctx.shadowColor = '#c02020'; ctx.shadowBlur = 18;
    ctx.fillText(D.WAVES[s.wave - 1] ? D.WAVES[s.wave - 1].label : '', cw / 2, ch / 2 - 28);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  if (s.msgT > 0 && s.msg !== (D.WAVES[s.wave - 1] ? D.WAVES[s.wave - 1].label : '')) {
    ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(cw / 2 - 160, ch - 66, 320, 30);
    ctx.fillStyle = '#e8d8a0'; ctx.font = '15px monospace';
    ctx.fillText(s.msg, cw / 2, ch - 45);
  }
}

function overlay(title, sub, prompt, high) {
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  // horror backdrop — fog + silhouette treeline
  const g = ctx.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, '#050805'); g.addColorStop(0.7, '#0a1208'); g.addColorStop(1, '#060a05');
  ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  // moon
  ctx.fillStyle = '#d8d8c0'; ctx.beginPath(); ctx.arc(cw * 0.8, ch * 0.18, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#0a1208'; ctx.beginPath(); ctx.arc(cw * 0.8 - 9, ch * 0.18 - 7, 26, 0, 7); ctx.fill();
  // treeline silhouette
  ctx.fillStyle = '#040704';
  for (let x = 0; x < cw; x += 26) {
    const th = 40 + hash(x, 3) * 70;
    ctx.beginPath(); ctx.moveTo(x, ch); ctx.lineTo(x + 13, ch - th); ctx.lineTo(x + 26, ch); ctx.closePath(); ctx.fill();
  }
  // fog
  ctx.fillStyle = 'rgba(140,160,140,0.06)';
  for (let i = 0; i < 4; i++) {
    const fy = ch * (0.55 + i * 0.1);
    ctx.beginPath(); ctx.ellipse(cw * 0.5 + Math.sin(TT + i) * 60, fy, cw * 0.45, 18, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a02020'; ctx.font = 'bold 60px Georgia';
  ctx.shadowColor = '#601010'; ctx.shadowBlur = 24;
  ctx.fillText(title, cw / 2, ch / 2 - 70);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c8c8b8'; ctx.font = 'italic 18px Georgia';
  ctx.fillText(sub, cw / 2, ch / 2 - 24);
  ctx.fillStyle = '#e8d8a0'; ctx.font = 'bold 16px monospace';
  const pulse = 0.6 + 0.4 * Math.sin(TT * 3);
  ctx.globalAlpha = pulse;
  ctx.fillText(prompt, cw / 2, ch / 2 + 34);
  ctx.globalAlpha = 1;
  if (high > 0) { ctx.fillStyle = '#887'; ctx.font = '14px monospace'; ctx.fillText(`High score: ${high}`, cw / 2, ch / 2 + 74); }
}

root.SIXROUNDSLEFT_RENDER = { draw, resize, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
