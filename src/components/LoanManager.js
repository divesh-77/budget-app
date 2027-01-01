import { useState } from 'react';
import { Alert, View } from 'react-native';
import { dayKey, newPlanId } from '../utils/planDates';
import { outstanding, replaceLoan } from '../utils/loans';
import { AccountPicker } from './AccountPicker';
import { LedgerMotion } from './AnimatedUI';
import {
  Action,
  Choices,
  DateField,
  Field,
  Label,
  Toggle,
  line,
  panel,
  usePlanSave,
} from './PlanControls';

export function LoanManager({ data, c, money }) {
  const [filter, choose] = useState('Outstanding');
  const [form, edit] = useState(null);
  const [undo, remember] = useState(null);
  const [expanded, expand] = useState(null);
  const { run, busy, error } = usePlanSave();
  const old = form?.old;
  const draft = form?.draft;
  const loans = (data.loans || []).filter((l) =>
    filter === 'Settled' ? outstanding(l) === 0 : outstanding(l) > 0,
  );
  const change = (key) => (v) =>
    edit((f) => ({ ...f, draft: { ...f.draft, [key]: v } }));
  function update(previous, next) {
    let saved;
    run(
      (d) => {
        const result = replaceLoan(d, previous, next);
        saved = next ? result.loans[0] : null;
        return result;
      },
      () => {
        edit(null);
        remember({ previous, saved });
        choose(saved && !outstanding(saved) ? 'Settled' : 'Outstanding');
      },
    );
  }
  function amountField(label) {
    return (
      <Field
        {...{ c, label }}
        value={draft.amount}
        numeric
        hidden={data.preferences.amountsVisible === false}
        change={change('amount')}
      />
    );
  }
  function remove(loan, p) {
    Alert.alert(
      p ? 'Reverse this payment?' : 'Cancel this record?',
      p
        ? 'The account and outstanding amount will update.'
        : 'This reverses principal and all repayments.',
      [
        { text: 'Keep' },
        {
          text: 'Reverse',
          style: 'destructive',
          onPress: () =>
            update(
              loan,
              p
                ? {
                    ...loan,
                    payments: loan.payments.filter((x) => x.id !== p.id),
                  }
                : null,
            ),
        },
      ],
    );
  }
  if (form)
    return (
      <LedgerMotion style={panel(c)}>
        <Label c={c} strong>
          {form.payment ? 'Repayment · ' + old.name : 'Money owed'}
        </Label>
        {!form.payment && (
          <>
            <Choices
              c={c}
              values={['Lent', 'Borrowed']}
              current={draft.kind}
              change={change('kind')}
            />
            <Field
              c={c}
              label="Person"
              value={draft.name}
              change={change('name')}
            />
            <Field
              c={c}
              label="Description"
              value={draft.note}
              change={change('note')}
            />
          </>
        )}
        {amountField(form.payment ? 'Payment · LKR' : 'Principal · LKR')}
        <AccountPicker
          accounts={data.accounts}
          value={draft.accountId}
          onChange={change('accountId')}
          c={c}
        />
        <DateField
          c={c}
          label="Date"
          value={draft.date}
          change={change('date')}
        />
        {!form.payment && (
          <>
            <DateField
              c={c}
              label="Due date"
              optional
              value={draft.due}
              change={change('due')}
            />
            <Toggle
              c={c}
              notification
              label="Local reminder"
              value={draft.reminder}
              change={change('reminder')}
            />
          </>
        )}
        {!!error && <Label c={c}>{error}</Label>}
        <Action
          c={c}
          disabled={busy}
          primary
          onPress={() =>
            update(
              old,
              form.payment
                ? {
                    ...old,
                    payments: [
                      ...old.payments.filter((p) => p.id !== draft.id),
                      draft,
                    ],
                  }
                : draft,
            )
          }
        >
          {busy ? 'Saving…' : 'Save'}
        </Action>
        <Action c={c} onPress={() => edit(null)}>
          Cancel
        </Action>
      </LedgerMotion>
    );
  return (
    <>
      <Label c={c}>
        Principal and repayments change recorded balances only. For a shared
        bill, enter your share as an expense and the rest here as money lent.
      </Label>
      <Action
        c={c}
        primary
        onPress={() =>
          edit({
            old: null,
            draft: {
              id: newPlanId(),
              date: dayKey(),
              kind: 'Lent',
              payments: [],
              accountId: data.defaultAccount,
            },
          })
        }
      >
        New record
      </Action>
      {undo && (
        <Action
          c={c}
          disabled={busy}
          onPress={() =>
            run(
              (d) => replaceLoan(d, undo.saved, undo.previous),
              () => {
                remember(null);
                choose(
                  undo.previous && !outstanding(undo.previous)
                    ? 'Settled'
                    : 'Outstanding',
                );
              },
            )
          }
        >
          Undo last change
        </Action>
      )}
      <Choices
        c={c}
        values={['Outstanding', 'Settled']}
        current={filter}
        change={choose}
      />
      {!loans.length && <Label c={c}>No {filter.toLowerCase()} records.</Label>}
      {loans.map((l) => (
        <LedgerMotion key={l.id} style={panel(c)}>
          <Label c={c} strong>
            {l.name} · {money(outstanding(l))}
          </Label>
          <Label c={c}>
            {l.kind === 'Lent' ? 'They owe you' : 'You owe them'} · {l.date}
            {l.due ? ' · Due ' + l.due : ''}
          </Label>
          <Label c={c}>
            {l.kind} {money(l.amount)} ·{' '}
            {data.accounts.find((a) => a.id === l.accountId)?.name}
          </Label>
          {!!l.note && <Label c={c}>{l.note}</Label>}
          <View style={line}>
            {outstanding(l) > 0 && (
              <Action
                c={c}
                primary
                onPress={() =>
                  edit({
                    old: l,
                    payment: true,
                    draft: {
                      id: newPlanId(),
                      date: dayKey(),
                      amount: outstanding(l),
                      accountId: l.accountId,
                    },
                  })
                }
              >
                Record repayment
              </Action>
            )}
            <Action
              c={c}
              onPress={() => expand(expanded === l.id ? null : l.id)}
            >
              Details · {l.payments.length}
            </Action>
          </View>
          {expanded === l.id && (
            <LedgerMotion style={{ gap: 10 }}>
              <View style={line}>
                <Action c={c} onPress={() => edit({ old: l, draft: l })}>
                  Edit record
                </Action>
                <Action c={c} danger onPress={() => remove(l)}>
                  Cancel record
                </Action>
              </View>
              {l.payments.map((p) => (
                <View key={p.id} style={{ gap: 4 }}>
                  <Label c={c}>
                    {p.date} · {money(p.amount)} ·{' '}
                    {data.accounts.find((a) => a.id === p.accountId)?.name}
                  </Label>
                  <View style={line}>
                    <Action
                      c={c}
                      onPress={() => edit({ old: l, draft: p, payment: true })}
                    >
                      Correct
                    </Action>
                    <Action c={c} danger onPress={() => remove(l, p)}>
                      Reverse
                    </Action>
                  </View>
                </View>
              ))}
            </LedgerMotion>
          )}
        </LedgerMotion>
      ))}
    </>
  );
}
