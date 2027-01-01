import { KeyboardAvoidingView, Modal, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { budgetStyles as s } from '../styles/budgetStyles';
import { MerchantPicker } from './MerchantPicker';

const FORM_TITLES = {
  payday: 'Your payday',
  bill: 'New bill',
  debt: 'New debt',
  pay: 'Record payment',
  rule: 'New rule',
  limit: 'Category limit',
  budget: 'Monthly budget',
  goal: 'New goal',
  deposit: 'Add to goal',
  expense: 'New expense',
  income: 'New income',
};

export function EntryModal({
  form,
  setForm,
  c,
  text,
  dark,
  currencyCode = 'LKR',
  cats,
  cat,
  setCat,
  subcategory,
  setSubcategory,
  name,
  setName,
  amount,
  setAmount,
  note,
  setNote,
  entryDate,
  setEntryDate,
  fav,
  setFav,
  splitCat,
  setSplitCat,
  splitAmount,
  setSplitAmount,
  repeat,
  setRepeat,
  due,
  setDue,
  chip,
  submit,
  merchant,
  onSelectMerchant,
  customMerchants,
  recentMerchants,
  favoriteMerchants,
  onAddCustomMerchant,
  onBrowseMerchants,
}) {
  return (
    <Modal visible={!!form} transparent animationType="slide" onRequestClose={() => setForm(null)}>
      <KeyboardAvoidingView behavior="padding" style={s.shade}>
        <ScrollView
          style={s.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.sheet, { backgroundColor: c.card }]}>
          <Text style={[text, s.center]}>{FORM_TITLES[form?.kind]}</Text>
          {(form?.kind === 'expense' || form?.kind === 'income') && (
            <View style={s.wrap}>
              {['expense', 'income'].map(k =>
                chip(k === 'expense' ? 'Expense' : 'Income', form.kind === k, () =>
                  setForm(prev => ({ ...prev, kind: k }))
                )
              )}
            </View>
          )}
          {(form?.kind === 'expense' || form?.kind === 'rule') && (
            <View style={s.wrap}>
              {Object.keys(cats).map(k => chip(k, cat === k, () => setCat(k)))}
            </View>
          )}
          {form?.kind === 'expense' && (cats[cat]?.subcategories || []).length > 0 && (
            <>
              <Text style={text}>Subcategory</Text>
              <View style={s.wrap}>
                {cats[cat].subcategories.map(value =>
                  chip(value, subcategory === value, () =>
                    setSubcategory(subcategory === value ? '' : value)
                  )
                )}
              </View>
            </>
          )}
          {form?.kind === 'expense' && (
            <>
              <Text style={text}>Merchant</Text>
              <MerchantPicker
                c={c}
                text={text}
                selectedMerchant={merchant}
                onSelect={onSelectMerchant}
                customMerchants={customMerchants}
                recentMerchants={recentMerchants}
                favoriteMerchants={favoriteMerchants}
                onAddCustomMerchant={onAddCustomMerchant}
                onBrowse={onBrowseMerchants}
              />
            </>
          )}
          {['goal', 'bill', 'debt'].includes(form?.kind) && (
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={name}
              onChangeText={setName}
              placeholder="Name"
              placeholderTextColor="#888"
            />
          )}
          {form?.kind === 'rule' ? (
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={name}
              onChangeText={setName}
              placeholder="Word, e.g. uber"
              placeholderTextColor="#888"
            />
          ) : (
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder={form?.kind === 'payday' ? 'Day of month (1-31)' : `Amount (${currencyCode})`}
              placeholderTextColor="#888"
            />
          )}
          {(form?.kind === 'expense' || form?.kind === 'income') && (
            <>
              <TextInput
                style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                value={note}
                onChangeText={setNote}
                placeholder="Note (optional)"
                placeholderTextColor="#888"
              />
              <Text style={text}>Date and time</Text>
              <DateTimePicker
                value={entryDate}
                mode="datetime"
                display="spinner"
                themeVariant={dark ? 'dark' : 'light'}
                onChange={(event, date) => date && setEntryDate(date)}
              />
              {chip(fav ? '★ Will save as favorite' : '☆ Save as favorite', fav, () => setFav(!fav))}
            </>
          )}
          {form?.kind === 'expense' && (
            <>
              <Text style={text}>Split part into (optional)</Text>
              <View style={s.wrap}>
                {Object.keys(cats).map(k =>
                  chip(k, splitCat === k, () => setSplitCat(splitCat === k ? null : k))
                )}
              </View>
              {splitCat && (
                <TextInput
                  style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                  value={splitAmount}
                  onChangeText={setSplitAmount}
                  keyboardType="decimal-pad"
                  placeholder={`Amount for ${splitCat}`}
                  placeholderTextColor="#888"
                />
              )}
            </>
          )}
          {form?.kind === 'bill' && (
            <>
              <View style={s.wrap}>
                {['once', 'monthly', 'yearly'].map(r =>
                  chip(r[0].toUpperCase() + r.slice(1), repeat === r, () => setRepeat(r))
                )}
              </View>
              <Text style={text}>Remind me on</Text>
              <DateTimePicker
                value={due}
                mode="datetime"
                display="spinner"
                themeVariant={dark ? 'dark' : 'light'}
                onChange={(e, d) => d && setDue(d)}
              />
            </>
          )}
          {chip('Save', true, submit)}
          {chip('Cancel', false, () => setForm(null))}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
