import test from 'node:test';
import assert from 'node:assert/strict';
import { makeValidator, parseJson } from '../lib/validate.js';
const v = makeValidator(['sam', 'nina']);

test('unknown people and unknown actions are dropped', () => {
  assert.deepEqual(v({ actions: [{ type: 'add_people', ids: ['sam', 'ghost'] }, { type: 'send_invite' }, { type: 'constructor' }, null] }).actions,
    [{ type: 'add_people', ids: ['sam'], why: 'Added by request' }]);
});
test('bad values are dropped', () => {
  assert.deepEqual(v({ actions: [{ type: 'set_length', minutes: 4 }, { type: 'set_length', minutes: 481 }, { type: 'set_length', minutes: 20.5 }, { type: 'add_rule', label: 'x', from: 12, to: 9 }, { type: 'move' }, { type: 'move', days: [12] }] }).actions, []);
});
test('custom lengths are accepted', () => {
  assert.deepEqual(v({ actions: [{ type: 'set_length', minutes: 20 }] }).actions, [{ type: 'set_length', minutes: 20 }]);
});
test('options need a label and a valid action', () => {
  assert.equal(v({ options: [{ label: 'Sam', actions: [{ type: 'add_people', ids: ['sam'] }] }, { label: 'None', actions: [] }] }).options.length, 1);
});
test('JSON is found inside a code fence', () => assert.deepEqual(parseJson('```json\n{"a":1}\n```'), { a: 1 }));
