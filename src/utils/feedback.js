import { replaceLedgerItems } from './payments.js';
export const notice = (message, extra = {}, now = Date.now()) => ({
  ...extra, message, expires: now + 5000,
});

export function restore(current, pending, now = Date.now()) {
  if (!pending?.item || now >= pending.expires ||
      current.items.some(i => i.id === pending.item.id)) return current;
  const items = [...current.items];
  items.splice(Math.max(0, pending.index), 0, pending.item);
  try {
    return replaceLedgerItems(current, items, pending.item);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    // A newer payment may already have settled the same balance.
    return current;
  }
}

// Android NativeTabs already wraps the whole scene in a bottom SafeAreaView.
// On iOS the provider inside each tab reports its own unobscured edge.
export function floatingBottom(platform, bottomInset) {
  return 14 + (platform === 'android' ? 0 : bottomInset);
}
