# Six Rounds Left

![Concept art: A lone soldier by an abandoned car shines a flashlight into a treeline full of shambling zombies.](docs/concept-art.svg)

Zombie survival shooter with six shots per reload, a flashlight and waves that grow with your score.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://six-rounds-left.vercel.app

![six-rounds-left Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["resize, begin, paintGrass, splat"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Local Runtime"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Faithful zombie AI**: each zombie is born facing a random
  0–360° heading and mills forward until the player enters its
  detection range (300 px standard, 400 px rare), then steers
  directly at you forever — no losing interest, no searching
- **Score-driven spawn economy**: a standard zombie every 7 seconds,
  extra rolls every 20 seconds unlocked at score 10/20/30, and a rare
  "elite" every 70 seconds worth +5 and 50 HP (two hits)
- **Flashlight trade-off**: keys 1 (off) / 2 (on), plus F to toggle.
  Light reveals the dark arena but disables your weapon while lit
- **HUD**: Zombies Killed, High Score, ammo counter "x/6", light
  status, reticle that follows the mouse

## How to Play / Controls

- **WASD or arrow keys** — move (8-direction, camera follows)
- **Mouse** — aim; the reticle tracks the cursor
- **Click / hold LMB** — fire the pistol
- **R** — reload (3.8 s, refills to 6)
- **1 / 2** — flashlight OFF / ON (as decoded: key codes 49/50);
  **F** — toggle for convenience
- **ENTER** — start from title, restart after death

The flashlight is the central tension: you need it to see the dark
arena, but while it is on you cannot shoot — and zombies keep coming.
Tap it on to check your surroundings, off to fight. Reloading locks
you up for 3.8 seconds, so learn to reload before the magazine hits
zero.

## Getting Started / Run

No build step, no dependencies.

```sh
open game/index.html            # macOS
# or
python3 -m http.server 8000     # then http://localhost:8000/game/
```

## Verification

```sh
node game/tests/smoke.js        # 25 headless sim checks
node --check game/js/*.js       # syntax lint
```

The smoke suite exercises the decoded rules directly: spawn timers,
birth-heading vs chase behavior at the 300 px threshold, ammo and
reload timing, flashlight blocking fire, kill scoring (+1/+5), wave
thresholds, obstacle collision for player and bullets, zombie-touch
death, blood decals, extra spawn rolls, and high-score tracking.

## Game Content

- **Arena**: 3000×3000 world, ~47 solid obstacles (trees, rocks,
  one car), camera follows player
- **Zombies**: standard (speed ~68 px/s, detect 300 px, +1) and rare
  (speed ~92 px/s, detect 400 px, +5, 50 HP)
- **Spawns**: standard every 7 s; extras every 20 s gated at score
  10/20/30; rare every 70 s; spawn zone uniform 80–2900 px, minimum
  350 px from player
- **Player**: ~210 px/s, 14 px radius, 6 ammo, 3.8 s reload
- **Waves**: banners at score 10, 20, 30

## Project Structure

```
game/
  index.html          canvas shell
  js/data.js          constants, waves, obstacle field generator
  js/sim.js           rules: AI, ballistics, collisions, scoring
  js/render.js        renderer: darkness, cone, reticle, HUD
  js/game.js          input (keys/mouse), camera, loop
  tests/smoke.js      25-check headless suite
docs/                 build plan, known issues, playtest notes
BUILD_COMMANDS.txt    lint + smoke commands
```

## Roadmap / Known Issues

Known gaps:

- **No original assets** — sprite sheets and audio exist in
  package.nw but are not redistributed (license); geometric sprites
  and silence stand in

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
