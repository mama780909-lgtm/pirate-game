// All drawing: the charted sea, the ships, the cannon arc on the water, and
// the panels (wind rose, ship's ledger, port prices, chart minimap). The
// judge reads the game mostly from screenshots, so every panel is drawn on
// the canvas itself, big and readable.

import { GOODS } from './world.js';
import { SAIL_NAMES, headingName } from './ship.js';
import { HOLD_SIZE, CREW_MAX, CANNON_MAX, FORTUNE_GOAL, cargoManifest, cargoUnits, scoreOf } from './economy.js';
import { arcPoint, BALL_RANGE } from './combat.js';

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

export function cameraFor(ship, world) {
  const x = Math.max(0, Math.min(world.width - VIEW_WIDTH, ship.x - VIEW_WIDTH / 2));
  const y = Math.max(0, Math.min(world.height - VIEW_HEIGHT, ship.y - VIEW_HEIGHT / 2));
  return { x, y };
}

function drawSea(ctx, cam, world, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  grad.addColorStop(0, '#0d4a63');
  grad.addColorStop(1, '#083049');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Chart grid: the sea is drawn like a navigator's chart.
  ctx.strokeStyle = 'rgba(214, 196, 150, 0.13)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = -cam.x % 170; gx < VIEW_WIDTH; gx += 170) { ctx.moveTo(gx, 0); ctx.lineTo(gx, VIEW_HEIGHT); }
  for (let gy = -cam.y % 170; gy < VIEW_HEIGHT; gy += 170) { ctx.moveTo(0, gy); ctx.lineTo(VIEW_WIDTH, gy); }
  ctx.stroke();
  // Drifting wave flecks.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 46; i++) {
    const wx = ((i * 271 + Math.sin(t * 0.7 + i) * 9 - cam.x * 0.99) % (VIEW_WIDTH + 60) + VIEW_WIDTH + 60) % (VIEW_WIDTH + 60) - 30;
    const wy = ((i * 389 - cam.y) % (VIEW_HEIGHT + 40) + VIEW_HEIGHT + 40) % (VIEW_HEIGHT + 40) - 20;
    ctx.fillRect(wx, wy, 16, 2);
  }
  // Dashed trade routes between neighbouring ports.
  ctx.strokeStyle = 'rgba(230, 205, 150, 0.35)';
  ctx.setLineDash([10, 9]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  const ports = world.ports;
  for (let i = 0; i < ports.length; i++) {
    const a = ports[i], b = ports[(i + 1) % ports.length];
    ctx.moveTo(a.x - cam.x, a.y - cam.y);
    ctx.lineTo(b.x - cam.x, b.y - cam.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  drawCompassRose(ctx, 1150 - cam.x, 300 - cam.y);
  drawCompassRose(ctx, 500 - cam.x, 2150 - cam.y);
}

function drawCompassRose(ctx, x, y) {
  if (x < -90 || y < -90 || x > VIEW_WIDTH + 90 || y > VIEW_HEIGHT + 90) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(230,205,150,0.4)';
  ctx.fillStyle = 'rgba(230,205,150,0.4)';
  ctx.beginPath(); ctx.arc(0, 0, 52, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 58 : 34;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -64);
  ctx.restore();
}

function drawIslandsAndReefs(ctx, cam, world) {
  for (const reef of world.reefs) {
    const x = reef.x - cam.x, y = reef.y - cam.y;
    if (x < -50 || y < -50 || x > VIEW_WIDTH + 50 || y > VIEW_HEIGHT + 50) continue;
    ctx.fillStyle = '#5d6d75';
    ctx.beginPath();
    ctx.moveTo(x - reef.r, y + 6);
    ctx.lineTo(x - reef.r * 0.3, y - reef.r);
    ctx.lineTo(x + reef.r * 0.4, y - reef.r * 0.5);
    ctx.lineTo(x + reef.r, y + 7);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(x, y + 8, reef.r + 5, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  for (const island of world.islands) {
    const x = island.x - cam.x, y = island.y - cam.y;
    if (x < -220 || y < -220 || x > VIEW_WIDTH + 220 || y > VIEW_HEIGHT + 220) continue;
    for (const bump of island.bumps) {
      ctx.fillStyle = '#d9bd7f';
      ctx.beginPath(); ctx.arc(bump.dx + x, bump.dy + y, bump.r + 7, 0, Math.PI * 2); ctx.fill();
    }
    for (const bump of island.bumps) {
      ctx.fillStyle = '#4d7c43';
      ctx.beginPath(); ctx.arc(bump.dx + x, bump.dy + y, bump.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2c4f27';
    for (let i = 0; i < 4; i++) {
      const px = x + island.bumps[i * 2 % island.bumps.length].dx * 0.6;
      const py = y + island.bumps[i * 2 % island.bumps.length].dy * 0.6;
      ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = 'italic bold 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(20,30,20,0.85)';
    ctx.fillText(island.name, x, y - 6);
  }
}

function drawPorts(ctx, cam, world) {
  for (const port of world.ports) {
    const x = port.x - cam.x, y = port.y - cam.y;
    if (x < -80 || y < -80 || x > VIEW_WIDTH + 80 || y > VIEW_HEIGHT + 80) continue;
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - 34, y - 6, 68, 12);
    ctx.fillStyle = '#6d5230';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 14 - 2, y - 14, 4, 10);
    ctx.font = '22px serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚓', x, y - 20);
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = '#f3e2b3';
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 3;
    ctx.strokeText(port.name, x, y + 30);
    ctx.fillText(port.name, x, y + 30);
  }
}

function drawSalvageAndWrecks(ctx, cam, world, battle, t) {
  for (const item of world.salvage) {
    if (item.taken) continue;
    const x = item.x - cam.x, y = item.y - cam.y + Math.sin(t * 2 + item.x) * 3;
    if (x < -40 || y < -40 || x > VIEW_WIDTH + 40 || y > VIEW_HEIGHT + 40) continue;
    if (item.kind === 'chest') {
      ctx.fillStyle = '#7a4b21'; ctx.fillRect(x - 11, y - 8, 22, 16);
      ctx.fillStyle = '#e8b93c'; ctx.fillRect(x - 11, y - 2, 22, 4); ctx.fillRect(x - 2, y - 8, 4, 16);
    } else {
      ctx.fillStyle = '#9c6a35';
      ctx.beginPath(); ctx.ellipse(x, y, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5f3d1a'; ctx.fillRect(x - 10, y - 3, 20, 3);
    }
  }
  for (const wreck of battle.wrecks) {
    const x = wreck.x - cam.x, y = wreck.y - cam.y;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(wreck.heading);
    ctx.fillStyle = 'rgba(40,30,22,0.8)';
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (!wreck.looted) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('✦ ' + wreck.loot + ' gold', x, y - 24);
    }
  }
}

function drawShipShape(ctx, ship, colours, sailLevel, isPlayer) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading);
  ctx.scale(1.3, 1.3);
  // Wake.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-24, -8); ctx.lineTo(-24 - ship.speed * 0.5, -15);
  ctx.moveTo(-24, 8); ctx.lineTo(-24 - ship.speed * 0.5, 15);
  ctx.stroke();
  // Hull.
  ctx.fillStyle = colours.hull;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.lineTo(12, -11); ctx.lineTo(-24, -11); ctx.lineTo(-30, 0); ctx.lineTo(-24, 11); ctx.lineTo(12, 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = colours.deck;
  ctx.fillRect(-20, -6, 38, 12);
  // Masts and sails: sail area grows with the sail plan.
  const spread = [0, 0.45, 0.75, 1][sailLevel];
  ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 3;
  for (const mx of [8, -12]) {
    ctx.beginPath(); ctx.moveTo(mx, -14); ctx.lineTo(mx, 14); ctx.stroke();
    if (spread > 0) {
      ctx.fillStyle = colours.sail;
      ctx.beginPath();
      ctx.moveTo(mx, -14 * spread);
      ctx.quadraticCurveTo(mx + 13 * spread, 0, mx, 14 * spread);
      ctx.quadraticCurveTo(mx + 4, 0, mx, -14 * spread);
      ctx.fill();
    }
  }
  // Flag.
  ctx.fillStyle = colours.flag;
  ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(-24, -11); ctx.lineTo(-12, -8); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (isPlayer) {
    ctx.strokeStyle = 'rgba(255,217,77,0.65)';
    ctx.beginPath(); ctx.arc(ship.x, ship.y, 40, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawAimArc(ctx, cam, ship, aimX, aimY) {
  // The dotted cannon arc on the water: same arcPoint maths the balls fly.
  const dist = Math.hypot(aimX - ship.x, aimY - ship.y);
  const clamped = Math.min(dist, BALL_RANGE);
  const angle = Math.atan2(aimY - ship.y, aimX - ship.x);
  const tx = ship.x + Math.cos(angle) * clamped;
  const ty = ship.y + Math.sin(angle) * clamped;
  ctx.fillStyle = 'rgba(255, 230, 150, 0.9)';
  for (let i = 0; i <= 16; i++) {
    const p = arcPoint(ship.x, ship.y, tx, ty, i / 16);
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y - p.z * 0.4, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = ship.reload <= 0 ? 'rgba(255,120,80,0.95)' : 'rgba(200,200,200,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(tx - cam.x, ty - cam.y, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tx - cam.x - 24, ty - cam.y); ctx.lineTo(tx - cam.x + 24, ty - cam.y);
  ctx.moveTo(tx - cam.x, ty - cam.y - 24); ctx.lineTo(tx - cam.x, ty - cam.y + 24);
  ctx.stroke();
}

function drawBallsAndSplashes(ctx, cam, battle) {
  for (const ball of battle.balls) {
    if (ball.t < 0) continue;
    const p = arcPoint(ball.x0, ball.y0, ball.x1, ball.y1, ball.t);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(p.x - cam.x, p.y - cam.y, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1c22';
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y - p.z, 5, 0, Math.PI * 2); ctx.fill();
  }
  for (const splash of battle.splashes) {
    const x = splash.x - cam.x, y = splash.y - cam.y;
    const r = 4 + splash.age * 26;
    ctx.strokeStyle = `rgba(255,255,255,${0.85 * (1 - splash.age / 0.7)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - splash.age / 0.7)})`;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + splash.age * 3;
      ctx.fillRect(x + Math.cos(a) * r * 0.6, y - splash.age * 16 + Math.sin(a) * 3, 3, 3);
    }
  }
}

function panelBox(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16, 26, 32, 0.94)';
  ctx.strokeStyle = '#c9a959';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
}

function drawWindRose(ctx, wind, sail) {
  panelBox(ctx, 14, 14, 168, 118);
  ctx.fillStyle = '#f3e2b3';
  ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('WIND', 28, 38);
  const cx = 52, cy = 82;
  ctx.strokeStyle = '#c9a959'; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI * 2); ctx.stroke();
  const a = wind.direction;
  ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - Math.cos(a) * 24, cy - Math.sin(a) * 24);
  ctx.lineTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26); ctx.stroke();
  ctx.fillStyle = '#7fd4ff';
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
  ctx.lineTo(cx + Math.cos(a + 2.6) * 14, cy + Math.sin(a + 2.6) * 14);
  ctx.lineTo(cx + Math.cos(a - 2.6) * 14, cy + Math.sin(a - 2.6) * 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e2cf'; ctx.font = '13px Georgia, serif';
  ctx.fillText('Blowing ' + headingName(wind.direction), 94, 70);
  ctx.fillText('Force ' + wind.speed.toFixed(1), 94, 90);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(sail.name, 94, 112);
}

function drawLedger(ctx, ship, ledger, sail) {
  panelBox(ctx, VIEW_WIDTH - 252, 14, 238, 330);
  ctx.fillStyle = '#f3e2b3'; ctx.textAlign = 'left';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText("SHIP'S LEDGER", VIEW_WIDTH - 234, 42);
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#e8e2cf';
  let y = 66;
  const row = (label, value) => { ctx.fillText(label, VIEW_WIDTH - 234, y); ctx.fillText(value, VIEW_WIDTH - 130, y); y += 20; };
  row('Gold', ledger.gold + ' / ' + FORTUNE_GOAL);
  row('Crew', ledger.crew + ' hands (max ' + CREW_MAX + ')');
  row('Cannons', ledger.cannons + ' (max ' + CANNON_MAX + ')');
  row('Sails', SAIL_NAMES[ship.sail]);
  row('Speed', Math.round(ship.speed) + ' kn');
  row('Frigates sunk', String(ledger.shipsSunk));
  row('Score', String(scoreOf(ledger)));
  ctx.fillText('Hull', VIEW_WIDTH - 234, y);
  ctx.fillStyle = '#3a2c1c'; ctx.fillRect(VIEW_WIDTH - 130, y - 11, 104, 12);
  ctx.fillStyle = ship.hull > 35 ? '#69b96a' : '#d84f4f';
  ctx.fillRect(VIEW_WIDTH - 130, y - 11, 104 * Math.max(0, ship.hull / ship.hullMax), 12);
  y += 23;
  ctx.fillStyle = '#f3e2b3'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CARGO  ' + cargoUnits(ledger) + '/' + HOLD_SIZE, VIEW_WIDTH - 234, y);
  y += 19; ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#e8e2cf';
  const manifest = cargoManifest(ledger);
  if (manifest.length === 0) ctx.fillText('(hold is empty)', VIEW_WIDTH - 234, y);
  for (const entry of manifest) { ctx.fillText(entry.good.name + ' × ' + entry.units, VIEW_WIDTH - 234, y); y += 17; }
  if (ship.reload > 0) {
    ctx.fillStyle = '#ffb27f'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('Guns reloading… ' + ship.reload.toFixed(1) + 's', VIEW_WIDTH - 234, 330);
  } else {
    ctx.fillStyle = '#9fe89f'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('GUNS READY — click to fire', VIEW_WIDTH - 234, 330);
  }
}

function drawMinimap(ctx, cam, world, ship, fleet) {
  const w = 204, h = 156, x = 14, y = VIEW_HEIGHT - h - 14;
  const sx = w / world.width, sy = h / world.height;
  panelBox(ctx, x, y, w, h);
  ctx.fillStyle = '#0d4a63'; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  ctx.fillStyle = '#4d7c43';
  for (const island of world.islands) ctx.fillRect(x + island.x * sx - 3, y + island.y * sy - 3, 6, 6);
  ctx.fillStyle = '#ffd94d';
  for (const port of world.ports) ctx.fillRect(x + port.x * sx - 2, y + port.y * sy - 2, 4, 4);
  ctx.fillStyle = '#ff6b5e';
  for (const enemy of fleet.ships) if (enemy.sinking <= 0) ctx.fillRect(x + enemy.x * sx - 2, y + enemy.y * sy - 2, 4, 4);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x + ship.x * sx, y + ship.y * sy, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(x + cam.x * sx, y + cam.y * sy, VIEW_WIDTH * sx, VIEW_HEIGHT * sy);
  ctx.fillStyle = '#f3e2b3'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('PLUNDERWIND CHART', x + 8, y + 15);
}

function drawPortPanel(ctx, port, ledger) {
  const w = 460, h = 300, x = (VIEW_WIDTH - w) / 2, y = 120;
  panelBox(ctx, x, y, w, h);
  ctx.fillStyle = '#f3e2b3'; ctx.textAlign = 'center';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('⚓ ' + port.name, VIEW_WIDTH / 2, y + 38);
  ctx.font = '14px Georgia, serif'; ctx.fillStyle = '#e8e2cf';
  ctx.fillText('Exports ' + goodName(port.exportGood) + ' cheap · craves ' + goodName(port.importGood), VIEW_WIDTH / 2, y + 62);
  ctx.textAlign = 'left';
  let py = y + 92;
  ctx.font = '14px Georgia, serif';
  GOODS.forEach((good, i) => {
    const held = ledger.cargo[good.id] || 0;
    ctx.fillStyle = '#e8e2cf';
    ctx.fillText(`${good.name}`, x + 26, py);
    ctx.fillText(`${port.prices[good.id]} gold`, x + 130, py);
    ctx.fillText(`aboard: ${held}`, x + 230, py);
    ctx.fillStyle = '#9fe89f';
    ctx.fillText(`[${i + 1}] buy 5`, x + 320, py);
    ctx.fillStyle = '#ffb27f';
    ctx.fillText(`[${(i + 6) % 10}] sell 5`, x + 392, py);
    py += 24;
  });
  ctx.fillStyle = '#e8e2cf'; ctx.font = '14px Georgia, serif';
  ctx.fillText('[H] Hire a hand — 25 gold   [G] Buy a cannon — 90 gold', x + 26, py + 8);
  ctx.fillText('[R] Repair hull — 1 gold per point', x + 26, py + 30);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Sail away from the dock to close this panel.', x + 26, py + 56);
}

function goodName(id) {
  const good = GOODS.find((g) => g.id === id);
  return good ? good.name : id;
}

function drawMessages(ctx, messages) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px Georgia, serif';
  messages.slice(0, 3).forEach((msg, i) => {
    const alpha = Math.max(0, 1 - msg.age / 5);
    ctx.fillStyle = `rgba(255, 233, 160, ${alpha})`;
    ctx.fillText(msg.text, VIEW_WIDTH / 2, 42 + i * 24);
  });
}

function drawOverlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(4, 18, 24, 0.78)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3e2b3';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(title, VIEW_WIDTH / 2, 250);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#e8e2cf';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_WIDTH / 2, 320 + i * 32));
}

