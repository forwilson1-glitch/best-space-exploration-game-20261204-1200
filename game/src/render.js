// render.js — draws the sector and keeps the HUD honest. The camera follows
// the skiff; the starfield parallaxes in three layers; planets are lit
// crescents facing the sector origin. HUD numbers come straight from state,
// so the screen can never disagree with the sim.
import { WORLD_SIZE } from './world.js';
import { slipstreamDirection } from './physics.js';

const VIEW_W = 1280;
const VIEW_H = 800;

export function renderFrame(canvas, state) {
  const ctx = canvas.getContext('2d');
  const sector = state.sector;
  const ship = state.ship;

  // Camera: eased toward the ship, clamped so the sector edge stays legible.
  const cam = state.cam || (state.cam = { x: ship.x, y: ship.y });
  cam.x += (ship.x - cam.x) * 0.08;
  cam.y += (ship.y - cam.y) * 0.08;
  cam.x = Math.max(VIEW_W / 2 - 160, Math.min(WORLD_SIZE - VIEW_W / 2 + 160, cam.x));
  cam.y = Math.max(VIEW_H / 2 - 160, Math.min(WORLD_SIZE - VIEW_H / 2 + 160, cam.y));

  ctx.fillStyle = '#0b1020';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawStars(ctx, sector, cam, state.time);
  drawBounds(ctx, cam);

  ctx.save();
  ctx.translate(VIEW_W / 2 - cam.x, VIEW_H / 2 - cam.y);
  drawSlipstream(ctx, state);
  drawGuideHome(ctx, state);
  drawHome(ctx, sector);
  drawPods(ctx, state);
  drawRocks(ctx, sector, state.time);
  drawSites(ctx, state);
  drawParticles(ctx, state);
  drawShip(ctx, state);
  ctx.restore();

  drawScanRing(ctx, state, cam);
  updateHud(state);
}

