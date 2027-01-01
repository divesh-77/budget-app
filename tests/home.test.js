import {groups,homeLayout,moveModule,toggleModule,upcoming} from '../src/utils/home.js';
import {migrateBudgetData} from '../src/utils/budgetData.js';
import {accountOptions,initialAccounts} from '../src/utils/accounts.js';
import {pointIndex,linePath,resizeActivityFrame} from '../src/utils/activity.js';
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
test('account search includes active providers and preserves historical selections',()=>{
 const {accounts}=initialAccounts();
 accounts[1].archived=true;
 assert.equal(accountOptions(accounts,'all','',true)[0].id,'all');
 assert.equal(accountOptions(accounts,'all','commercial',true).length,0);
 assert.equal(accountOptions(accounts,'commercial','COMMERCIAL')[0].id,'commercial');
 assert.equal(accountOptions(accounts,'purse',' BOC ')[0].id,'boc');
});
test('one activity module, versioned order, visibility and financial records survive restart',()=>{
 const base=homeLayout();
 const next=toggleModule(moveModule(base,'activity',0),'quote');
 assert.equal(base.order[0],'quote');
 assert.equal(next.version,1);
 assert.equal(groups(next)[0][0],'activity');
 assert.equal(groups(next).flat().includes('quote'),false);
 const d=migrateBudgetData({items:[{id:'a',amount:5,type:'expense'}],preferences:{homeLayout:next,themeId:'forest'}});
 const loaded=migrateBudgetData(JSON.parse(JSON.stringify(d)));
 assert.deepEqual(loaded.preferences.homeLayout,next);
 assert.deepEqual(loaded.items,d.items);
 assert.equal(loaded.preferences.themeId,'forest');
 assert.deepEqual(homeLayout({order:['activity','activity','old']}).order,next.order);
 assert.deepEqual(groups(base.order.filter(id=>!base.hidden.includes(id)).reduce(toggleModule,base)),[]);
});
test('only upcoming bills are shown, with recurring dates rolled forward',()=>{
 const items=upcoming([{repeat:'once',date:'2020-01-01'},{day:2,repeat:'monthly',date:'2020-01-02'}],new Date(2026,11,25));
 assert.equal(items.length,1);
 assert.equal(items[0].due.getFullYear(),2027);
});

test('chart period transitions keep totals separate from normalized heights', () => {
  const frame = resizeActivityFrame([0, 1, 85000], 5);
  assert.deepEqual(frame, [0, 0.25, 0.5, 0.75, 1, 85000]);
  assert.deepEqual(resizeActivityFrame(frame, 1), [0, 85000]);
  assert.deepEqual(resizeActivityFrame([1, 500], 3), [1, 1, 1, 500]);
});
