import { useState } from 'react';
import { Alert, View } from 'react-native';
import { PaymentMethodPicker } from './PaymentMethodPicker';
import { LedgerMotion } from './AnimatedUI';
import {
  Action,
  Choices,
  DateField,
  Field,
  Label,
  ScheduleFields,
  Toggle,
  line,
  panel,
  usePlanSave,
} from './PlanControls';
import { dayKey, newPlanId } from '../utils/planDates';
import { due, saveTemplate, processOccurrence } from '../utils/recurring';
export function RecurringManager({ data, c, money }) {
  const [draft, set] = useState(null);
  const [search, query] = useState('');
  const { run, busy, error } = usePlanSave();
  const change = (key) => (value) => set((f) => ({ ...f, [key]: value }));
  const today = dayKey();
  function close() {
    set(null);
    query('');
  }
  function save() {
    const fn = () => run((d) => saveTemplate(d, draft), close);
    if (draft.auto)
      Alert.alert(
        'Enable automatic logging?',
        'Due and missed dates, up to 90 at a time, will post without further confirmation when the app is open.',
        [{ text: 'Cancel' }, { text: 'Enable', onPress: fn }],
      );
    else fn();
  }
  if (draft)
    return (
      <LedgerMotion style={panel(c)}>
        <Choices
          c={c}
          values={['Expense', 'Income']}
          current={draft.type === 'income' ? 'Income' : 'Expense'}
          change={(v) => change('type')(v.toLowerCase())}
        />
        <ScheduleFields
          {...{ data, c, draft, set }}
          nameLabel="Name · salary, tuition, rent…"
        />
        <DateField
          c={c}
          label="End date"
          optional
          value={draft.end}
          change={change('end')}
        />
        {draft.type === 'expense' && (
          <>
            <Field
              c={c}
              label={'Category · ' + (draft.category || 'Choose')}
              value={search}
              change={query}
            />
            <Choices
              c={c}
              values={Object.keys(data.categories)
                .filter((x) => x.toLowerCase().includes(search.toLowerCase()))
                .slice(0, 5)}
              current={draft.category}
              change={(v) => {
                change('category')(v);
                query(v);
              }}
            />
            <Label c={c}>
              Type to find other categories, then tap a match.
            </Label>
          </>
        )}
        <Field
          c={c}
          label="Merchant"
          value={draft.merchant}
          change={change('merchant')}
        />
        <PaymentMethodPicker
          c={c}
          value={draft.paymentMethod}
          onChange={change('paymentMethod')}
        />
        <Toggle
          c={c}
          label="Log automatically"
          value={draft.auto}
          change={change('auto')}
        />
        <Label c={c}>
          {draft.auto
            ? 'Posts missed dates when you open the app. No bank payments are made.'
            : 'Confirm each occurrence before it enters History.'}
        </Label>
        {!!error && <Label c={c}>{error}</Label>}
        <Action c={c} primary disabled={busy} onPress={save}>
          {busy ? 'Saving…' : 'Save template'}
        </Action>
        <Action c={c} onPress={close}>
          Cancel
        </Action>
      </LedgerMotion>
    );
  return (
    <>
      <Label c={c}>
        Review missed dates in order. Pausing holds the next date. Edit it
        before resuming to skip a period.
      </Label>
      <Action
        c={c}
        primary
        onPress={() =>
          set({
            id: newPlanId(),
            name: '',
            frequency: 'Monthly',
            next: today,
            accountId: data.defaultAccount,
            type: 'expense',
            paymentMethod: 'Cash',
            auto: false,
          })
        }
      >
        New template
      </Action>
      {(data.templates || []).map((t) => (
        <LedgerMotion style={panel(c)} key={t.id}>
          <Label c={c} strong>
            {t.name} · {money(t.amount)}
          </Label>
          <Label c={c}>
            {t.type} · {t.frequency} · {t.auto ? 'Automatic' : 'Confirm'} ·{' '}
            {t.end && t.next > t.end
              ? 'Ended'
              : t.paused
                ? 'Paused'
                : 'Next ' + t.next}
          </Label>
          {!!t.reason && <Label c={c}>{t.reason}</Label>}
          <View style={line}>
            {due(t, today) && (
              <>
                <Action
                  c={c}
                  primary
                  disabled={busy}
                  onPress={() => run((d) => processOccurrence(d, t.id, t.next))}
                >
                  Record {t.next}
                </Action>
                <Action
                  c={c}
                  disabled={busy}
                  onPress={() =>
                    run((d) => processOccurrence(d, t.id, t.next, today, true))
                  }
                >
                  Skip
                </Action>
              </>
            )}
            <Action
              c={c}
              onPress={() => {
                set(t);
                query(t.category === 'Income' ? '' : t.category || '');
              }}
            >
              Edit
            </Action>
            <Action
              c={c}
              disabled={busy}
              onPress={() =>
                run((d) => ({
                  ...d,
                  templates: d.templates.map((x) =>
                    x.id === t.id ? { ...x, paused: !t.paused, reason: '' } : x,
                  ),
                }))
              }
            >
              {t.paused ? 'Resume' : 'Pause'}
            </Action>
            <Action
              c={c}
              danger
              onPress={() =>
                Alert.alert(
                  'Cancel template?',
                  'Existing transactions will stay in History.',
                  [
                    { text: 'Keep' },
                    {
                      text: 'Cancel template',
                      onPress: () =>
                        run((d) => ({
                          ...d,
                          templates: d.templates.filter((x) => x.id !== t.id),
                        })),
                    },
                  ],
                )
              }
            >
              Cancel template
            </Action>
          </View>
        </LedgerMotion>
      ))}
    </>
  );
}
