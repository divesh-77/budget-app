import { useRef, useState } from 'react';
import { Platform, Text, View } from 'react-native';
import { PressButton } from './AnimatedUI';
import { useBudgetData } from '../hooks/useBudgetData';
import {
  columns,
  pack,
  unpack,
  mergeBackup,
  parseCSV,
  toCSV,
  importCSV,
} from '../utils/backup';
import {
  portable,
  selectFile,
  share,
  saveSafety,
  readSafety,
  cleanReceipts,
} from '../services/backupFiles';
import { cancelAllNotifications } from '../services/notifications';

export function BackupPanel({ c }) {
  const { data, persist } = useBudgetData();
  const [csv, setCSV] = useState(null),
    [preview, show] = useState(null),
    [message, say] = useState(''),
    [busy, setBusy] = useState(false),
    [confirm, ask] = useState(false);
  const guard = useRef(false);
  const run = async (fn) => {
    if (guard.current) return;
    guard.current = true;
    setBusy(true);
    say('');
    try {
      await fn();
    } catch (e) {
      say(e.message || 'File operation failed.');
    } finally {
      guard.current = false;
      setBusy(false);
    }
  };
  const button = (label, fn, danger = false) => (
    <PressButton
      accessibilityRole="button"
      disabled={busy}
      onPress={() => run(fn)}
      style={{
        backgroundColor: c.card,
        padding: 14,
        borderRadius: 14,
        minHeight: 48,
      }}
    >
      <Text style={{ fontWeight: '600', color: danger ? c.negative : c.text }}>
        {label}
      </Text>
    </PressButton>
  );
  function reset() {
    show(null);
    setCSV(null);
    ask(false);
  }
  async function review(incoming) {
    let merged, error;
    const local = await portable(data);
    try {
      merged = mergeBackup(local, incoming);
    } catch (e) {
      error = e.message;
    }
    show({ base: data, incoming, merged, error });
  }
  async function load() {
    const text = await selectFile();
    if (!text) return;
    if (text.trimStart().startsWith('{')) await review(unpack(text));
    else setCSV(parseCSV(text));
  }
  async function apply(replace) {
    const { base, incoming, merged } = preview;
    if (data !== base)
      throw Error('Records changed. Cancel and preview again.');
    await saveSafety(base);
    const next = csv
      ? merged.data
      : await portable(replace ? incoming : merged.data, true);
    await persist((current) => {
      if (current !== base)
        throw Error('Records changed. Cancel and preview again.');
      return next;
    });
    if (replace) cancelAllNotifications();
    reset();
    say('Saved. A safety copy of your previous records is available here.');
  }
  const source = preview?.incoming;
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: c.muted, lineHeight: 21 }}>
        JSON includes all records, preferences and photos. CSV contains
        transaction details in LKR. Files include hidden amounts and are
        unencrypted. Store them privately.
      </Text>
      {!preview && !csv && (
        <>
          {button('Export full JSON backup', async () =>
            share(pack(await portable(data)), 'json'),
          )}
          {button('Export transactions as CSV', () =>
            share(toCSV(data), 'csv'),
          )}
          {button('Import JSON or CSV', load)}
          {button('Review last safety copy', async () =>
            review(await readSafety()),
          )}
          {Platform.OS !== 'web' &&
            button('Clean unused receipt files older than a day', async () => {
              await cleanReceipts(data);
              say('Receipt cleanup complete.');
            })}
        </>
      )}
      {csv && !preview && (
        <>
          <Text style={{ color: c.text }}>
            Map columns · {csv.rows.length} rows. Tap to cycle. Use YYYY-MM-DD
            or ISO timestamps with an offset. Unmatched accounts go to Legacy.
          </Text>
          {columns.map((k) => (
            <View key={k}>
              {button(
                k + '  →  ' + (csv.headers[csv.mapping[k]] || 'Skip'),
                () =>
                  setCSV({
                    ...csv,
                    mapping: {
                      ...csv.mapping,
                      [k]:
                        csv.mapping[k] + 1 === csv.headers.length
                          ? -1
                          : csv.mapping[k] + 1,
                    },
                  }),
              )}
            </View>
          ))}
          {button('Validate and preview', () =>
            show({ base: data, merged: importCSV(data, csv) }),
          )}
        </>
      )}
      {preview && (
        <>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }}>
            Import preview
          </Text>
          <Text style={{ color: c.text }}>
            {source
              ? source.items.length +
                ' transactions · ' +
                source.accounts.length +
                ' accounts · ' +
                source.goals.length +
                ' goals · ' +
                (source.bnplPlans.length + source.subscriptions.length) +
                ' commitments'
              : preview.merged.count +
                ' new transactions · ' +
                preview.merged.unassigned +
                ' unmatched accounts'}
          </Text>
          <Text style={{ color: c.muted }}>
            {preview.error ||
              preview.merged.skipped +
                ' repeated records skipped on merge. Current settings, profile and matching accounts take priority.'}
          </Text>
          {!confirm &&
            preview.merged &&
            button('Merge records', () => apply(false))}
          {source &&
            !confirm &&
            button('Replace all records…', () => ask(true), true)}
          {confirm && (
            <>
              <Text style={{ color: c.negative }}>
                Replace everything, including your profile and preferences?
                Scheduled notifications will be cleared. Review reminders after
                restore.
              </Text>
              {button('Confirm replacement', () => apply(true), true)}
            </>
          )}
        </>
      )}
      {(csv || preview) && button('Cancel', reset)}
      <Text accessibilityLiveRegion="polite" style={{ color: c.text }}>
        {busy ? 'Working…' : message}
      </Text>
    </View>
  );
}
