import test from 'node:test';
import assert from 'node:assert/strict';

import { buildNotificationTrigger as buildTrigger } from '../src/utils/triggers.js';
import {readTimeout,mustLock} from '../src/utils/security.js';

test('lock is opt-in and checks background, timeout and corrupted settings',()=>{
 assert.equal(readTimeout(null),null);
 assert.throws(()=>readTimeout('wrong'));
 assert.equal(mustLock(null,0,1000000,true),false);
 assert.equal(mustLock(5,0,100,true),true);
 assert.equal(mustLock(1,0,59999),false);
 assert.equal(mustLock(1,0,60000),true);
});

test('yearly trigger uses 0-indexed month for January and December', () => {
  const jan = buildTrigger(new Date(2027, 0, 15, 9, 30), 'yearly');
  assert.equal(jan.month, 0);
  assert.equal(jan.day, 15);
  assert.equal(jan.hour, 9);
  assert.equal(jan.minute, 30);

  const dec = buildTrigger(new Date(2027, 11, 25, 18, 0), 'yearly');
  assert.equal(dec.month, 11);
  assert.equal(dec.day, 25);
});

test('yearly trigger handles leap year Feb 29', () => {
  const leap = buildTrigger(new Date(2028, 1, 29, 8, 0), 'yearly');
  assert.equal(leap.month, 1);
  assert.equal(leap.day, 29);
});

test('monthly trigger clamps day to 28', () => {
  const monthly = buildTrigger(new Date(2027, 0, 31, 10, 0), 'monthly');
  assert.equal(monthly.day, 28);
});
