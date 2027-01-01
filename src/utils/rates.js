import {CURRENCIES} from '../constants/preferences.js';

export const stale=(p,now=Date.now())=>!p.rateTime||now>=(p.nextRateTime||p.rateTime+86400000);
export async function fetchRates(request=fetch,signal){
 const response=await request('https://open.er-api.com/v6/latest/LKR',{signal,credentials:'omit'});
 if(!response.ok)throw Error('Rate service unavailable');
 const r=await response.json();
 const rateTime=r.time_last_update_unix*1000;
 if(r.result!=='success'||r.base_code!=='LKR'||!Number.isFinite(rateTime)||rateTime<=0)throw Error('Invalid quotes');
 const automatic={LKR:1};
 for(const {code} of CURRENCIES.slice(1)){
 const n=r.rates?.[code];
 if(!Number.isFinite(n)||n<=0||!Number.isFinite(1/n))throw Error('Missing rate for '+code);
 automatic[code]=Number((1/n).toPrecision(9));
 }
 return {automatic,rateTime,nextRateTime:Math.min(rateTime+36*3600000,r.time_next_update_unix*1000||rateTime+86400000)};
}
export function withRates(p,quote){
 if(p.rateTime>quote.rateTime)return p;
 const overrides=p.overrides??Object.fromEntries(Object.entries(p.exchangeRates||{}).filter(([k])=>k!=='LKR'));
 return {...p,...quote,overrides,exchangeRates:{...quote.automatic,...overrides,LKR:1}};
}
export function original(originalAmount,p){
 const originalCurrency=p.defaultCurrency||'LKR';
 const conversionRate=originalCurrency==='LKR'?1:Number(p.exchangeRates[originalCurrency]);
 if(!(conversionRate>0&&Number.isFinite(conversionRate)))throw RangeError('Missing exchange rate');
 return {originalCurrency,originalAmount,conversionRate};
}
