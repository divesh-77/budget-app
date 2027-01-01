import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeReceiptAttachment,
  getReferencedReceiptUris,
  findOrphanedReceiptUris,
  getReceiptsToDeleteAfterSave,
} from '../src/utils/receiptHelpers.js';

test('normalizeReceiptAttachment validates and preserves metadata', () => {
  assert.equal(normalizeReceiptAttachment(null), null);
  assert.equal(normalizeReceiptAttachment({ uri: '   ' }), null);

  const normalized = normalizeReceiptAttachment({
    uri: 'file:///docs/receipts/r1.jpg',
    width: 800,
    height: 1200,
    mimeType: 'image/jpeg',
    addedAt: '2026-05-01T10:00:00.000Z',
  });
  assert.deepEqual(normalized, {
    uri: 'file:///docs/receipts/r1.jpg',
    width: 800,
    height: 1200,
    mimeType: 'image/jpeg',
    addedAt: '2026-05-01T10:00:00.000Z',
  });
});

test('orphan detection and safe post-save deletion respect shared references', () => {
  const txs = [
    { id: '1', receipt: { uri: 'file:///r1.jpg' } },
    { id: '2', receipt: { uri: 'file:///r2.jpg' } },
  ];
  const refs = getReferencedReceiptUris(txs);
  assert.equal(refs.size, 2);

  assert.deepEqual(
    findOrphanedReceiptUris(['file:///r1.jpg', 'file:///r3.jpg'], txs),
    ['file:///r3.jpg'],
  );

  // Replacing r1 when no other transaction references it schedules r1 for deletion
  assert.deepEqual(
    getReceiptsToDeleteAfterSave({ uri: 'file:///r1.jpg' }, { uri: 'file:///r4.jpg' }, [txs[1]]),
    ['file:///r1.jpg'],
  );

  // Replacing r1 when another transaction still references it keeps r1
  assert.deepEqual(
    getReceiptsToDeleteAfterSave({ uri: 'file:///r1.jpg' }, null, txs),
    [],
  );
});
