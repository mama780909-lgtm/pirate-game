// Plunderwind — entry point. Wires the sea, wind, ship, frigates, broadsides
// and ledger into one loop: sail the charted sea, trade between ports, sink
// the King's frigates, and amass FORTUNE_GOAL gold to become a Pirate Legend.

import { buildWorld, shoreDistance, nearestPort, WORLD_WIDTH, WORLD_HEIGHT, GOODS } from './world.js';
import { createWind, updateWind } from './wind.js';
import { createPlayerShip, updatePlayerShip, scrapeGround } from './ship.js';
import { createLedger, cargoUnits, buyGood, sellGood, hireCrew, buyCannon, repairHull, HOLD_SIZE, FORTUNE_GOAL } from './economy.js';
import { createEnemyFleet, updateEnemies } from './enemies.js';
import { createBattle, fireBroadside, updateBattle, sinkShip } from './combat.js';
import { createInput, consumePresses } from './input.js';
import { renderGame, cameraFor } from './render.js';
import { setupShotScene } from './shots.js';
import { makeRng } from './random.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotKind = params.get('shot');
const baseSeed = Number(params.get('seed') || 7);

let runNumber = 0;
let state = null;
let rng = null;

function newRun() {
  runNumber += 1;
  rng = makeRng(baseSeed * 1000 + runNumber);
  const world = buildWorld(baseSeed + runNumber);
  world.width = WORLD_WIDTH;
  world.height = WORLD_HEIGHT;
  state = {
    world,
    wind: createWind(rng),
    ship: createPlayerShip(),
    ledger: createLedger(),
    fleet: createEnemyFleet(),
    battle: createBattle(),
    phase: shotKind ? 'sailing' : 'title',
    dockedPort: null,
    messages: [],
    aim: null,
    cam: { x: 0, y: 0 },
    t: 0,
    sail: { name: 'Beam reach' },
  };
  if (shotKind) setupShotScene(state, shotKind, rng);
  else say('Welcome aboard, Captain.');
}

function say(text) {
  state.messages.unshift({ text, age: 0 });
  state.messages = state.messages.slice(0, 3);
}

const input = createInput(canvas);
window.addEventListener('keydown', unlockAudio);
window.addEventListener('mousedown', unlockAudio);

function handlePortKeys(code) {
  const port = state.dockedPort;
  if (!port || !code) return;
  const { ledger, ship } = state;
  const digit = /^Digit([1-9])$/.exec(code);
  if (digit) {
    const n = Number(digit[1]);
    if (n <= GOODS.length) {
      const bought = buyGood(ledger, port, GOODS[n - 1].id, 5);
      if (bought > 0) { say(`Bought ${bought} × ${GOODS[n - 1].name}`); sfx.trade(); }
      return;
    }
    const sellIndex = n - 6;
    if (sellIndex >= 0 && sellIndex < GOODS.length) {
      const sold = sellGood(ledger, port, GOODS[sellIndex].id, 5);
      if (sold > 0) { say(`Sold ${sold} × ${GOODS[sellIndex].id}`); sfx.coin(); }
    }
    return;
  }
  if (code === 'Digit0') {
    const sold = sellGood(ledger, port, GOODS[4].id, 5);
    if (sold > 0) { say('Sold ' + sold + ' × ' + GOODS[4].name); sfx.coin(); }
  }
  if (code === 'KeyH' && hireCrew(ledger)) { say('A new hand joins the crew'); sfx.trade(); }
  if (code === 'KeyG' && buyCannon(ledger)) { say('A new cannon is mounted'); sfx.trade(); }
  if (code === 'KeyR') {
    const fixed = repairHull(ledger, ship);
    if (fixed > 0) { say('Shipwrights patch ' + fixed + ' hull'); sfx.trade(); }
  }
}

