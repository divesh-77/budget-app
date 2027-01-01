import {recordBnplPayment} from './bnpl.js';
import {advanceBillingDate} from './subscriptions.js';

export function postPayment(data, transaction, {planId,subscriptionId,billingDateIso}){
 if(!data.accounts.some(a=>a.id===transaction.accountId&&!a.archived)||
    data.items.some(i=>i.id===transaction.id)||!(transaction.amount>0))return data;
 const items=[transaction,...data.items];
 if(planId){
 const plan=data.bnplPlans.find(p=>p.id===planId);
 if(!plan||Math.round(transaction.amount*100)>plan.schedule.reduce((total,i)=>total+Math.round((i.amount-i.paidAmount)*100),0))return data;
 return {...data,items,bnplPlans:data.bnplPlans.map(p=>p===plan?recordBnplPayment(p,1,transaction.amount):p)};
 }
 const sub=data.subscriptions.find(s=>s.id===subscriptionId);
 if(sub?.status!=='active'||!transaction.subscriptionPaymentKey||
 data.items.some(i=>i.subscriptionPaymentKey===transaction.subscriptionPaymentKey))return data;
 return {...data,items,subscriptions:data.subscriptions.map(s=>s===sub?
 {...s,nextBillingDate:advanceBillingDate(s.nextBillingDate||billingDateIso,s.cycle,s.customDays)}:s)};
}
