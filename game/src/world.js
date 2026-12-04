// world.js — builds one star sector from a seed: the home station, six survey
// sites on widening rings, drifting rock, and three layers of background stars.
// Positions are jittered by the seeded RNG, so a seed always rebuilds the same map.
import { createRng, randRange } from './rng.js';

export const WORLD_SIZE = 4000;
export const HOME = { x: WORLD_SIZE / 2, y: WORLD_SIZE / 2 };

// The six places worth reaching. Each carries the discovery its scan unlocks;
// scanner.js reads `effect` and applies it to the run.
export const SITE_DEFS = [
  {
    id: 'cinder',
    name: 'Cinder-4',
    kind: 'Derelict Fuel Barge',
    color: '#f2994a',
    flavour: 'A scorched tanker tumbling through a ring of rusted hull plates.',
    discovery: 'Fuel pods located',
    discoveryText: 'Cinder-4 broadcasts two reserve fuel pods adrift between you and the far sites. +28 fuel each on pickup.',
    effect: 'pods',
  },
  {
    id: 'loom',
    name: 'The Loom',
    kind: 'Gravitational Anomaly',
    color: '#b388ff',
    flavour: 'A shimmering fracture of bent starlight, humming with folded spacetime.',
    discovery: 'Slipstream corridor open',
    discoveryText: 'The Loom folds a corridor across the sector. Crossing it hurls the skiff along at 480 px/s, burning no fuel.',
    effect: 'slipstream',
  },
  {
    id: 'relay',
    name: 'Vespera Relay',
    kind: 'Silent Listening Post',
    color: '#4cc9f0',
    flavour: 'A skeletal comms spire looping fragments of a decades-old distress beacon.',
    discovery: 'Sector lidar downloaded',
    discoveryText: 'Relay lidar is yours: every remaining site now shows its exact distance, and the radar never loses them.',
    effect: 'relay',
  },
  {
    id: 'kestrel',
    name: "Kestrel's Rest",
    kind: 'Wrecked Ice-Miner',
    color: '#7ee0b8',
    flavour: 'A split prospector hull fused into the tail of a dormant comet.',
    discovery: 'Ion injector retrofit',
    discoveryText: 'Salvaged +40 and fitted an ion injector: all thruster burn is 25% lighter for the rest of the run.',
    effect: 'injector',
  },
  {
    id: 'choir',
    name: 'Choir of Glass',
    kind: 'Crystalline Moonlet',
    color: '#ffd166',
    flavour: 'A fractured silicate world resonating with harmonic radio pulses.',
    discovery: 'Hull array calibrated',
    discoveryText: 'The choir tunes your array: scans now take 2.2 s instead of 4.0, and the lock radius grows to 160 px.',
    effect: 'calibrate',
  },
  {
    id: 'vault',
    name: 'Aethelgard Vault',
    kind: 'Precursor Beacon',
    color: '#ff6b81',
    flavour: 'A pitch-black geometric monolith pulsing slowly near the outer rim.',
    discovery: 'Solar dampening pulse',
    discoveryText: 'The vault breathes out a dampening pulse: +40 s on the mission clock, and a drift line home appears.',
    effect: 'pulse',
  },
];

export function generateSector(seedText) {
  const rng = createRng(seedText);
  const sites = SITE_DEFS.map((def, i) => {
    // Six sites on widening rings so the route is a real decision, not a queue.
    const ring = 640 + i * 205;
    const angle = (i / SITE_DEFS.length) * Math.PI * 2 + randRange(rng, -0.22, 0.22);
    const x = HOME.x + Math.cos(angle) * ring + randRange(rng, -70, 70);
    const y = HOME.y + Math.sin(angle) * ring + randRange(rng, -70, 70);
    return {
      ...def,
      x: Math.max(180, Math.min(WORLD_SIZE - 180, x)),
      y: Math.max(180, Math.min(WORLD_SIZE - 180, y)),
      radius: 46 + Math.floor(randRange(rng, 0, 26)),
      scanned: false,
      progress: 0,
    };
  });

  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = [150, 110, 70][layer];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_SIZE,
        y: rng() * WORLD_SIZE,
        r: randRange(rng, 0.6, 1.4 + layer * 0.5),
        depth: [0.15, 0.35, 0.6][layer],
        tw: randRange(rng, 0, Math.PI * 2),
      });
    }
  }

  const rocks = [];
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: randRange(rng, 120, WORLD_SIZE - 120),
      y: randRange(rng, 120, WORLD_SIZE - 120),
      r: randRange(rng, 5, 16),
      spin: randRange(rng, -0.4, 0.4),
      a: randRange(rng, 0, Math.PI * 2),
    });
  }

  return { seed: seedText, size: WORLD_SIZE, home: { ...HOME }, sites, stars, rocks, pods: [] };
}