function firePlayerGuns() {
  const { ship, ledger, battle } = state;
  if (ship.reload > 0 || !state.aim) return;
  fireBroadside(battle, ship, state.aim.x, state.aim.y, ledger.cannons, rng);
  ship.reload = Math.max(2.1, 5.6 - ledger.crew * 0.2);
  sfx.fire();
}

function step(dt) {
  const { ship, ledger, world, wind, fleet, battle } = state;
  state.t += dt;
  for (const msg of state.messages) msg.age += dt;
  state.messages = state.messages.filter((m) => m.age < 5);

  if (state.phase === 'title') {
    if (input.actionPressed === 'Enter') state.phase = 'sailing';
    consumePresses(input);
    return;
  }
  if (state.phase === 'sunk' || state.phase === 'legend') {
    if (input.actionPressed === 'Enter') newRun();
    consumePresses(input);
    return;
  }

  updateWind(wind, rng, dt);
  state.sail = updatePlayerShip(ship, input, wind, world, ledger.crew, cargoUnits(ledger), HOLD_SIZE, dt);
  if (scrapeGround(ship, shoreDistance(world, ship.x, ship.y), dt)) say('We are scraping the bottom!');

  state.dockedPort = nearestPort(world, ship.x, ship.y);
  handlePortKeys(input.actionPressed);

  if (!shotKind) {
    state.aim = {
      x: state.cam.x + input.mouseX,
      y: state.cam.y + input.mouseY,
    };
  }
  if (input.firePressed) firePlayerGuns();

  updateEnemies(fleet, rng, ship, wind, world, dt, (enemy, target) => {
    fireBroadside(battle, enemy, target.x + (rng() - 0.5) * 60, target.y + (rng() - 0.5) * 60, 3, rng);
    sfx.fire();
  });

  const allShips = [ship, ...fleet.ships];
  const hits = updateBattle(battle, allShips, dt);
  for (const hit of hits) {
    if (hit.ship === ship) { say('Hit! Hull -' + hit.damage); sfx.hit(); }
    else sfx.splash();
    if (hit.ship !== ship && hit.ship.hull <= 0 && hit.ship.sinking <= 0) {
      sinkShip(battle, hit.ship, rng);
      ledger.shipsSunk += 1;
      say(hit.ship.name + ' is sinking! Sail over her wreck to loot.');
      sfx.coin();
    }
  }
  if (ship.hull <= 0) { state.phase = 'sunk'; return; }

  for (const item of world.salvage) {
    if (item.taken) continue;
    if (Math.hypot(ship.x - item.x, ship.y - item.y) < 36) {
      item.taken = true;
      if (item.kind === 'chest') {
        const gold = 30 + Math.floor(rng() * 45);
        ledger.gold += gold; ledger.goldEarned += gold;
        say('A drowned chest! +' + gold + ' gold');
      } else {
        const good = GOODS[Math.floor(rng() * GOODS.length)];
        if (cargoUnits(ledger) < HOLD_SIZE) {
          ledger.cargo[good.id] = (ledger.cargo[good.id] || 0) + 2;
          say('Fished up a barrel of ' + good.name);
        } else { ledger.gold += 10; say('Barrel sold off for 10 gold'); }
      }
      sfx.coin();
    }
  }
  for (const wreck of battle.wrecks) {
    if (!wreck.looted && Math.hypot(ship.x - wreck.x, ship.y - wreck.y) < 40) {
      wreck.looted = true;
      ledger.gold += wreck.loot; ledger.goldEarned += wreck.loot;
      say('Looted the wreck: +' + wreck.loot + ' gold');
      sfx.coin();
    }
  }

  if (ledger.gold >= FORTUNE_GOAL) state.phase = 'legend';
  consumePresses(input);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shotKind) state.t = 1.2; // screenshot scenes hold their arranged pose
  else step(dt);
  state.cam = cameraFor(state.ship, state.world);
  renderGame(ctx, state);
  requestAnimationFrame(frame);
}

newRun();
requestAnimationFrame(frame);
