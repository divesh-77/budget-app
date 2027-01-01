import { DEFAULT_MERCHANTS } from '../data/merchants.js';
import { TRANSPORT_MERCHANTS } from './transport.js';

const KEYWORD_RULES = [
  { keywords: ['uber eats', 'ubereats'], category: 'Food', subcategory: 'Food Delivery' },
  { keywords: ['pickme food', 'pickmefood'], category: 'Food', subcategory: 'Food Delivery' },
  { keywords: ['koko'], category: 'Buy Now, Pay Later', subcategory: 'Koko' },
  { keywords: ['mintpay'], category: 'Buy Now, Pay Later', subcategory: 'Mintpay' },
  { keywords: ['netflix', 'spotify', 'chatgpt', 'claude', 'youtube premium', 'icloud'], category: 'Subscriptions', subcategory: 'Streaming' },
  { keywords: ['reload', 'topup', 'top-up'], category: 'Mobile Reloads', subcategory: null },
  { keywords: ['ceb', 'electricity', 'leco'], category: 'Electricity', subcategory: null },
  { keywords: ['water board', 'nwsdb'], category: 'Water', subcategory: 'NWSDB' },
  { keywords: ['litro', 'laugfs gas'], category: 'Cooking Gas', subcategory: null },
  { keywords: ['petrol', 'diesel', 'ceypetco', 'ioc', 'sinopec'], category: 'Fuel', subcategory: null },
];

export function suggestCategory({
  note = '',
  merchant = '',
  rules = [],
  recentItems = [],
  manualCategory = null,
}) {
  if (manualCategory) {
    return { category: manualCategory, subcategory: null, source: 'manual' };
  }

  const text = `${merchant} ${note}`.trim().toLowerCase();
  if (!text) return null;

  // 1. User-defined rules take highest automatic priority
  const userRule = rules.find(r => r.word && text.includes(r.word.toLowerCase()));
  if (userRule) {
    return { category: userRule.category, subcategory: null, source: 'rule' };
  }

  // 2. Specific keyword rules (e.g. Uber Eats before Uber, Koko, Mintpay, Reload)
  for (const rule of KEYWORD_RULES) {
    if (rule.keywords.some(kw => text.includes(kw))) {
      return { category: rule.category, subcategory: rule.subcategory, source: 'keyword' };
    }
  }

  // 3. Merchant & transport directory (name + aliases)
  const allMerchants = [...TRANSPORT_MERCHANTS, ...DEFAULT_MERCHANTS];
  const matchedMerchant = allMerchants.find(
    m =>
      text.includes(m.name.toLowerCase()) ||
      (m.aliases || []).some(alias => text.includes(alias.toLowerCase()))
  );
  if (matchedMerchant) {
    return {
      category: matchedMerchant.category,
      subcategory: matchedMerchant.subcategory || null,
      source: 'merchant',
    };
  }

  // 4. Recent transaction pattern matching
  const recentMatch = recentItems.find(
    item =>
      item.type === 'expense' &&
      ((item.merchant && text.includes(item.merchant.toLowerCase())) ||
        (item.note && item.note.toLowerCase() === text))
  );
  if (recentMatch) {
    return {
      category: recentMatch.category,
      subcategory: recentMatch.subcategory || null,
      source: 'history',
    };
  }

  return null;
}
