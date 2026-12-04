// state.js — one mutable run: ship, fuel, clock, salvage, log, and every
// discovery modifier. Screenshot presets live here too so a shot is just a
// state, built by the same code the player drives.
import { HOME } from './world.js';

export const SHOT_SEED = '77421';

export function createState(sector) {
  return {
    sector,
    phase: 'title', // title | playing | won | lost
    time: 0,
    clock: 240, // seconds until the coronal mass ejection ends the run
    fuel: 100,
    salvage: 0,
    scanned: 0,
    log: [],
    ship: { x: HOME.x, y: HOME.y + 130, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    scan: { site: null, progress: 0, locked: false },
    modifiers: {
      burnMul: 1,
      scanTime: 4.0,
      scanRadius: 150,
      overdriveUntil: 0,
      relay: false,
      slipstream: false,
      guideHome: false,
    },
    pods: [],
    particles: [],
    banner: null, // { title, text, until } — the discovery card on screen
    loseReason: '',
    frozen: false, // screenshot mode: render, never advance the sim
    muted: false,
  };
}

export function addLog(state, text) {
  state.log.unshift({ t: state.clock, text });
  if (state.log.length > 6) state.log.length = 6;
}

export function showBanner(state, title, text) {
  state.banner = { title, text, until: state.time + 5 };
}

// Deterministic setups for the four screenshots. Each one is a real game
// state rendered by the same loop; nothing is drawn specially for a shot.
export function applyShotPreset(state, shot) {
  const s = state.sector;
  state.frozen = true;
  state.phase = 'playing';
  if (shot === 'start') {
    state.phase = 'title';
    state.ship = { x: HOME.x, y: HOME.y + 150, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    return;
  }
  if (shot === 'play') {
    const site = s.sites[1];
    state.ship = { x: site.x - 260, y: site.y + 150, vx: 120, vy: -46, angle: -0.5, thrusting: true };
    state.fuel = 70;
    state.clock = 178;
    completeSiteForShot(state, s.sites[0]);
    completeSiteForShot(state, s.sites[3]);
    seedExhaust(state);
    return;
  }
  if (shot === 'scan') {
    const site = s.sites[2];
    state.ship = { x: site.x - 40, y: site.y + 60, vx: 8, vy: -5, angle: 0.9, thrusting: false };
    state.fuel = 54;
    state.clock = 132;
    completeSiteForShot(state, s.sites[0]);
    completeSiteForShot(state, s.sites[1]);
    completeSiteForShot(state, s.sites[3]);
    completeSiteForShot(state, s.sites[4]);
    state.scan = { site, progress: 0.65, locked: true };
    state.modifiers.relay = true;
    state.modifiers.slipstream = true;
    addLog(state, 'Slipstream corridor open — crossing it costs no fuel.');
    addLog(state, 'Sector lidar downloaded — all site distances visible.');
    return;
  }
  if (shot === 'win') {
    state.fuel = 31;
    state.clock = 58;
    for (const site of s.sites) completeSiteForShot(state, site);
    state.salvage = 86;
    state.ship = { x: HOME.x + 90, y: HOME.y - 60, vx: -14, vy: 10, angle: Math.PI * 0.75, thrusting: false };
    state.phase = 'won';
    state.modifiers.guideHome = true;
    return;
  }
  // Unknown ?shot=: plain title screen.
  state.phase = 'title';
}

function completeSiteForShot(state, site) {
  if (site.scanned) return;
  site.scanned = true;
  site.progress = 1;
  state.scanned += 1;
  state.salvage += 22;
  addLog(state, `${site.name} surveyed — ${site.discovery}.`);
}

function seedExhaust(state) {
  // A frozen plume behind the skiff so the play shot reads as mid-burn.
  for (let i = 0; i < 26; i++) {
    const back = state.ship.angle + Math.PI;
    state.particles.push({
      x: state.ship.x + Math.cos(back) * (14 + i * 2.4) + (Math.random() - 0.5) * 10,
      y: state.ship.y + Math.sin(back) * (14 + i * 2.4) + (Math.random() - 0.5) * 10,
      vx: Math.cos(back) * 40,
      vy: Math.sin(back) * 40,
      life: 0.9 - i * 0.03,
      max: 0.9,
      r: 3.4 - i * 0.1,
    });
  }
}
