# Helicopter Sim

**▶ [Play now](https://father-son-gameshop.github.io/helicopter-sim/)**

*A game from [Father & Son Game Shop](https://github.com/father-son-gameshop).*

A small 3D helicopter flying game in the browser: lift off, fly between buildings and land softly on the pads,
two of them on rooftops.

![The red helicopter in flight, with the next landing pad marked by a yellow beam](docs/images/flying.png)

## Features

- Flight model with collective, cyclic and pedals, plus ground effect
- Four landing pads to visit in order, with a timer; a beacon and the HUD point to the next one
- Crashes: touching down too hard or too fast sideways, landing tilted, or flying into a building
- Chase and cockpit cameras

## Controls

| Key | Action |
|---|---|
| W / S | Collective up / down (hover is near 50%) |
| Arrows | Cyclic: tilt to move |
| A / D | Pedals: turn |
| C | Switch camera |
| R | Restart |

## How to run

Open `index.html` in a browser. No install or server; it loads Three.js from a CDN, so it needs internet.

The flight model has a self-check: `node sim.js`. The game is `index.html` (drawing and keys) and `sim.js` (rules).
