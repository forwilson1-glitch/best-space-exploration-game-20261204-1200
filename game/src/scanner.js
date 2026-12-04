// scanner.js — the scan state machine: approach, lock, progress, decay,
// complete. A scan only counts while the skiff holds still inside the ring;
// drifting out or going too fast lets the progress bleed away.
import { addLog, showBanner } from './state.js';

export const MAX_SCAN_SPEED = 80; // px/s — hold near-steady to scan

export function updateScanner(state, dt) {
  if (state.phase !== 'playing') return;
  const scan = state.scan;
  const mods = state.modifiers;

  // Find the nearest unscanned site inside the lock radius.
  let target = null;
  let best = Infinity;
  for (const site of state.sector.sites) {
    if (site.scanned) continue;
    const d = Math.hypot(state.ship.x - site.x, state.ship.y - site.y);
    if (d < mods.scanRadius + site.radius * 0.4 && d < best) {
      target = site;
      best = d;
    }
  }

  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (target && speed < MAX_SCAN_SPEED) {
    scan.site = target;
    scan.locked = true;
    scan.progress += dt / mods.scanTime;
    if (scan.progress >= 1) {
      scan.progress = 1;
      completeScan(state, target);
    }
  } else {
    scan.locked = false;
    if (scan.progress > 0) {
      // Grace is implicit: decay is slower than progress, so a wobble costs
      // a little, a real departure costs the scan.
      scan.progress = Math.max(0, scan.progress - (dt / mods.scanTime) * 0.6);
      if (scan.progress === 0) scan.site = null;
    }
  }
}

function completeScan(state, site) {
  site.scanned = true;
  site.progress = 1;
  state.scanned += 1;
  state.salvage += 22;
  state.scan = { site: null, progress: 0, locked: false };
  addLog(state, `${site.name} surveyed — ${site.discovery}.`);
  showBanner(state, site.discovery, site.discoveryText);
  applyDiscovery(state, site);
  if (state.scanned >= state.sector.sites.length) {
    addLog(state, 'Sector fully surveyed — dock at Home Station to complete the mission.');
  }
}

function applyDiscovery(state, site) {
  const mods = state.modifiers;
  switch (site.effect) {
    case 'pods': {
      // Two reserve pods appear between the skiff and the farthest unscanned site.
      const rest = state.sector.sites.filter((s) => !s.scanned);
      const far = rest.length
        ? rest.reduce((a, b) =>
            Math.hypot(b.x - state.ship.x, b.y - state.ship.y) >
            Math.hypot(a.x - state.ship.x, a.y - state.ship.y) ? b : a)
        : state.sector.home;
      for (let i = 1; i <= 2; i++) {
        const t = i / 3;
        state.pods.push({
          x: state.ship.x + (far.x - state.ship.x) * t,
          y: state.ship.y + (far.y - state.ship.y) * t,
          taken: false,
        });
      }
      break;
    }
    case 'slipstream':
      mods.slipstream = true;
      break;
    case 'relay':
      mods.relay = true;
      break;
    case 'injector':
      mods.burnMul = 0.75;
      state.salvage += 40;
      break;
    case 'calibrate':
      mods.scanTime = 2.2;
      mods.scanRadius = 180;
      break;
    case 'pulse':
      state.clock += 40;
      mods.guideHome = true;
      break;
    default:
      break;
  }
}

// Docking: fully surveyed and slow inside home's ring completes the mission.
export function checkDocking(state) {
  if (state.phase !== 'playing') return;
  if (state.scanned < state.sector.sites.length) return;
  const d = Math.hypot(state.ship.x - state.sector.home.x, state.ship.y - state.sector.home.y);
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (d < 110 && speed < 50) {
    state.phase = 'won';
  }
}
