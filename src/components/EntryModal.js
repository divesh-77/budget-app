import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { budgetStyles as s } from '../styles/budgetStyles';
import { MerchantPicker } from './MerchantPicker';
import { CategoryPicker } from './CategoryPicker';
import { PaymentMethodPicker } from './PaymentMethodPicker';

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
  paymentMethod,
  setPaymentMethod,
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
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [splitCategoryPickerVisible, setSplitCategoryPickerVisible] = useState(false);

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
            <View style={{ gap: 7 }}>
              <Text style={text}>Category</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose category, current ${cat}`}
                onPress={() => setCategoryPickerVisible(true)}
                style={[s.between, { backgroundColor: c.soft, borderRadius: 13, padding: 13 }]}>
                <Text style={[text, { fontWeight: '600' }]}>{cats[cat]?.icon || '🏷️'}  {cat}</Text>
                <Text style={[text, { color: c.muted, fontSize: 20 }]}>›</Text>
              </Pressable>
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
              placeholderTextColor={c.muted}
            />
          )}
          {form?.kind === 'rule' ? (
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={name}
              onChangeText={setName}
              placeholder="Word, e.g. uber"
              placeholderTextColor={c.muted}
            />
          ) : (
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder={form?.kind === 'payday' ? 'Day of month (1-31)' : `Amount (${currencyCode})`}
              placeholderTextColor={c.muted}
            />
          )}
          {(form?.kind === 'expense' || form?.kind === 'income') && (
            <>
              <PaymentMethodPicker value={paymentMethod} onChange={setPaymentMethod} c={c} />
              <TextInput
                style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                value={note}
                onChangeText={setNote}
                placeholder="Note (optional)"
                placeholderTextColor={c.muted}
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
              <View style={[s.between, { marginTop: 2 }]}>
                <Text style={text}>Split category (optional)</Text>
                {splitCat && (
                  <Pressable accessibilityRole="button" onPress={() => setSplitCat(null)}>
                    <Text style={{ color: c.negative, fontWeight: '600' }}>Remove</Text>
                  </Pressable>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setSplitCategoryPickerVisible(true)}
                style={[s.between, { backgroundColor: c.soft, borderRadius: 13, padding: 13 }]}>
                <Text style={text}>{splitCat ? `${cats[splitCat]?.icon || '🏷️'}  ${splitCat}` : 'Choose a category to split'}</Text>
                <Text style={[text, { color: c.muted, fontSize: 20 }]}>›</Text>
              </Pressable>
              {splitCat && (
                <TextInput
                  style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                  value={splitAmount}
                  onChangeText={setSplitAmount}
                  keyboardType="decimal-pad"
                  placeholder={`Amount for ${splitCat} (${currencyCode})`}
                  placeholderTextColor={c.muted}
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
      <CategoryPicker
        visible={categoryPickerVisible}
        categories={cats}
        selected={cat}
        c={c}
        accent={c.accent}
        title="Choose category"
        onSelect={setCat}
        onClose={() => setCategoryPickerVisible(false)}
      />
      <CategoryPicker
        visible={splitCategoryPickerVisible}
        categories={cats}
        selected={splitCat}
        c={c}
        accent={c.accent}
        title="Split category"
        onSelect={setSplitCat}
        onClose={() => setSplitCategoryPickerVisible(false)}
      />
    </Modal>
  );
}
