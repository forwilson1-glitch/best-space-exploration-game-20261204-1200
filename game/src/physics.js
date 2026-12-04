// physics.js — fixed-feel ship integration: thrust with real drift, soft world
// bounds, fuel burn, the mission clock, fuel-pod pickup, and the slipstream.
import { WORLD_SIZE } from './world.js';

export const THRUST = 150; // px/s^2 forward
export const RETRO = 140; // px/s^2 braking — strong enough to station-keep
export const TURN = 3.5; // rad/s
export const MAX_SPEED = 280;
export const DRAG = 0.22; // exponential damping: drifts stay long, stops stay possible

export function stepPhysics(state, input, dt) {
  const ship = state.ship;
  const mods = state.modifiers;
  const overdrive = state.time < mods.overdriveUntil;
  const top = MAX_SPEED * (overdrive ? 1.35 : 1);
  const burnMul = mods.burnMul * (overdrive ? 0.5 : 1);

  if (input.left) ship.angle -= TURN * dt;
  if (input.right) ship.angle += TURN * dt;

  let ax = 0;
  let ay = 0;
  ship.thrusting = false;
  if (input.thrust && state.fuel > 0) {
    ax += Math.cos(ship.angle) * THRUST;
    ay += Math.sin(ship.angle) * THRUST;
    state.fuel = Math.max(0, state.fuel - 4.0 * burnMul * dt);
    ship.thrusting = true;
    spawnExhaust(state, dt);
  }
  if (input.brake && state.fuel > 0) {
    ax -= Math.cos(ship.angle) * RETRO;
    ay -= Math.sin(ship.angle) * RETRO;
    state.fuel = Math.max(0, state.fuel - 2.6 * burnMul * dt);
    ship.thrusting = true;
  }

  // The Loom's slipstream: a band across the sector that carries the skiff
  // along at 480 px/s and burns nothing.
  if (mods.slipstream) {
    const d = slipstreamDistance(state);
    if (d < 70) {
      const dir = slipstreamDirection(state);
      ship.vx += dir.x * 420 * dt;
      ship.vy += dir.y * 420 * dt;
    }
  }

  ship.vx += ax * dt;
  ship.vy += ay * dt;
  const damp = Math.exp(-DRAG * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > top) {
    ship.vx = (ship.vx / speed) * top;
    ship.vy = (ship.vy / speed) * top;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft walls: bounce back in, never trap the ship on an edge.
  const m = 40;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_SIZE - m) { ship.x = WORLD_SIZE - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_SIZE - m) { ship.y = WORLD_SIZE - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Fuel pods: drift close and they are yours.
  for (const pod of state.pods) {
    if (!pod.taken && Math.hypot(ship.x - pod.x, ship.y - pod.y) < 46) {
      pod.taken = true;
      state.fuel = Math.min(100, state.fuel + 28);
    }
  }
  state.pods = state.pods.filter((p) => !p.taken);

  // Exhaust particles age out.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  // The clock only runs while playing.
  if (state.phase === 'playing') {
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'lost';
      state.loseReason = 'The coronal mass ejection swept the sector.';
    }
    if (state.fuel <= 0) {
      state.phase = 'lost';
      state.loseReason = 'Fuel exhausted — the skiff drifts dark among the stars.';
    }
  }
}

function spawnExhaust(state, dt) {
  const ship = state.ship;
  const back = ship.angle + Math.PI;
  if (Math.random() < dt * 60) {
    state.particles.push({
      x: ship.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 6,
      y: ship.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 6,
      vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 24,
      vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 24,
      life: 0.55,
      max: 0.55,
      r: 3.2,
    });
  }
}

// The corridor runs diagonally from the Loom site toward home's opposite side.
export function slipstreamDirection(state) {
  const loom = state.sector.sites.find((s) => s.id === 'loom');
  const dx = state.sector.home.x - loom.x;
  const dy = state.sector.home.y - loom.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: dx / len, y: dy / len };
}

export function slipstreamDistance(state) {
  const loom = state.sector.sites.find((s) => s.id === 'loom');
  const dir = slipstreamDirection(state);
  const px = state.ship.x - loom.x;
  const py = state.ship.y - loom.y;
  const along = px * dir.x + py * dir.y;
  if (along < 0 || along > 2600) return Infinity;
  return Math.abs(px * -dir.y + py * dir.x);
}
