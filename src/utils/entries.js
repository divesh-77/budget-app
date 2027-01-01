import {
  applyTransactionEdit,
  resolveTransactionCategory,
} from './transactions.js';
import { replaceLedgerItems } from './payments.js';
import { validSubcategory } from './categories.js';
import { original } from './rates.js';
import { toBaseCurrency } from './financial.js';

export function newId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}

// React state alone cannot guard two taps dispatched before a render.
export async function submitOnce(ref, key, operation) {
  if (ref.current?.busy || ref.current?.completed === key) return false;
  ref.current = { busy: true };
  try {
    const saved = await operation();
    if (saved) ref.current.completed = key;
    return Boolean(saved);
  } finally {
    ref.current.busy = false;
  }
}

export function assertPostingAccount(data, id, previousId) {
  if (
    !data.accounts.some(
      (account) =>
        account.id === id && (!account.archived || id === previousId),
    )
  ) {
    throw new RangeError('Choose an active account.');
  }
}

export function withRecentMerchant(data, merchant) {
  if (!merchant) return data;
  return {
    ...data,
    recentMerchants: [
      merchant,
      ...(data.recentMerchants || []).filter(
        (name) => name.toLowerCase() !== merchant.toLowerCase(),
      ),
    ].slice(0, 6),
  };
}

export function recordEntry(data, draft) {
  const {
    id,
    existing,
    type,
    accountId,
    merchant,
    note,
    selectedCategory,
    manualOverride,
    subcategory,
    enteredAmount,
    initialAmount,
    preferences,
    splitCat,
    splitAmount,
    paymentMethod,
    date,
    receiptUri,
    fav,
  } = draft;
  if (!existing && data.items.some((item) => item.id === id)) return data;
  const current =
    existing && data.items.find((item) => item.id === existing.id);
  if (existing && !current)
    throw new RangeError('The original record is no longer available.');
  if (current?.transferId)
    throw new RangeError('Correct the fee from Accounts.');
  assertPostingAccount(data, accountId, current?.accountId);
  const category = resolveTransactionCategory({
    type,
    selectedCategory,
    note,
    merchant,
    manualOverride,
    categories: data.categories,
    rules: data.rules,
    aliases: data.categoryAliases,
    recentItems: data.items,
    customMerchants: data.customMerchants,
  });
  const unchanged = current && enteredAmount === Number(initialAmount);
  const amount = unchanged
    ? current.amount
    : toBaseCurrency(enteredAmount, preferences);
  if (
    !Number.isSafeInteger(Math.round(amount * 100)) ||
    Math.round(amount * 100) < 1
  )
    throw RangeError('Enter a valid positive amount.');
  const base = {
    type,
    accountId,
    category,
    note: note.trim(),
    merchant: merchant || null,
    paymentMethod,
    date,
    receiptUri,
    subcategory:
      category === selectedCategory
        ? validSubcategory(data.categories, category, subcategory)
        : null,
  };
  if (current) {
    const items = applyTransactionEdit(data.items, current.id, {
      ...base,
      amount,
      ...(!unchanged && { conversion: original(enteredAmount, preferences) }),
    });
    return withRecentMerchant(
      replaceLedgerItems(data, items, current),
      merchant,
    );
  }
  const split = type === 'expense' && splitCat;
  const portion = split ? toBaseCurrency(splitAmount, preferences) : 0;
  const remainder = Math.round((amount - portion) * 100) / 100;
  if (
    split &&
    (!data.categories[splitCat] ||
      !Number.isFinite(portion) ||
      portion < 0.01 ||
      remainder < 0.01)
  )
    throw new RangeError(
      'Choose a valid split category and leave at least one cent on each side.',
    );
  const added = [
    {
      ...base,
      id,
      amount: remainder,
      conversion: original(
        enteredAmount - (split ? splitAmount : 0),
        preferences,
      ),
    },
  ];
  if (split)
    added.push({
      ...base,
      id: id + '-split',
      category: splitCat,
      subcategory: null,
      amount: portion,
      conversion: original(splitAmount, preferences),
    });
  const next = { ...data, items: [...added, ...data.items] };
  if (fav)
    next.favorites = [
      ...(data.favorites || []),
      {
        ...base,
        receiptUri: null,
        id,
        conversion: original(enteredAmount, preferences),
        amount,
      },
    ];
  return withRecentMerchant(next, merchant);
}
