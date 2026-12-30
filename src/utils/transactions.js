export function filterAndSortTransactions(items, filters) {
  const search = (filters.search || '').trim().toLowerCase();
  const start = filters.startDate ? new Date(`${filters.startDate}T00:00:00`) : null;
  const end = filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : null;
  const min = filters.minAmount === '' ? null : Number(filters.minAmount);
  const max = filters.maxAmount === '' ? null : Number(filters.maxAmount);

  const filtered = items.filter(item => {
    const date = new Date(item.date);
    const category = String(item.category || '').toLowerCase();
    const note = String(item.note || '').toLowerCase();
    if (search && !category.includes(search) && !note.includes(search)) return false;
    if (filters.category && filters.category !== 'All' && item.category !== filters.category) return false;
    if (filters.type && filters.type !== 'All' && item.type !== filters.type) return false;
    if (start && date < start) return false;
    if (end && date > end) return false;
    if (min !== null && Number(item.amount) < min) return false;
    if (max !== null && Number(item.amount) > max) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    const dateDifference = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (filters.sort === 'oldest') return -dateDifference;
    if (filters.sort === 'highest') return Number(b.amount) - Number(a.amount);
    if (filters.sort === 'lowest') return Number(a.amount) - Number(b.amount);
    return dateDifference;
  });
}

export function duplicateTransaction(item) {
  return {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString(),
  };
}
