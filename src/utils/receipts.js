import { Directory, File, Paths } from 'expo-file-system';
import {
  normalizeReceiptAttachment,
  getReferencedReceiptUris,
  findOrphanedReceiptUris,
  getReceiptsToDeleteAfterSave,
} from './receiptHelpers.js';

export {
  normalizeReceiptAttachment,
  getReferencedReceiptUris,
  findOrphanedReceiptUris,
  getReceiptsToDeleteAfterSave,
};

const RECEIPTS_FOLDER = 'receipts';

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
