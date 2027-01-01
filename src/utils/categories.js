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

const normalized = name => name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();

export function validCategoryName(name, categories, editing) {
  const key = normalized(name);
  return Boolean(key) && !['income','all','__proto__','constructor','prototype'].includes(key) &&
    !/[\x00-\x1f\x7f]/.test(name) &&
    !Object.keys(categories).some(k => k !== editing && normalized(k) === key);
}

export function validSubcategory(categories, category, value) {
  return value && categories[category]?.subcategories?.includes(value) ? value : null;
}

export function categoryFor(data, name) {
  const categories = data.categories || {};
  const key = data.categoryAliases?.[name] || name;
  if (Object.hasOwn(categories,key)) return key;
  return Object.hasOwn(categories,'Other') ? 'Other' : Object.keys(categories)[0] || name;
}

// Explicit limits take priority, including an intentional zero. Store the
// old conflicting positive values for recovery, outside live calculations.
export function migrateCategoryLimits(data) {
  const limits = {...data.limits};
  const archived = {...data.legacyCategoryBudgets};
  const categories = Object.fromEntries(Object.entries(data.categories).map(([name, category]) => {
    const { budget, ...rest } = category;
    if (Number.isFinite(budget) && budget > 0) {
      if (!Object.hasOwn(limits,name)) limits[name]=budget;
      else if (budget !== limits[name]) archived[name]=budget;
    }
    return [name,rest];
  }));
  return {...data, categories, limits, ...(Object.keys(archived).length && {legacyCategoryBudgets:archived})};
}

export function applyCategoryChange(data, change) {
  const limits = {...data.limits};
  const mapping = change.renamedCategory || change.deletedCategory;
  const {from,to} = mapping || {};
  const categories = {...data.categories};
  const categoryAliases = {...data.categoryAliases};
  if (mapping) {
    if (!Object.hasOwn(categories,from)) throw RangeError('The category no longer exists.');
    if (change.deletedCategory && (!Object.hasOwn(categories,to) || from===to))
      throw RangeError('Select a different existing category.');
    if (change.renamedCategory && !validCategoryName(to, categories, from))
      throw RangeError('Choose a unique category name.');
    if (change.renamedCategory && Object.hasOwn(limits,from)) limits[to]=limits[from];
    delete limits[from];
    delete categories[from];
    for (const name of Object.keys(categoryAliases)) {
      if (categoryAliases[name]===from) categoryAliases[name]=to;
    }
    categoryAliases[from]=to;
  }
  const name = change.name || change.renamedCategory?.to;
  if (name) {
    if (!validCategoryName(name, categories, change.editing))
      throw RangeError('Choose a unique category name.');
    categories[name]=change.categories[name];
    delete categoryAliases[name];
    if (change.limit !== undefined) {
      if (change.limit>0) limits[name]=change.limit;
      else delete limits[name];
    }
  }
  const result={...data,categories,limits,categoryAliases};
  for (const key of ['items','rules','favorites','customMerchants','templates','favoriteMerchants','recentMerchants','subscriptions','bnplPlans','bills']) {
    if (!Array.isArray(data[key])) continue;
    result[key]=data[key].map(entry=>{
      if (!entry?.category) return entry;
      const category = entry.category===from ? to : entry.category;
      if (category!==name && category!==to) return entry;
      return {...entry,category,...(entry.subcategory&&{
        subcategory:validSubcategory(categories,category,entry.subcategory)
      })};
    });
  }
  return result;
}
