// The wind model: a sea-wide wind that slowly veers and gusts, and the
// point-of-sail table that turns a heading into speed. Sailing straight into
// the wind ("in irons") nearly stops the ship; running before it is fastest.

export const POINT_OF_SAIL = [
  { upTo: 0.45, name: 'In irons', factor: 0.12 },
  { upTo: 0.95, name: 'Close hauled', factor: 0.55 },
  { upTo: 1.85, name: 'Beam reach', factor: 0.85 },
  { upTo: 2.65, name: 'Broad reach', factor: 1.0 },
  { upTo: Math.PI + 0.01, name: 'Running', factor: 0.95 },
];

export function createWind(rng) {
  return {
    direction: rng() * Math.PI * 2, // where the wind blows TOWARD, radians
    speed: 0.75 + rng() * 0.4, // 0.6 .. 1.3 multiplier on ship speed
    targetDirection: 0,
    targetSpeed: 0.9,
    shiftTimer: 6,
  };
}

export function updateWind(wind, rng, dt) {
  wind.shiftTimer -= dt;
  if (wind.shiftTimer <= 0) {
    wind.shiftTimer = 9 + rng() * 10;
    wind.targetDirection = wind.direction + (rng() - 0.5) * 1.5;
    wind.targetSpeed = 0.6 + rng() * 0.7;
  }
  let drift = angleDelta(wind.direction, wind.targetDirection);
  wind.direction += drift * Math.min(1, dt * 0.25);
  wind.speed += (wind.targetSpeed - wind.speed) * Math.min(1, dt * 0.25);
}

// Smallest signed turn from angle a to angle b, in [-PI, PI].
export function angleDelta(a, b) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// How well a ship on `heading` uses a wind blowing toward `windDirection`.
export function pointOfSail(heading, windDirection) {
  const off = Math.abs(angleDelta(heading, windDirection + Math.PI));
  for (const row of POINT_OF_SAIL) if (off <= row.upTo) return row;
  return POINT_OF_SAIL[POINT_OF_SAIL.length - 1];
}