function drawStars(ctx, sector, cam, time) {
  for (const s of sector.stars) {
    const x = (((s.x - cam.x * s.depth) % WORLD_SIZE) + WORLD_SIZE) % WORLD_SIZE;
    const y = (((s.y - cam.y * s.depth) % WORLD_SIZE) + WORLD_SIZE) % WORLD_SIZE;
    const sx = (x / WORLD_SIZE) * VIEW_W;
    const sy = (y / WORLD_SIZE) * VIEW_H;
    const tw = 0.55 + 0.45 * Math.sin(time * 1.4 + s.tw);
    ctx.globalAlpha = tw * (0.35 + s.depth * 0.5);
    ctx.fillStyle = s.depth > 0.5 ? '#e8f0fe' : '#9fb4d8';
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBounds(ctx, cam) {
  ctx.strokeStyle = 'rgba(76, 201, 240, 0.14)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 10]);
  const x0 = VIEW_W / 2 - cam.x;
  const y0 = VIEW_H / 2 - cam.y;
  ctx.strokeRect(x0, y0, WORLD_SIZE, WORLD_SIZE);
  ctx.setLineDash([]);
}

function drawSlipstream(ctx, state) {
  if (!state.modifiers.slipstream) return;
  const loom = state.sector.sites.find((s) => s.id === 'loom');
  const dir = slipstreamDirection(state);
  const x2 = loom.x + dir.x * 2600;
  const y2 = loom.y + dir.y * 2600;
  const grad = ctx.createLinearGradient(loom.x, loom.y, x2, y2);
  grad.addColorStop(0, 'rgba(179, 136, 255, 0.5)');
  grad.addColorStop(1, 'rgba(179, 136, 255, 0.02)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(loom.x, loom.y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 240, 254, 0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([12, 18]);
  ctx.beginPath();
  ctx.moveTo(loom.x, loom.y);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawGuideHome(ctx, state) {
  if (!state.modifiers.guideHome || state.phase !== 'playing') return;
  ctx.strokeStyle = 'rgba(76, 201, 240, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 10]);
  ctx.beginPath();
  ctx.moveTo(state.ship.x, state.ship.y);
  ctx.lineTo(state.sector.home.x, state.sector.home.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawHome(ctx, sector) {
  const h = sector.home;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.strokeStyle = '#4cc9f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 52, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#151e35';
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 240, 254, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-22, -8, 44, 16);
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(-22, 0);
  ctx.moveTo(22, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.fillStyle = '#4cc9f0';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOME STATION', 0, 72);
  ctx.restore();
}

function drawPods(ctx, state) {
  for (const pod of state.pods) {
    ctx.save();
    ctx.translate(pod.x, pod.y);
    ctx.fillStyle = '#f2994a';
    ctx.strokeStyle = 'rgba(242, 153, 74, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillRect(-7, -7, 14, 14);
    ctx.fillStyle = '#0b1020';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+28', 0, 0.5);
    ctx.restore();
  }
}

function drawRocks(ctx, sector, time) {
  ctx.fillStyle = '#5a6b8c';
  for (const r of sector.rocks) {
    const a = r.a + time * r.spin * 0.1;
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-r.r, -r.r * 0.5);
    ctx.lineTo(0, -r.r);
    ctx.lineTo(r.r, -r.r * 0.4);
    ctx.lineTo(r.r * 0.7, r.r * 0.7);
    ctx.lineTo(-r.r * 0.6, r.r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSites(ctx, state) {
  for (const site of state.sector.sites) {
    ctx.save();
    ctx.translate(site.x, site.y);
    // Lit crescent: radial gradient offset toward the sector origin.
    const dx = state.sector.home.x - site.x;
    const dy = state.sector.home.y - site.y;
    const len = Math.hypot(dx, dy) || 1;
    const lx = (dx / len) * site.radius * 0.35;
    const ly = (dy / len) * site.radius * 0.35;
    const g = ctx.createRadialGradient(lx, ly, site.radius * 0.1, 0, 0, site.radius * 1.15);
    g.addColorStop(0, site.color);
    g.addColorStop(0.55, shade(site.color, -0.35));
    g.addColorStop(1, '#0b1020');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
    // Atmosphere halo.
    ctx.strokeStyle = hexA(site.color, 0.35);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
    // Scan ring: dashed reticle, tighter when locked, arc sweep for progress.
    const locked = state.scan.site === site && state.scan.locked;
    ctx.strokeStyle = site.scanned ? 'rgba(126, 224, 184, 0.9)' : hexA(site.color, locked ? 0.95 : 0.55);
    ctx.lineWidth = locked ? 2.5 : 1.5;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -state.time * 12;
    ctx.beginPath();
    ctx.arc(0, 0, site.radius + 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!site.scanned && state.scan.site === site && state.scan.progress > 0) {
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, site.radius + 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.scan.progress);
      ctx.stroke();
    }
    // Label: name always, kind beneath, status beneath that.
    ctx.fillStyle = '#e8f0fe';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(site.name, 0, -site.radius - 28);
    ctx.fillStyle = 'rgba(232, 240, 254, 0.65)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(site.kind, 0, -site.radius - 12);
    if (site.scanned) {
      ctx.fillStyle = '#7ee0b8';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('✓ SURVEYED', 0, site.radius + 34);
    } else if (state.modifiers.relay) {
      const d = Math.round(Math.hypot(state.ship.x - site.x, state.ship.y - site.y));
      ctx.fillStyle = '#4cc9f0';
      ctx.font = '11px ui-monospace, monospace';
      ctx.fillText(`${d} px`, 0, site.radius + 34);
    }
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const k = p.life / p.max;
    ctx.globalAlpha = k;
    ctx.fillStyle = k > 0.5 ? '#f2994a' : '#4cc9f0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.5, p.r * k), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, state) {
  const ship = state.ship;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Velocity vector: a hairline along the drift, so speed reads at a glance.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 12) {
    ctx.strokeStyle = 'rgba(232, 240, 254, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo((ship.vx / speed) * 52, (ship.vy / speed) * 52);
    ctx.stroke();
    const ex = (ship.vx / speed) * 52;
    const ey = (ship.vy / speed) * 52;
    ctx.fillStyle = 'rgba(232, 240, 254, 0.6)';
    ctx.beginPath();
    ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  // Skiff silhouette: dart nose, swept wings, cyan trim.
  ctx.fillStyle = '#e8f0fe';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4cc9f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, -8);
  ctx.moveTo(12, 0);
  ctx.lineTo(-6, 8);
  ctx.stroke();
  ctx.fillStyle = '#f2994a';
  ctx.beginPath();
  ctx.arc(-6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// The lock ring around the ship while a scan is running.
function drawScanRing(ctx, state, cam) {
  if (!state.scan.site || !state.scan.locked) return;
  const sx = VIEW_W / 2 + (state.ship.x - cam.x);
  const sy = VIEW_H / 2 + (state.ship.y - cam.y);
  ctx.strokeStyle = 'rgba(76, 201, 240, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#4cc9f0';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SCANNING ${Math.floor(state.scan.progress * 100)}%`, sx, sy - 44);
}

export function updateHud(state) {
  const $ = (id) => document.getElementById(id);
  const fuelEl = $('hud-fuel');
  if (!fuelEl) return;
  fuelEl.style.width = `${state.fuel}%`;
  fuelEl.classList.toggle('low', state.fuel < 25);
  $('hud-fuel-num').textContent = state.fuel.toFixed(1);
  $('hud-salvage').textContent = String(state.salvage);
  const mm = Math.floor(state.clock / 60);
  const ss = Math.floor(state.clock % 60);
  const clockEl = $('hud-clock');
  clockEl.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  clockEl.classList.toggle('urgent', state.clock < 45);
  $('hud-seed').textContent = `SECTOR ${state.sector.seed}`;
  $('hud-survey').textContent = `${Math.round((state.scanned / state.sector.sites.length) * 100)}%`;
  $('hud-survey-ring').style.setProperty('--p', `${(state.scanned / state.sector.sites.length) * 360}deg`);
  const pips = $('hud-pips');
  if (pips.childElementCount !== state.sector.sites.length) {
    pips.innerHTML = state.sector.sites.map((s) => `<span class="pip" title="${s.name}"></span>`).join('');
  }
  [...pips.children].forEach((pip, i) => pip.classList.toggle('done', state.sector.sites[i].scanned));
  $('btn-fuel').classList.toggle('ready', state.salvage >= 25);
  $('btn-boost').classList.toggle('ready', state.salvage >= 30);

  const logEl = $('log-list');
  const html = state.log.map((e) => `<li><span class="log-t">${fmtClock(e.t)}</span> ${escapeHtml(e.text)}</li>`).join('');
  if (logEl.dataset.html !== html) {
    logEl.innerHTML = html || '<li class="dim">No discoveries yet — fly to a site and hold still to scan.</li>';
    logEl.dataset.html = html;
  }

  const banner = $('banner');
  if (state.banner && state.time < state.banner.until) {
    banner.classList.remove('hidden');
    $('banner-title').textContent = state.banner.title;
    $('banner-text').textContent = state.banner.text;
  } else {
    banner.classList.add('hidden');
  }
}

function fmtClock(t) {
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60);
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + 255 * amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + 255 * amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + 255 * amt));
  return `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
}

function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 0xff}, ${n & 0xff}, ${a})`;
}
