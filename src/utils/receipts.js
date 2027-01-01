import { Directory, File, Paths } from 'expo-file-system';

const RECEIPTS_FOLDER = 'receipts';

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

function getReceiptsDirectory() {
  return new Directory(Paths.document, RECEIPTS_FOLDER);
}

export async function saveReceiptImage(sourceUri, meta = {}) {
  if (!sourceUri) throw new Error('Receipt image URI is required.');
  const dir = getReceiptsDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  const extMatch = String(sourceUri).match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const filename = `receipt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const dest = new File(dir, filename);
  const source = new File(sourceUri);
  source.copy(dest);
  return normalizeReceiptAttachment({
    uri: dest.uri,
    width: meta.width,
    height: meta.height,
    mimeType: meta.mimeType || (ext === 'png' ? 'image/png' : 'image/jpeg'),
    addedAt: new Date().toISOString(),
  });
}

export async function deleteReceiptFile(uri) {
  if (!uri) return false;
  try {
    const file = new File(uri);
    if (file.exists) {
      file.delete();
      return true;
    }
  } catch {
    // Ignore missing or inaccessible files during cleanup
  }
  return false;
}

export async function cleanupOrphanedReceipts(transactions = []) {
  try {
    const dir = getReceiptsDirectory();
    if (!dir.exists) return 0;
    const entries = dir.list();
    const storedUris = entries.filter((entry) => entry instanceof File).map((file) => file.uri);
    const orphaned = findOrphanedReceiptUris(storedUris, transactions);
    let removed = 0;
    for (const uri of orphaned) {
      if (await deleteReceiptFile(uri)) removed += 1;
    }
    return removed;
  } catch {
    return 0;
  }
}
