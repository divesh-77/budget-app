import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { pack, unpack } from '../utils/backup';

const web = Platform.OS === 'web';
const safety = 'budget-safety.json';
const image =
  /^data:image\/(jpeg|jpg|png|webp|heic);base64,([A-Za-z0-9+/]+={0,2})$/i;
const receipts = () => new Directory(Paths.document, 'receipts');
export async function portable(data, restore = false) {
  const copy = JSON.parse(JSON.stringify(data));
  let n = 0;
  const stamp = Date.now();
  for (const row of [copy.profile, ...copy.items, ...(copy.favorites || [])]) {
    if (!row) continue;
    const key = row === copy.profile ? 'pictureUri' : 'receiptUri';
    const uri = row[key];
    if (!uri) continue;
    if (!restore && !web && uri.startsWith(Paths.document.uri)) {
      const file = new File(uri);
      const type = file.extension.slice(1).replace(/^jpg$/i, 'jpeg');
      row[key] = 'data:image/' + type + ';base64,' + (await file.base64());
    }
    const match = image.exec(row[key]);
    if (!match)
      throw Error(
        'Unsupported or missing attachment. Check the photo and retry.',
      );
    if (restore && !web) {
      const dir = key === 'pictureUri' ? Paths.document : receipts();
      if (!dir.exists) await dir.create({ idempotent: true });
      const file = new File(
        dir,
        (key === 'pictureUri' ? 'profile-avatar-' : 'receipt-') +
          stamp +
          '-' +
          n++ +
          '.' +
          match[1],
      );
      await file.create();
      await file.write(match[2], { encoding: 'base64' });
      row[key] = file.uri;
    }
  }
  return copy;
}
export async function saveSafety(data) {
  const text = pack(await portable(data));
  unpack(text);
  if (web) {
    localStorage.setItem(safety, text);
    return;
  }
  const temp = new File(Paths.document, 'safety-' + Date.now() + '.json');
  await temp.create();
  await temp.write(text);
  if ((await temp.text()) !== text)
    throw Error('Safety copy verification failed.');
  const dest = new File(Paths.document, safety);
  if (dest.exists) await dest.delete();
  await temp.move(dest);
}
export async function readSafety() {
  const value = web
    ? localStorage.getItem(safety)
    : await new File(Paths.document, safety).text();
  if (!value) throw Error('No safety copy is available.');
  return unpack(value);
}
export async function selectFile() {
  const result = await DocumentPicker.getDocumentAsync({
    copyToCacheDirectory: true,
    base64: false,
  });
  if (result.canceled) return;
  const asset = result.assets[0];
  if (asset.size > 64000000) throw Error('File exceeds 64 MB.');
  return web ? asset.file.text() : new File(asset.uri).text();
}
export async function share(text, ext) {
  const name = 'budget-' + Date.now() + '.' + ext;
  const mimeType = ext === 'csv' ? 'text/csv' : 'application/json';
  if (web) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mimeType }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    return;
  }
  if (!(await Sharing.isAvailableAsync()))
    throw Error('File sharing is unavailable.');
  const file = new File(Paths.cache, name);
  await file.create();
  try {
    await file.write(text);
    await Sharing.shareAsync(file.uri, { mimeType });
  } finally {
    if (file.exists) await file.delete();
  }
}
export async function cleanReceipts(data) {
  const dir = receipts();
  const keep = new Set(
    [...data.items, ...(data.favorites || [])].map((i) => i.receiptUri),
  );
  if (dir.exists)
    for (const f of dir.list()) {
      if (
        f instanceof File &&
        f.name.startsWith('receipt-') &&
        !keep.has(f.uri) &&
        f.modificationTime &&
        f.modificationTime < Date.now() - 86400000
      )
        await f.delete();
    }
}
