import test from 'node:test';
import assert from 'node:assert/strict';
import {migrateBudgetData} from '../src/utils/budgetData.js';
import {balances,transfer,reconcile} from '../src/utils/accounts.js';
import {applyTransactionEdit} from '../src/utils/transactions.js';
import {notice,restore} from '../src/utils/feedback.js';
import {activity} from '../src/utils/activity.js';

test('legacy, opening, account edit, delete and undo',()=>{
 const d=migrateBudgetData({items:[{id:'a',amount:20,type:'income'}]});
 assert.equal(d.items[0].accountId,'legacy');
 d.accounts=d.accounts.map(a=>({...a,opening:a.id==='purse'?100:0}));
 assert.equal(balances(d).combined,120);
 d.items=applyTransactionEdit(d.items,'a',{amount:30,type:'expense',accountId:'purse'});
 assert.equal(balances(d).byId.purse,70);
 const deleted={...d,items:[]};
 assert.equal(balances(deleted).combined,100);
 assert.equal(balances(restore(deleted,notice('deleted',{item:d.items[0],index:0}))).combined,70);
});
test('atomic, idempotent transfer and fee, reconciliation excluded from analytics',()=>{
 const move={id:'x',from:'boc',to:'frimi',amount:100,fee:2,date:new Date().toISOString()};
 const d=transfer(migrateBudgetData(null),move);
 assert.equal(transfer(d,move),d);
 assert.equal(balances(d).byId.boc,-102);
 assert.equal(balances(d).byId.frimi,100);
 const next=reconcile(d,'boc',10,'y',move.date);
 assert.equal(balances(next).combined,110);
 assert.equal(activity(next.items,'7D').at(-1).expense,2);
 assert.throws(()=>transfer(d,{...move,to:'boc'}));
});
test('subscription and BNPL entries reduce only selected accounts',()=>{
 const d=migrateBudgetData({items:[{type:'expense',category:'Subscriptions',amount:10,accountId:'commercial'},{type:'expense',category:'Buy Now, Pay Later',amount:15,accountId:'boc'}]});
 assert.equal(balances(d).byId.commercial,-10);
 assert.equal(balances(d).byId.boc,-15);
});
test('activity rolls across years, bins cents and excludes transfer principal',()=>{
 const now=new Date(2026,0,2);
 const rows=['income','expense','transfer'].map(type=>({type,amount:42.13,date:new Date(2025,11,31)}));
 for(const [period,length] of [['7D',7],['30D',30],['3M',3],['6M',6],['YTD',1]]){
 const series=activity(rows,period,now);
 assert.equal(series.length,length);
 for(const key of ['income','expense'])assert.equal(series.reduce((a,p)=>a+p[key],0),period==='YTD'?0:42.13);
 }
});
