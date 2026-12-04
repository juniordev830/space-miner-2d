/** Pure game rules, with no dependency on PixiJS or the browser. */
export function clamp(value, low, high) {
  if (!Number.isFinite(value) || !Number.isFinite(low) || !Number.isFinite(high) || low > high) {
    throw new RangeError('Invalid clamp arguments');
  }
  return Math.max(low, Math.min(high, value));
}
function axisBounds(size, padding) {
  if (!Number.isFinite(size) || size < 0 || !Number.isFinite(padding) || padding < 0) {
    throw new RangeError('Invalid playfield bounds');
  }
  const edge = Math.min(size / 2, padding);
  return [edge, size - edge];
}

export function keepOnAxis(position, size, padding) {
  const [low, high] = axisBounds(size, padding);
  return clamp(position, low, high);
}

export function spawnOnAxis(size, radius, roll) {
  const padding = Math.max(radius, Math.min(115, size / 4));
  const [low, high] = axisBounds(size, padding);
  if (!Number.isFinite(roll) || roll < 0 || roll > 1 ||
      !Number.isFinite(radius) || radius < 0) {
    throw new RangeError('Invalid rock radius or spawn roll');
  }
  return low + (high - low) * roll;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function inMiningRange(distanceValue, range) {
  return Number.isFinite(distanceValue) && Number.isFinite(range) && distanceValue >= 0 && range >= 0 && distanceValue <= range;
}
export function mineHit(durability, power) {
  if (!Number.isInteger(durability) || durability <= 0 || !Number.isInteger(power) || power <= 0) {
    throw new RangeError('Durability and power must be positive integers');
  }
  return Math.max(0, durability - power);
}
export function canUpgrade(ore, cost = 5) {
  return Number.isInteger(ore) && Number.isInteger(cost) && cost > 0 && ore >= cost;
}
