// SIX ROUNDS LEFT — shell: input, camera-space mouse, loop
(function () {
'use strict';
const SIM = window.SIXROUNDSLEFT_SIM;
const R = window.SIXROUNDSLEFT_RENDER;
const s = SIM.newGame();

const keys = {};
const mouse = { x: 0, y: 0, wx: 0, wy: 0, down: false };
const canvas = document.getElementById('game');

function toWorld(cx, cy) {
  const cam = R.getCam();
  return { x: cx + cam.x, y: cy + cam.y };
}

window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (s.scene === 'title' && (e.key === 'Enter' || k === ' ')) { SIM.start(s); return; }
  if (s.scene === 'dead' && e.key === 'Enter') { const n = SIM.newGame(); Object.assign(s, n); SIM.start(s); return; }
  if (s.scene !== 'play') return;
  if (k === 'r') SIM.startReload(s);
  if (k === '1') SIM.setFlashlight(s, false);   // key code 49 per docs
  if (k === '2') SIM.setFlashlight(s, true);    // key code 50 per docs
  if (k === 'f') SIM.setFlashlight(s, !s.flashlight); // QoL toggle
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  const w = toWorld(mouse.x, mouse.y);
  mouse.wx = w.x; mouse.wy = w.y;
  SIM.aimAt(s, w.x, w.y);
});
canvas.addEventListener('mousedown', e => {
  if (e.button !== 0) return;
  mouse.down = true;
  if (s.scene === 'title') { SIM.start(s); return; }
  if (s.scene === 'dead') { const n = SIM.newGame(); Object.assign(s, n); SIM.start(s); return; }
  SIM.tryShoot(s);
});
window.addEventListener('mouseup', () => { mouse.down = false; });

function loop() {
  const now = performance.now();
  const dt = Math.min(0.05, (loop.last ? now - loop.last : 16) / 1000);
  loop.last = now;

  let dx = 0, dy = 0;
  if (keys['w'] || keys['arrowup']) dy -= 1;
  if (keys['s'] || keys['arrowdown']) dy += 1;
  if (keys['a'] || keys['arrowleft']) dx -= 1;
  if (keys['d'] || keys['arrowright']) dx += 1;
  SIM.movePlayer(s, dx, dy, dt);

  if (mouse.down && s.scene === 'play') SIM.tryShoot(s);
  SIM.update(s, dt);
  R.draw(s, s.scene === 'play' ? mouse : null);
  requestAnimationFrame(loop);
}
R.resize();
loop();

window.__SIXROUNDSLEFT__ = { state: s, sim: SIM };
})();
