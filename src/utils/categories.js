const CATEGORY_GROUPS = [
  ['Everyday', ['Food', 'Groceries', 'Bakery & Short Eats', 'Shopping', 'Entertainment']],
  ['Home & bills', ['Bills', 'Electricity', 'Water', 'Cooking Gas', 'Mobile Reloads', 'Internet & Broadband', 'Rent & Housing', 'Family Expenses']],
  ['Transport', ['Transport', 'Three-Wheelers', 'Fuel', 'Vehicle Maintenance']],
  ['Health & life', ['Healthcare & Pharmacy', 'Tuition & Education', 'Religious & Charitable', 'Gifts & Celebrations']],
  ['Financial commitments', ['Insurance', 'Loan Repayments', 'Subscriptions', 'Buy Now, Pay Later', 'Bank Charges']],
  ['Other & custom', ['Other']],
];

export function groupCategories(categories) {
  const entries = Object.entries(categories || {});
  const knownNames = new Set(CATEGORY_GROUPS.flatMap(([, names]) => names));
  const groups = CATEGORY_GROUPS.map(([title, names]) => ({
    title,
    categories: entries.filter(([name]) => names.includes(name)),
  })).filter(group => group.categories.length > 0);
  const customCategories = entries.filter(([name]) => !knownNames.has(name));

  if (customCategories.length > 0) {
    const otherGroup = groups.find(group => group.title === 'Other & custom');
    if (otherGroup) otherGroup.categories.push(...customCategories);
    else groups.push({ title: 'Other & custom', categories: customCategories });
  }

  return groups;
}

export function categoryList(data) {
  return data.categories || {};
}

export function categorySpending(items, categoryName, today = new Date()) {
  const monthItems = items.filter(item => {
    const date = new Date(item.date);
    return item.type === 'expense'
      && item.category === categoryName
      && date.getMonth() === today.getMonth()
      && date.getFullYear() === today.getFullYear();
  });
  return monthItems.reduce((total, item) => total + Number(item.amount || 0), 0);
}

export function subcategorySpending(items, categoryName, subcategoryName, today = new Date()) {
  return items.reduce((total, item) => {
    const date = new Date(item.date);
    if (item.type !== 'expense'
      || item.category !== categoryName
      || item.subcategory !== subcategoryName
      || date.getMonth() !== today.getMonth()
      || date.getFullYear() !== today.getFullYear()) return total;
    return total + Number(item.amount || 0);
  }, 0);
}

export function applyCategoryChange(data, change) {
  let items = data.items || [];
  let rules = data.rules || [];
  let favorites = data.favorites || [];
  const limits = { ...(data.limits || {}) };

  const remap = (list, from, to) =>
    list.map(entry => (entry.category === from ? { ...entry, category: to } : entry));

  if (change.renamedCategory) {
    const { from, to } = change.renamedCategory;
    items = remap(items, from, to);
    rules = remap(rules, from, to);
    favorites = remap(favorites, from, to);
    if (Object.prototype.hasOwnProperty.call(limits, from)) {
      if (!Object.prototype.hasOwnProperty.call(limits, to)) {
        limits[to] = limits[from];
      }
      delete limits[from];
    }
  }

  if (change.deletedCategory) {
    const { from, to } = change.deletedCategory;
    items = remap(items, from, to);
    rules = remap(rules, from, to);
    favorites = remap(favorites, from, to);
    delete limits[from];
  }

  return { categories: change.categories, items, rules, favorites, limits };
}
