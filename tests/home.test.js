import {floatingBottom} from '../src/utils/feedback.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {colomboClock, quotes} from '../src/utils/quotes.js';
test('local midnight rotates one of 100+ distinct daily quotes',()=>{
  assert.ok(new Set(quotes).size>=100);
  const midnight=Date.parse('2026-08-01T18:30:00Z');
  assert.equal(colomboClock(midnight-1).next,1);
  assert.equal(colomboClock(midnight).hour,0);
  assert.notEqual(colomboClock(midnight-1).quote,colomboClock(midnight).quote);
  assert.equal(colomboClock(midnight).quote,colomboClock(midnight+86399999).quote);
});
test('button and feedback clear each scene edge once',()=>{
 assert.equal(floatingBottom('ios',83),97);
 assert.equal(floatingBottom('ios',0),14);
 assert.equal(floatingBottom('android',34),14);
});