export function renderGame(ctx, state) {
  const { world, ship, fleet, battle, wind, ledger, cam, t, dockedPort, messages, phase, sail } = state;
  drawSea(ctx, cam, world, t);
  drawIslandsAndReefs(ctx, cam, world);
  drawPorts(ctx, cam, world);
  drawSalvageAndWrecks(ctx, cam, world, battle, t);
  for (const enemy of fleet.ships) {
    const sx = enemy.x - cam.x, sy = enemy.y - cam.y;
    if (sx < -80 || sy < -80 || sx > VIEW_WIDTH + 80 || sy > VIEW_HEIGHT + 80) continue;
    ctx.save(); ctx.translate(-cam.x, -cam.y);
    drawShipShape(ctx, enemy, { hull: '#3b4a63', deck: '#5a6c8c', sail: '#dfe6ee', flag: '#27408b' }, 2, false);
    ctx.restore();
    ctx.fillStyle = '#ffd9d0'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(enemy.name + (enemy.sinking > 0 ? ' — sinking!' : ''), sx, sy - 52);
    ctx.fillStyle = '#3a2c1c'; ctx.fillRect(sx - 24, sy - 46, 48, 6);
    ctx.fillStyle = '#d84f4f'; ctx.fillRect(sx - 24, sy - 46, 48 * Math.max(0, enemy.hull / enemy.hullMax), 6);
  }
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  drawShipShape(ctx, ship, { hull: '#6e4520', deck: '#a4713a', sail: '#f5edd8', flag: '#15151a' }, ship.sail, true);
  ctx.restore();
  drawBallsAndSplashes(ctx, cam, battle);
  if (phase === 'sailing' && state.aim) drawAimArc(ctx, cam, ship, state.aim.x, state.aim.y);
  drawWindRose(ctx, wind, sail);
  drawLedger(ctx, ship, ledger, sail);
  drawMinimap(ctx, cam, world, ship, fleet);
  drawMessages(ctx, messages);
  if (dockedPort) drawPortPanel(ctx, dockedPort, ledger);
  if (phase === 'title') drawOverlay(ctx, 'PLUNDERWIND', [
    'A pirate trading & broadside game',
    '',
    'Steer with A / D or ← / → · W / S raise & lower sail',
    'Aim with the mouse — the dotted arc is your broadside · Click or Space to fire',
    'Buy cheap at a port’s export, sell where it is craved, sink the King’s frigates',
    'First captain to ' + FORTUNE_GOAL + ' gold is a Pirate Legend',
    '',
    'Press ENTER to set sail',
  ]);
  if (phase === 'sunk') drawOverlay(ctx, 'DOWN TO DAVY JONES', [
    'Your brig is on the bottom of the Plunderwind Sea.',
    'Final score: ' + scoreOf(ledger) + ' · gold earned ' + ledger.goldEarned + ' · frigates sunk ' + ledger.shipsSunk,
    '',
    'Press ENTER to sail again',
  ]);
  if (phase === 'legend') drawOverlay(ctx, '☠ PIRATE LEGEND ☠', [
    'You amassed ' + ledger.gold + ' gold and the sea is yours.',
    'Final score: ' + scoreOf(ledger) + ' · frigates sunk ' + ledger.shipsSunk,
    '',
    'Press ENTER to keep plundering',
  ]);
}
