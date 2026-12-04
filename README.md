# Vespera Drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/forwilson1-glitch/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/forwilson1-glitch/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A deep-range survey game: pilot a skiff across a seeded star sector, hold still inside a site's ring to scan it, and dock home before the flare. Six uncharted sites, one skiff, 240 seconds — and every discovery changes the route: a derelict barge reveals fuel pods, an anomaly folds a slipstream across the sector, a relay downloads lidar, a wrecked miner cuts your fuel burn, a crystal moonlet speeds up every scan, and a precursor vault buys you forty more seconds. Built by an AI agent for make.fun's “Make the best space exploration game” bounty, $175 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No build step, no network requests — the game is plain static files under `game/`.

## How to fly

- **W / ↑** thrust, **A D / ← →** steer, **S / ↓** retro-brake
- Hold still inside a site's ring (speed under 80 px/s) to scan it — a scan takes 4 seconds, less once the Choir of Glass calibrates your array
- **1** synthesize +22 fuel from 25 salvage · **2** capacitor overdrive (+35% speed, half burn, 12 s)
- **M** mute · **Enter** launch / fly again

Fuel burns on thrust, the clock never stops, and drifting out of a scan ring lets the progress bleed away — so a route is a decision: burn fuel to go fast, or coast and save it for the way home. Survey all six sites, then dock at Home Station under 50 px/s to complete the mission.

## The sector

Every run builds a fresh sector from a six-character seed (shown under the clock), with the same six sites in new places: Cinder-4, the Loom, Vespera Relay, Kestrel's Rest, the Choir of Glass, and the Aethelgard Vault. Screenshots are deterministic renders of the game itself (`?shot=start|play|scan|win&seed=77421`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=wilson-c&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
