import test from 'node:test';
import assert from 'node:assert/strict';
import {notice,restore} from '../src/utils/feedback.js';
test('Undo expires after five seconds and restores once',()=>{
  const n=notice('Deleted',{item:{id:1},index:0},0);
  const data={items:[]};
  assert.equal(restore(data,n,5000),data);
  const next=restore(data,n,4999);
  assert.deepEqual(restore(next,n,4999).items,[n.item]);
});
test('restoring keeps intervening entries and ignores non-actionable notices',()=>{
 const data={items:[{id:'new'},{id:'existing'}]};
 const restored=restore(data,notice('deleted',{item:{id:'removed'},index:1}));
 assert.deepEqual(restored.items.map(i=>i.id),['new','removed','existing']);
 assert.equal(restore(restored,notice('error',{error:true})),restored);
});
