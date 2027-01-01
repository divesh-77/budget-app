import {pointIndex,linePath} from '../src/utils/activity.js';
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
test('line inspection clamps both edges and supports January YTD',()=>{
 assert.equal(pointIndex(-8,212,7),0);
 assert.equal(pointIndex(106,212,7),3);
 assert.equal(pointIndex(240,212,7),6);
 assert.equal(pointIndex(80,212,1),0);
 assert.equal(linePath([1],212),'M6 12 H206');
 assert.match(linePath([0,1],212),/206 12$/);
});
