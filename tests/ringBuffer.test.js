import test from 'node:test';
import assert from 'node:assert/strict';
import { RingBuffer } from '../src/core/ringBuffer.js';

test('环形缓冲保持顺序、覆盖最旧值且不需要 shift', () => {
  const ring = new RingBuffer(3);
  [1, 2, 3, 4, 5].forEach((value) => ring.push(value));
  assert.equal(ring.size, 3);
  assert.deepEqual(ring.toArray(), [3, 4, 5]);
  assert.deepEqual([...ring], [3, 4, 5]);
  assert.equal(ring.at(-1), undefined);
  assert.equal(ring.at(3), undefined);
});

test('clear 可复用同一实例', () => {
  const ring = new RingBuffer(2);
  ring.push('a');
  ring.push('b');
  ring.clear();
  ring.push('c');
  assert.deepEqual(ring.toArray(), ['c']);
  assert.throws(() => new RingBuffer(0));
});
