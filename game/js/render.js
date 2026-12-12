// SIX ROUNDS LEFT — canvas renderer: dark top-down arena, flashlight cone,
// reticle, blood decals, HUD (kills / high / ammo / wave banner)
(function (root) {
'use strict';
const D = root.SIXROUNDSLEFT_DATA;
const { WORLD, PLAYER } = D;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let cam = { x: 0, y: 0 };

function resize() {
  canvas.width = canvas.clientWidth * devicePixelRatio;
  canvas.height = canvas.clientHeight * devicePixelRatio;
}

function draw(s, mouse) {
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

  // camera follows player (ScrollTo equivalent)
  const p = s.player;
  cam.x += (p.x - cw / 2 - cam.x) * 0.18;
  cam.y += (p.y - ch / 2 - cam.y) * 0.18;
  cam.x = Math.max(0, Math.min(WORLD - cw, cam.x));
  cam.y = Math.max(0, Math.min(WORLD - ch, cam.y));

  // ground
  ctx.fillStyle = '#0a0d08';
  ctx.fillRect(0, 0, cw, ch);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  const x0 = cam.x - 60, y0 = cam.y - 60, x1 = cam.x + cw + 60, y1 = cam.y + ch + 60;

  // blood decals
  for (const b of s.blood) {
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    ctx.fillStyle = `rgba(120,10,10,${b.a})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
  }

  // obstacles: trees dark green blobs, car red-brown box, rocks grey
  for (const o of s.obstacles) {
    if (o.x < x0 - 80 || o.x > x1 + 80 || o.y < y0 - 80 || o.y > y1 + 80) continue;
    if (o.kind === 'car') {
      ctx.save(); ctx.translate(o.x, o.y);
      ctx.fillStyle = '#5a1f1f'; ctx.fillRect(-o.w / 2, -o.h / 2, o.w, o.h);
      ctx.fillStyle = '#2a1212'; ctx.fillRect(-o.w / 2 + 8, -o.h / 2 + 8, o.w - 16, o.h - 16);
      ctx.restore();
    } else if (o.kind === 'tree') {
      ctx.fillStyle = '#12300f';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1d4a1a';
      ctx.beginPath(); ctx.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.6, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = '#3a3a3a';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // zombies
  for (const z of s.zombies) {
    if (z.x < x0 || z.x > x1 || z.y < y0 || z.y > y1) continue;
    ctx.fillStyle = z.type === 'rare' ? '#4a7a2a' : '#3f6b1f';
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8e8b0';
    ctx.beginPath(); ctx.arc(z.x - 4, z.y - 3, 2.4, 0, Math.PI * 2); ctx.arc(z.x + 4, z.y - 3, 2.4, 0, Math.PI * 2); ctx.fill();
    // facing tick
    ctx.strokeStyle = '#1a2a10'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(z.x, z.y);
    ctx.lineTo(z.x + Math.cos(z.angle) * (z.r + 6), z.y + Math.sin(z.angle) * (z.r + 6)); ctx.stroke();
  }

  // bullets
  ctx.fillStyle = '#ffe9a0';
  for (const b of s.bullets) {
    ctx.fillRect(b.x - 3, b.y - 1.5, 7, 3);
  }

  // player: body + gun along aim angle
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#2a4a6a';
  ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a2a3a';
  ctx.fillRect(p.r - 4, -3, 16, 6);           // pistol
  ctx.restore();
  ctx.fillStyle = '#d8d8e0';
  ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();

  ctx.restore();

  // darkness + flashlight cone
  if (s.flashlight) {
    const px = p.x - cam.x, py = p.y - cam.y;
    const g = ctx.createRadialGradient(px, py, 40, px, py, 420);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.45)');
    g.addColorStop(1, 'rgba(0,0,0,0.9)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    // warm cone toward aim
    ctx.save();
    ctx.translate(px, py); ctx.rotate(p.angle);
    const fg = ctx.createRadialGradient(0, 0, 10, 0, 0, 380);
    fg.addColorStop(0, 'rgba(255,230,160,0.35)');
    fg.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, 380, -0.45, 0.45); ctx.closePath(); ctx.fill();
    ctx.restore();
  } else {
    const g = ctx.createRadialGradient(cw / 2, ch / 2, ch * 0.2, cw / 2, ch / 2, ch * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0.15)');
    g.addColorStop(1, 'rgba(0,0,0,0.88)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
  }

  // reticle
  if (mouse) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(mouse.x - 14, mouse.y); ctx.lineTo(mouse.x - 5, mouse.y);
    ctx.moveTo(mouse.x + 5, mouse.y); ctx.lineTo(mouse.x + 14, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 14); ctx.lineTo(mouse.x, mouse.y - 5);
    ctx.moveTo(mouse.x, mouse.y + 5); ctx.lineTo(mouse.x, mouse.y + 14);
    ctx.stroke();
  }

  // HUD
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'left';
  ctx.fillText(`Zombies Killed: ${s.kills}`, 20, 34);
  ctx.fillText(`High Score: ${Math.max(s.highScore, s.score)}`, 20, 60);
  ctx.textAlign = 'right';
  ctx.fillText(`${s.ammo}/${PLAYER.ammoMax}${s.reloading > 0 ? '  RELOADING' : ''}`, cw - 20, 34);
  ctx.fillStyle = s.flashlight ? '#ffe9a0' : '#888';
  ctx.fillText(s.flashlight ? 'LIGHT: ON' : 'LIGHT: OFF', cw - 20, 60);

  // wave banner
  if (s.waveT > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5040'; ctx.font = 'bold 64px monospace';
    ctx.globalAlpha = Math.min(1, s.waveT);
    ctx.fillText(D.WAVES[s.wave - 1] ? D.WAVES[s.wave - 1].label : '', cw / 2, ch / 2 - 40);
    ctx.globalAlpha = 1;
  }
  if (s.msgT > 0 && s.msg !== D.WAVES[s.wave - 1]?.label) {
    ctx.textAlign = 'center'; ctx.fillStyle = '#e8d8a0'; ctx.font = '16px monospace';
    ctx.fillText(s.msg, cw / 2, ch - 40);
  }

  // overlays
  if (s.scene === 'title') overlay(s, 'SIX ROUNDS LEFT', 'A horror zombie game where you can get a high score!', 'Click PLAY or press ENTER');
  if (s.scene === 'dead') overlay(s, 'YOU DIED', `Score ${s.score} — Kills ${s.kills}`, 'Press ENTER to run it back');
}

function overlay(s, title, sub, prompt) {
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  ctx.fillStyle = 'rgba(0,0,0,0.88)'; ctx.fillRect(0, 0, cw, ch);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c03030'; ctx.font = 'bold 64px monospace';
  ctx.fillText(title, cw / 2, ch / 2 - 60);
  ctx.fillStyle = '#ccc'; ctx.font = '18px monospace';
  ctx.fillText(sub, cw / 2, ch / 2);
  ctx.fillStyle = '#e8d8a0'; ctx.font = '16px monospace';
  ctx.fillText(prompt, cw / 2, ch / 2 + 50);
  if (s.highScore > 0) { ctx.fillStyle = '#888'; ctx.fillText(`High score: ${s.highScore}`, cw / 2, ch / 2 + 90); }
}

root.SIXROUNDSLEFT_RENDER = { draw, resize, getCam: () => cam };
})(typeof window !== 'undefined' ? window : globalThis);
