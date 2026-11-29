// Broadsides: cannonballs fly a visible arc and splash where they land. The
// arc the player aims with is the same maths the balls fly, so the dotted
// line on the water is an honest promise.

export const BALL_FLIGHT_TIME = 0.9;
export const BALL_RANGE = 430;

export function createBattle() {
  return { balls: [], splashes: [], wrecks: [] };
}

// Points along the arc from (x0,y0) to (x1,y1); z is height above the water.
export function arcPoint(x0, y0, x1, y1, t) {
  return {
    x: x0 + (x1 - x0) * t,
    y: y0 + (y1 - y0) * t,
    z: Math.sin(t * Math.PI) * 46,
  };
}

export function fireBroadside(battle, shooter, targetX, targetY, cannons, rng) {
  const dist = Math.hypot(targetX - shooter.x, targetY - shooter.y);
  const clamped = Math.min(dist, BALL_RANGE);
  const baseAngle = Math.atan2(targetY - shooter.y, targetX - shooter.x);
  for (let i = 0; i < cannons; i++) {
    const spread = (rng() - 0.5) * 0.16;
    const range = clamped * (0.88 + rng() * 0.24);
    battle.balls.push({
      x0: shooter.x, y0: shooter.y,
      x1: shooter.x + Math.cos(baseAngle + spread) * range,
      y1: shooter.y + Math.sin(baseAngle + spread) * range,
      t: -i * 0.07, // ripple fire down the gun deck
      from: shooter,
    });
  }
}

// Advances balls; on landing, damages any ship (other than the shooter)
// caught in the splash and returns a list of hit reports for the caller.
export function updateBattle(battle, ships, dt) {
  const hits = [];
  for (const ball of battle.balls) {
    ball.t += dt / BALL_FLIGHT_TIME;
    if (ball.t < 1) continue;
    battle.splashes.push({ x: ball.x1, y: ball.y1, age: 0 });
    for (const ship of ships) {
      if (ship === ball.from || ship.sinking > 0) continue;
      const d = Math.hypot(ship.x - ball.x1, ship.y - ball.y1);
      if (d < ship.radius + 16) {
        const damage = Math.max(4, Math.round(15 * (1 - d / (ship.radius + 16)) + 5));
        ship.hull -= damage;
        hits.push({ ship, damage, x: ball.x1, y: ball.y1 });
      }
    }
  }
  battle.balls = battle.balls.filter((b) => b.t < 1);
  for (const splash of battle.splashes) splash.age += dt;
  battle.splashes = battle.splashes.filter((s) => s.age < 0.7);
  for (const wreck of battle.wrecks) wreck.age += dt;
  battle.wrecks = battle.wrecks.filter((w) => w.age < 20);
  return hits;
}

export function sinkShip(battle, ship, rng) {
  ship.sinking = 0.001;
  battle.wrecks.push({
    x: ship.x, y: ship.y, heading: ship.heading, age: 0,
    loot: 40 + Math.floor(rng() * 70),
    looted: false,
  });
}
