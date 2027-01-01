import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchRates,original,stale,withRates} from '../src/utils/rates.js';
import {CURRENCIES} from '../src/constants/preferences.js';
import {migrateBudgetData} from '../src/utils/budgetData.js';
import {fromBaseCurrency} from '../src/utils/financial.js';
test('public quote request, inverse rates, offline cache, expiry, historical snapshot',async()=>{
 const rates=Object.fromEntries(CURRENCIES.map(c=>[c.code,0.004]));
 const q=await fetchRates(async url=>{
 assert.equal(url,'https://open.er-api.com/v6/latest/LKR');
 return {ok:true,json:async()=>({result:'success',base_code:'LKR',time_last_update_unix:100,rates})};
 });
 const p=withRates({defaultCurrency:'USD',exchangeRates:{GBP:400}},q);
 const record={conversion:original(5,p),amount:1250};
 const d=migrateBudgetData(JSON.parse(JSON.stringify({items:[record],preferences:p})));
 assert.equal(d.preferences.exchangeRates.GBP,400);
 assert.equal(stale(p,101000),false);
 assert.equal(stale(p,90000000),true);
 const updated=withRates(d.preferences,{...q,automatic:{USD:300}});
 assert.equal(updated.exchangeRates.USD,300);
 assert.equal(d.items[0].conversion.conversionRate,250);
 await assert.rejects(fetchRates(async()=>({ok:false})));
 assert.throws(()=>fromBaseCurrency(5,'USD',{}));
});

test('reject incomplete quotes and never roll back a newer cache',async()=>{
 const cached={rateTime:1200,exchangeRates:{USD:100}};
 await assert.rejects(fetchRates(async()=>({ok:true,json:async()=>({result:'success',base_code:'LKR',time_last_update_unix:2,rates:{USD:0.01}})})),/Missing rate/);
 assert.equal(withRates(cached,{rateTime:1000}),cached);
});
