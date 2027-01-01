export const notice = (message, extra = {}, now = Date.now()) => ({
  ...extra, message, expires: now + 5000,
});

export function restore(current, pending, now = Date.now()) {
  if (!pending?.item || now >= pending.expires ||
      current.items.some(i => i.id === pending.item.id)) return current;
  const items = [...current.items];
  items.splice(Math.max(0, pending.index), 0, pending.item);
  return { ...current, items };
}
