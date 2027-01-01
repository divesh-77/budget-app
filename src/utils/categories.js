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
