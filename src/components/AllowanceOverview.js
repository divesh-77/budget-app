import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import {
  Action,
  Label,
  Field,
  ScheduleFields,
  line,
  panel,
  usePlanSave,
} from './PlanControls';
import { LedgerMotion } from './AnimatedUI';
import {
  allowanceSummary,
  receiveAllowance,
  saveAllowance,
} from '../utils/allowances';
import { dayKey, newPlanId } from '../utils/planDates';
function Summary({ data, c, money, a }) {
  const s = allowanceSummary(data, a);
  return (
    <>
      <Label c={c} strong>
        {a.name} · {money(s.remaining)} left
      </Label>
      <Label c={c}>
        {money(s.received)} received · {money(s.spent)} spent on{' '}
        {data.accounts.find((x) => x.id === a.accountId)?.name} since {s.start}
      </Label>
      <Label c={c}>
        Expected {a.next} ·{' '}
        {s.days < 0
          ? -s.days + ' days late'
          : s.days === 0
            ? 'Today'
            : s.days + ' days left'}
      </Label>
      {s.guide !== null && (
        <Label c={c}>Your budget allows {money(s.guide)} per day</Label>
      )}
    </>
  );
}
export function AllowanceOverview({ data, c, money }) {
  const a = data.allowances
    ?.slice()
    .sort((x, y) => x.next.localeCompare(y.next))[0];
  return (
    <View style={panel(c)}>
      <Label c={c} strong>
        Allowance
      </Label>
      {a && <Summary {...{ data, c, money, a }} />}
      <Action c={c} onPress={() => router.push('/goals/allowance')}>
        {a ? 'Manage allowances' : 'Set up allowance'}
      </Action>
    </View>
  );
}
export function AllowanceManager({ data, c, money }) {
  const [draft, set] = useState(null);
  const { busy, error, run } = usePlanSave();
  const close = () => set(null);
  return (
    <>
      <Label c={c}>
        Record money only when received. Each source compares receipts with all
        spending from its account. Sources sharing an account share the same
        expenses.
      </Label>
      {draft ? (
        <LedgerMotion style={panel(c)}>
          <ScheduleFields
            {...{ data, c, draft, set }}
            nameLabel="Source · family, part-time work…"
          />
          <Field
            c={c}
            numeric
            hidden={data.preferences.amountsVisible === false}
            label="Optional period budget · LKR"
            value={draft.budget}
            change={(budget) => set({ ...draft, budget })}
          />
          {!!error && <Label c={c}>{error}</Label>}
          <Action
            c={c}
            primary
            disabled={busy}
            onPress={() => run((d) => saveAllowance(d, draft), close)}
          >
            {busy ? 'Saving…' : 'Save allowance'}
          </Action>
          <Action c={c} onPress={close}>
            Cancel
          </Action>
        </LedgerMotion>
      ) : (
        <Action
          c={c}
          primary
          onPress={() =>
            set({
              id: newPlanId(),
              name: '',
              accountId: data.defaultAccount,
              next: dayKey(),
              frequency: 'Monthly',
            })
          }
        >
          Add allowance
        </Action>
      )}
      {(data.allowances || []).map((a) => (
        <LedgerMotion key={a.id} style={panel(c)}>
          <Summary {...{ data, c, money, a }} />
          <View style={line}>
            <Action
              c={c}
              primary
              disabled={busy}
              onPress={() =>
                Alert.alert(
                  'Record ' + money(a.amount) + ' received today?',
                  'This adds income and starts a new period.',
                  [
                    { text: 'Cancel' },
                    {
                      text: 'Received',
                      onPress: () =>
                        run((d) => receiveAllowance(d, a.id, a.next)),
                    },
                  ],
                )
              }
            >
              Received
            </Action>
            <Action c={c} onPress={() => set(a)}>
              Edit
            </Action>
            <Action
              c={c}
              danger
              onPress={() =>
                Alert.alert(
                  'Remove source?',
                  'Recorded income stays in History.',
                  [
                    { text: 'Cancel' },
                    {
                      text: 'Remove',
                      onPress: () =>
                        run(
                          (d) => ({
                            ...d,
                            allowances: d.allowances.filter(
                              (x) => x.id !== a.id,
                            ),
                          }),
                          close,
                        ),
                    },
                  ],
                )
              }
            >
              Remove
            </Action>
          </View>
        </LedgerMotion>
      ))}
    </>
  );
}
