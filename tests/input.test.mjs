import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/input.mjs';

test('keyboard and pointers independently hold the same command', () => {
  const input = createInput();
  input.pressKey(' ');
  input.pressPointer(1, ' ');
  input.pressPointer(2, ' ');
  input.releaseKey(' ');
  input.releasePointer(1);
  assert.ok(input.active(' '));
  input.releasePointer(2);
  assert.equal(input.active(' '), false);
});
test('pointer cancellation does not cancel another direction; clear resets all', () => {
  const input = createInput();
  input.pressPointer(1, 'arrowleft');
  input.pressPointer(2, ' ');
  input.pressKey('d');
  input.releasePointer(1);
  assert.equal(input.active('arrowleft'), false);
  assert.ok(input.active(' '));
  input.clear();
  assert.equal(input.active(' '), false);
  assert.equal(input.active('d'), false);
});
