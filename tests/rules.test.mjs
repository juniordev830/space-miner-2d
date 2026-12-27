import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, keepOnAxis, spawnOnAxis, distance, inMiningRange, mineHit, canUpgrade, nearestAsteroid, miningHint } from '../src/rules.mjs';

test('clamp keeps ship inside valid bounds', () => {
  assert.equal(clamp(-4, 0, 50), 0);
  assert.equal(clamp(70, 0, 50), 50);
  assert.equal(clamp(25, 0, 50), 25);
  assert.throws(() => clamp(NaN, 0, 50), RangeError);
});
test('distance uses 2D Euclidean geometry', () => {
  assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
});
test('mining range includes boundary and rejects invalid values', () => {
  assert.equal(inMiningRange(115, 115), true);
  assert.equal(inMiningRange(116, 115), false);
  assert.equal(inMiningRange(-1, 115), false);
  assert.equal(inMiningRange(NaN, 115), false);
});
test('mining consumes durability and never returns negative', () => {
  assert.equal(mineHit(5, 2), 3);
  assert.equal(mineHit(1, 3), 0);
  assert.throws(() => mineHit(0, 1), RangeError);
  assert.throws(() => mineHit(1, 0), RangeError);
});
test('upgrades require enough valid ore', () => {
  assert.equal(canUpgrade(4), false);
  assert.equal(canUpgrade(5), true);
  assert.equal(canUpgrade(15), true);
  assert.equal(canUpgrade(-1), false);
});

test('shrinking the playfield keeps object centers visible', () => {
  assert.equal(keepOnAxis(720, 240, 35), 205);
  assert.equal(keepOnAxis(-30, 180, 20), 20);
  assert.equal(keepOnAxis(50, 240, 18), 50);
  assert.equal(keepOnAxis(240, 30, 20), 15);
});

test('asteroid spawning uses safe edges and spreads around small fields', () => {
  assert.equal(spawnOnAxis(1000, 35, 0), 115);
  assert.equal(spawnOnAxis(1000, 35, 1), 885);
  assert.deepEqual([0, 0.5, 1].map(roll => spawnOnAxis(120, 35, roll)), [35, 60, 85]);
  assert.deepEqual([0, 1].map(roll => spawnOnAxis(30, 35, roll)), [15, 15]);
  assert.throws(() => spawnOnAxis(120, -1, 0.5), RangeError);
  assert.throws(() => spawnOnAxis(120, 35, 2), RangeError);
});

test('nearest asteroid keeps the first rock on a tie and never modifies the field', () => {
  const ship = Object.freeze({x: 0, y: 0});
  const farther = Object.freeze({x: 10, y: 10});
  const first = Object.freeze({x: 3, y: 4});
  const second = Object.freeze({x: -3, y: 4});
  const rocks = Object.freeze([farther, first, second]);
  assert.deepEqual(nearestAsteroid(ship, rocks), {rock: first, distance: 5});
  assert.equal(nearestAsteroid(ship, []).rock, null);
});

test('mining hint agrees with the extraction radius including its exact boundary', () => {
  const ship = {x: 0, y: 0};
  assert.equal(miningHint(ship, nearestAsteroid(ship, [{x: 115, y: 0}]), 115), 'Ao alcance');
  assert.equal(miningHint(ship, nearestAsteroid(ship, [{x: 116, y: 0}]), 115), 'Fora · direita');
  assert.equal(miningHint(ship, nearestAsteroid(ship, []), 115), 'Sem asteroides');
});

test('out-of-range asteroid hint supports all eight directions on screen', () => {
  const ship = {x: 100, y: 100};
  for (const [dx, dy, direction] of [
    [200, 0, 'direita'], [200, 200, 'abaixo à direita'],
    [0, 200, 'abaixo'], [-200, 200, 'abaixo à esquerda'],
    [-200, 0, 'esquerda'], [-200, -200, 'acima à esquerda'],
    [0, -200, 'acima'], [200, -200, 'acima à direita']
  ]) {
    const nearest = nearestAsteroid(ship, [{x: ship.x + dx, y: ship.y + dy}]);
    assert.equal(miningHint(ship, nearest, 115), 'Fora · ' + direction);
  }
});
