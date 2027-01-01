export function normalizeReceiptAttachment(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const uri = typeof raw.uri === 'string' ? raw.uri.trim() : '';
  if (!uri) return null;
  return {
    uri,
    ...(Number.isFinite(raw.width) && raw.width > 0 ? { width: raw.width } : {}),
    ...(Number.isFinite(raw.height) && raw.height > 0 ? { height: raw.height } : {}),
    ...(typeof raw.mimeType === 'string' && raw.mimeType ? { mimeType: raw.mimeType } : {}),
    addedAt: typeof raw.addedAt === 'string' && raw.addedAt ? raw.addedAt : new Date().toISOString(),
  };
}

export function getReferencedReceiptUris(transactions = []) {
  const uris = new Set();
  for (const tx of transactions) {
    if (tx?.receipt?.uri) {
      uris.add(tx.receipt.uri);
    }
  }
  return uris;
}

export function findOrphanedReceiptUris(storedUris = [], transactions = []) {
  const referenced = getReferencedReceiptUris(transactions);
  return storedUris.filter((uri) => typeof uri === 'string' && uri.length > 0 && !referenced.has(uri));
}

export function getReceiptsToDeleteAfterSave(previousReceipt, nextReceipt, remainingTransactions = []) {
  const prevUri = previousReceipt?.uri;
  const nextUri = nextReceipt?.uri;
  if (!prevUri || prevUri === nextUri) return [];
  const stillReferenced = getReferencedReceiptUris(remainingTransactions).has(prevUri);
  return stillReferenced ? [] : [prevUri];
}
