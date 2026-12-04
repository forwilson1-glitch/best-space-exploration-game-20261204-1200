// main.js — wires it all: input, the ?shot= presets, the loop, the overlays,
// salvage crafting. One frame: read input, step physics + scanner, render.
import { generateSector } from './world.js';
import { createState, applyShotPreset, SHOT_SEED, addLog } from './state.js';
import { stepPhysics } from './physics.js';
import { updateScanner, checkDocking } from './scanner.js';
import { renderFrame } from './render.js';
import { initAudio, setThrust, playPing, playChime, playDock } from './audio.js';

export function boot() {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  const seed = params.get('seed') || (shot ? SHOT_SEED : randomSeed());
  const sector = generateSector(seed);
  const state = createState(sector);
  const canvas = document.getElementById('game');
  canvas.width = 1280;
  canvas.height = 800;

  const input = { left: false, right: false, thrust: false, brake: false };

  if (shot) {
    applyShotPreset(state, shot);
  }

  const keys = {
    ArrowUp: 'thrust', KeyW: 'thrust',
    ArrowDown: 'brake', KeyS: 'brake',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    initAudio();
    const action = keys[e.code];
    if (action) {
      input[action] = true;
      e.preventDefault();
    }
    if (e.code === 'Digit1') craftFuel(state);
    if (e.code === 'Digit2') craftBoost(state);
    if (e.code === 'Enter' || e.code === 'Space') {
      if (state.phase === 'title') startRun(state);
      else if (state.phase === 'won' || state.phase === 'lost') restart(state);
    }
    if (e.code === 'KeyM') {
      state.muted = !state.muted;
      document.getElementById('btn-mute').textContent = state.muted ? 'Sound: off (M)' : 'Sound: on (M)';
    }
  });
  addEventListener('keyup', (e) => {
    const action = keys[e.code];
    if (action) input[action] = false;
  });
  document.getElementById('btn-start').addEventListener('click', () => { initAudio(); startRun(state); });
  document.getElementById('btn-restart').addEventListener('click', () => { initAudio(); restart(state); });
  document.getElementById('btn-fuel').addEventListener('click', () => craftFuel(state));
  document.getElementById('btn-boost').addEventListener('click', () => craftBoost(state));
  document.getElementById('btn-mute').addEventListener('click', () => {
    state.muted = !state.muted;
    document.getElementById('btn-mute').textContent = state.muted ? 'Sound: off (M)' : 'Sound: on (M)';
  });
  canvas.addEventListener('pointerdown', () => initAudio());

  let last = performance.now();
  let lastPing = 0;
  let lastScanned = 0;
  let lastPhase = state.phase;

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!state.frozen) {
      state.time += dt;
      if (state.phase === 'playing') {
        stepPhysics(state, input, dt);
        updateScanner(state, dt);
        checkDocking(state);
        if (state.scan.locked && now - lastPing > 400) {
          lastPing = now;
          playPing(state.scan.progress);
        }
        if (state.scanned > lastScanned) {
          lastScanned = state.scanned;
          playChime();
        }
        setThrust(state.ship.thrusting && !state.muted);
      } else {
        setThrust(false);
      }
      if (state.phase !== lastPhase) {
        if (state.phase === 'won') playDock();
        if (state.phase === 'won' || state.phase === 'lost') showEnd(state);
        lastPhase = state.phase;
      }
    }
    renderFrame(canvas, state);
    requestAnimationFrame(frame);
  }
  if (state.phase === 'won') showEnd(state);
  updateOverlays(state);
  // A read-only handle for play-testing (used by the screenshot script to
  // confirm the sim moves); it changes nothing about the game.
  window.__vespera = { state, sector };
  requestAnimationFrame(frame);
}

function randomSeed() {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function startRun(state) {
  state.phase = 'playing';
  addLog(state, 'Survey run started — six sites, one skiff, 240 seconds.');
  updateOverlays(state);
}

function restart(state) {
  const fresh = createState(generateSector(state.sector.seed));
  Object.assign(state, fresh, { phase: 'playing' });
  delete state.cam; // snap the camera to the new run's ship, no cross-map ease
  addLog(state, 'Survey run started — six sites, one skiff, 240 seconds.');
  updateOverlays(state);
}

function craftFuel(state) {
  if (state.phase !== 'playing' || state.salvage < 25 || state.fuel >= 100) return;
  state.salvage -= 25;
  state.fuel = Math.min(100, state.fuel + 22);
  addLog(state, 'Synthesized +22 fuel from 25 salvage.');
}

function craftBoost(state) {
  if (state.phase !== 'playing' || state.salvage < 30 || state.time < state.modifiers.overdriveUntil) return;
  state.salvage -= 30;
  state.modifiers.overdriveUntil = state.time + 12;
  addLog(state, 'Capacitor overdrive — +35% speed, half burn, 12 s.');
}

function updateOverlays(state) {
  document.getElementById('overlay-title').classList.toggle('hidden', state.phase !== 'title');
  document.getElementById('overlay-end').classList.toggle('hidden', state.phase !== 'won' && state.phase !== 'lost');
}

function showEnd(state) {
  const title = document.getElementById('end-title');
  const text = document.getElementById('end-text');
  if (state.phase === 'won') {
    title.textContent = 'SECTOR SURVEYED';
    title.className = 'end-title won';
    text.textContent = `All six sites charted and the skiff is home. Salvage banked: ${state.salvage}. Fuel left: ${state.fuel.toFixed(1)}. Time to spare: ${Math.floor(state.clock)} s.`;
  } else {
    title.textContent = 'MISSION LOST';
    title.className = 'end-title lost';
    text.textContent = `${state.loseReason} Sites surveyed: ${state.scanned} of 6. Press Enter to fly again.`;
  }
  updateOverlays(state);
}

boot();
