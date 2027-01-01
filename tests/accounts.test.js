import {postPayment} from '../src/utils/payments.js';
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

test('posting commitments atomically updates schedule and ledger once',()=>{
 const date='2026-01-01T00:00:00.000Z';
 const initial=migrateBudgetData({subscriptions:[{id:'s',cycle:'monthly',status:'active',nextBillingDate:date}],bnplPlans:[{id:'p',schedule:[{index:1,paidAmount:0,amount:50}]}]});
 const tx={id:'a',amount:25,type:'expense',accountId:'purse',date};
 const d=postPayment(initial,tx,{planId:'p'});
 assert.equal(d.bnplPlans[0].schedule[0].paidAmount,25);
 assert.equal(postPayment(d,tx,{planId:'p'}),d);
 const sub={...tx,id:'b',accountId:'boc',subscriptionPaymentKey:'s|'+date};
 const paid=postPayment(d,sub,{subscriptionId:'s',billingDateIso:date});
 assert.notEqual(paid.subscriptions[0].nextBillingDate,date);
 assert.equal(postPayment(paid,{...sub,id:'c'},{subscriptionId:'s'}),paid);
 assert.equal(balances(paid).combined,-50);
});

test('archive and inclusion only affect the combined view and survive a restart',()=>{
 const data=migrateBudgetData(null);
 const before=transfer(data,{id:'move',from:'commercial',to:'purse',amount:10.55,fee:0,date:new Date().toISOString()});
 const next=migrateBudgetData(JSON.parse(JSON.stringify({...before,accounts:before.accounts.map(a=>a.id==='commercial'?{...a,archived:true}:a)})));
 assert.equal(balances(next).combined,10.55);
 assert.equal(balances(next).byId.commercial,-10.55);
 assert.equal(next.items.length,0);
 assert.throws(()=>transfer(next,{id:'blocked',from:'commercial',to:'purse',amount:1,fee:0}));
 next.accounts=next.accounts.map(a=>a.id==='purse'?{...a,include:false}:a);
 assert.equal(balances(next).combined,0);
});
