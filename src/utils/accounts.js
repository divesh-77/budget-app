export const providers = [
  'My Purse',
  'Commercial Bank of Ceylon',
  'Bank of Ceylon (BOC)',
  'FriMi',
  'Sampath Bank',
  'HNB',
  'People’s Bank',
  'Seylan Bank',
  'NDB',
  'DFCC',
  'Nations Trust Bank',
  'NSB',
  'Pan Asia Bank',
  'Union Bank',
  'Cargills Bank',
  'Amana Bank',
  'HSBC',
  'Standard Chartered',
];
export const colors = ['#22846E', '#2365C2', '#D58A18', '#9652CA', '#D24965'];
export function initialAccounts() {
  return {
    defaultAccount: 'purse',
    transfers: [],
    adjustments: [],
    accounts: [...providers.slice(0, 4), 'Legacy · Unassigned'].map(
      (name, i) => ({
        id: ['purse', 'commercial', 'boc', 'frimi', 'legacy'][i],
        name,
        provider: i === 4 ? '' : name,
        type: ['Cash', 'Bank', 'Bank', 'Digital wallet', 'Legacy'][i],
        opening: 0,
        currency: 'LKR',
        color: colors[i],
        icon: ['👛', '🏦', '🏦', '📱', '📁'][i],
        include: true,
      }),
    ),
  };
}
const cents = (n) => Math.round(n * 100);
export function balances(data) {
  const totals = Object.fromEntries(
    data.accounts.map((a) => [a.id, cents(a.opening)]),
  );
  for (const i of data.items)
    totals[i.accountId] += cents(i.amount) * (i.type === 'income' ? 1 : -1);
  for (const t of data.transfers) {
    totals[t.from] -= cents(t.amount);
    totals[t.to] += cents(t.amount);
  }
  for (const a of data.adjustments) totals[a.accountId] += cents(a.amount);
  const combined =
    data.accounts.reduce(
      (n, a) => n + (a.include && !a.archived ? totals[a.id] : 0),
      0,
    ) / 100;
  return {
    combined,
    byId: Object.fromEntries(
      Object.entries(totals).map(([id, n]) => [id, n / 100]),
    ),
  };
}
export function transfer(data, { id, from, to, amount, fee, date }) {
  if (
    from === to ||
    ![from, to].every((key) =>
      data.accounts.some((a) => a.id === key && !a.archived),
    ) ||
    ![amount, fee].every((n) => Number.isSafeInteger(cents(n))) ||
    cents(amount) <= 0 ||
    fee < 0
  )
    throw new RangeError('Choose two active accounts and valid amounts.');
  if (data.transfers.some((t) => t.id === id)) return data;
  const expense = {
    id: id + '-fee',
    accountId: from,
    type: 'expense',
    category: 'Transfer fee',
    date,
    amount: cents(fee) / 100,
    note: 'Transfer fee',
  };
  return {
    ...data,
    transfers: [
      { id, from, to, amount: cents(amount) / 100, date },
      ...data.transfers,
    ],
    items: cents(fee) ? [expense, ...data.items] : data.items,
  };
}
export function reconcile(data, accountId, target, id, date) {
  const amount = (cents(target) - cents(balances(data).byId[accountId])) / 100;
  if (!Number.isSafeInteger(cents(amount)))
    throw new RangeError('Invalid balance');
  return amount
    ? {
        ...data,
        adjustments: [{ id, accountId, date, amount }, ...data.adjustments],
      }
    : data;
}

export function accountOptions(accounts,selected,query,all=false){
 const choices=accounts.filter(a=>!a.archived||(!all&&a.id===selected));
 if(all)choices.unshift({id:'all',name:'All accounts'});
 const key=query.toLowerCase().trim();
 return choices.filter(a=>[a.name,a.type,a.provider].join(' ').toLowerCase().includes(key));
}
