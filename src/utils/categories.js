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
