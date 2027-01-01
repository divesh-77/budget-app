export const MERCHANT_GROUPS = [
  'Supermarkets & Groceries',
  'Retail & Clothing',
  'Food & Restaurants',
  'Telecommunications',
  'Utilities',
  'Banks & Financial',
  'Digital Payments',
];

export const DEFAULT_MERCHANTS = [
  // Supermarkets & Groceries
  { id: 'keells', name: 'Keells', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['keells super', 'john keells'] },
  { id: 'cargills', name: 'Cargills Food City', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['cargills', 'food city'] },
  { id: 'arpico', name: 'Arpico', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['arpico supercentre', 'arpico daily'] },
  { id: 'glomark', name: 'Glomark', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['softlogic glomark'] },
  { id: 'spar', name: 'SPAR', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['spar supermarket'] },
  { id: 'laugfs-super', name: 'LAUGFS Supermarkets', group: 'Supermarkets & Groceries', category: 'Groceries', subcategory: 'Supermarket', icon: '🛒', aliases: ['laugfs super'] },

  // Retail & Clothing
  { id: 'odel', name: 'ODEL', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: [] },
  { id: 'fashion-bug', name: 'Fashion Bug', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: [] },
  { id: 'nolimit', name: 'NOLIMIT', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: [] },
  { id: 'cool-planet', name: 'Cool Planet', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: [] },
  { id: 'house-of-fashions', name: 'House of Fashions', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: ['hof'] },
  { id: 'dsi', name: 'DSI', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '👟', aliases: [] },
  { id: 'hameedia', name: 'Hameedia', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '👔', aliases: [] },
  { id: 'thilakawardhana', name: 'Thilakawardhana', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Clothing', icon: '🛍️', aliases: ['thilakawardhana textiles'] },
  { id: 'damro', name: 'Damro', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Electronics', icon: '🛋️', aliases: [] },
  { id: 'singer', name: 'Singer', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Electronics', icon: '📺', aliases: ['singer mega'] },
  { id: 'abans', name: 'Abans', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Electronics', icon: '📺', aliases: [] },
  { id: 'softlogic', name: 'Softlogic', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Electronics', icon: '📺', aliases: ['softlogic max'] },
  { id: 'daraz', name: 'Daraz', group: 'Retail & Clothing', category: 'Shopping', subcategory: 'Online', icon: '📦', aliases: ['daraz.lk'] },

  // Food & Restaurants
  { id: 'kfc', name: 'KFC', group: 'Food & Restaurants', category: 'Food', subcategory: 'Dining Out', icon: '🍗', aliases: [] },
  { id: 'pizza-hut', name: 'Pizza Hut', group: 'Food & Restaurants', category: 'Food', subcategory: 'Dining Out', icon: '🍕', aliases: ['pizzahut'] },
  { id: 'burger-king', name: 'Burger King', group: 'Food & Restaurants', category: 'Food', subcategory: 'Dining Out', icon: '🍔', aliases: ['bk'] },
  { id: 'dominos', name: "Domino's", group: 'Food & Restaurants', category: 'Food', subcategory: 'Dining Out', icon: '🍕', aliases: ['dominos'] },
  { id: 'subway', name: 'Subway', group: 'Food & Restaurants', category: 'Food', subcategory: 'Dining Out', icon: '🥪', aliases: [] },
  { id: 'barista', name: 'Barista', group: 'Food & Restaurants', category: 'Bakery & Short Eats', subcategory: 'Tea & Coffee', icon: '☕', aliases: [] },
  { id: 'java-lounge', name: 'Java Lounge', group: 'Food & Restaurants', category: 'Bakery & Short Eats', subcategory: 'Tea & Coffee', icon: '☕', aliases: [] },
  { id: 'perera-sons', name: 'Perera & Sons', group: 'Food & Restaurants', category: 'Bakery & Short Eats', subcategory: 'Short Eats', icon: '🥐', aliases: ['p&s', 'pns'] },
  { id: 'the-fab', name: 'The Fab', group: 'Food & Restaurants', category: 'Bakery & Short Eats', subcategory: 'Short Eats', icon: '🍰', aliases: ['fab'] },

  // Telecommunications
  { id: 'dialog', name: 'Dialog', group: 'Telecommunications', category: 'Mobile Reloads', subcategory: 'Dialog', icon: '📱', aliases: ['dialog axiata', 'dialog reload'] },
  { id: 'slt-mobitel', name: 'SLT-Mobitel', group: 'Telecommunications', category: 'Internet & Broadband', subcategory: 'SLT Fibre', icon: '🌐', aliases: ['slt', 'mobitel', 'slt fibre'] },
  { id: 'hutch', name: 'Hutch', group: 'Telecommunications', category: 'Mobile Reloads', subcategory: 'Hutch', icon: '📱', aliases: [] },
  { id: 'airtel', name: 'Airtel', group: 'Telecommunications', category: 'Mobile Reloads', subcategory: 'Airtel', icon: '📱', aliases: ['airtel lanka'] },

  // Utilities
  { id: 'ceb', name: 'Ceylon Electricity Board', group: 'Utilities', category: 'Electricity', subcategory: 'CEB', icon: '⚡', aliases: ['ceb'] },
  { id: 'leco', name: 'LECO', group: 'Utilities', category: 'Electricity', subcategory: 'LECO', icon: '⚡', aliases: ['lanka electricity company'] },
  { id: 'nwsdb', name: 'National Water Supply and Drainage Board', group: 'Utilities', category: 'Water', subcategory: 'NWSDB', icon: '💧', aliases: ['nwsdb', 'water board'] },
  { id: 'litro-gas', name: 'Litro Gas', group: 'Utilities', category: 'Cooking Gas', subcategory: 'Litro Gas', icon: '🔥', aliases: ['litro'] },
  { id: 'laugfs-gas', name: 'LAUGFS Gas', group: 'Utilities', category: 'Cooking Gas', subcategory: 'LAUGFS Gas', icon: '🔥', aliases: ['laugfs'] },

  // Banks & Financial
  { id: 'combank', name: 'Commercial Bank', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['combank'] },
  { id: 'hnb', name: 'HNB', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['hatton national bank'] },
  { id: 'sampath', name: 'Sampath Bank', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['sampath'] },
  { id: 'boc', name: 'Bank of Ceylon', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['boc'] },
  { id: 'peoples-bank', name: "People's Bank", group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['peoples bank'] },
  { id: 'seylan', name: 'Seylan Bank', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['seylan'] },
  { id: 'ndb', name: 'NDB', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['ndb bank'] },
  { id: 'dfcc', name: 'DFCC', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['dfcc bank'] },
  { id: 'ntb', name: 'Nations Trust Bank', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['ntb', 'amex'] },
  { id: 'hsbc', name: 'HSBC', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Annual Fee', icon: '🏦', aliases: [] },
  { id: 'scb', name: 'Standard Chartered', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Annual Fee', icon: '🏦', aliases: ['scb'] },
  { id: 'nsb', name: 'NSB', group: 'Banks & Financial', category: 'Bank Charges', subcategory: 'Transfer Fee', icon: '🏦', aliases: ['national savings bank'] },

  // Digital Payments
  { id: 'frimi', name: 'FriMi', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: [] },
  { id: 'genie', name: 'Genie', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: ['dialog genie'] },
  { id: 'ipay', name: 'iPay', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: [] },
  { id: 'ez-cash', name: 'eZ Cash', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: ['ezcash'] },
  { id: 'mcash', name: 'mCash', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: [] },
  { id: 'lankaqr', name: 'LankaQR', group: 'Digital Payments', category: 'Other', subcategory: null, icon: '📲', aliases: ['lanka qr'] },
];

export function searchMerchants(query, customMerchants = []) {
  const all = [...customMerchants, ...DEFAULT_MERCHANTS];
  const q = (query || '').trim().toLowerCase();
  if (!q) return all;
  return all.filter(
    m =>
      m.name.toLowerCase().includes(q) ||
      m.group.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q) ||
      (m.aliases || []).some(a => a.toLowerCase().includes(q))
  );
}

export function getMerchantSpending(items) {
  const totals = {};
  for (const item of items || []) {
    if (item.type !== 'expense' || !item.merchant) continue;
    totals[item.merchant] = (totals[item.merchant] || 0) + Number(item.amount || 0);
  }
  return Object.entries(totals)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total);
}
