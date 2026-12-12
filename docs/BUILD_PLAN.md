# Build Plan — SIX ROUNDS LEFT

Source: SIX ROUNDS LEFT v1.0.7 — Construct 2 export wrapped in Node-WebKit.
Full compiled project model (data.js, 94KB) plus sprites/audio survive;
event sheets are numeric-encoded but the generated docs decoded them:

- 3000x3000 arena, ScrollTo camera, three layouts (Start/Main/Highscores)
- Player: 8Direction WASD, mouse aim, pistol (ammo 6, R reload 3.8s),
  flashlight via keys 1(off)/2(on) — disables shooting while lit
- Zombies: std every 7s + score-gated 20s rolls at score>=10/20/30,
  rare every 70s; spawn uniform 80-2900; chase inside 300/400px else
  mill on birth heading; kill +1/+5; touch = jumpscare = run ends
- Trees + car are Solid: block movement and bullets
- Waves banners at score 10/20/30 (~3s), "Zombies Killed"/"High
  Score"/ammo HUD, reticle follows mouse, blood splats, feet audio

Sprite/audio assets from package.nw are NOT redistributed (license); geometric stand-ins used instead.
