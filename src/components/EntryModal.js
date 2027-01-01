import { PressButton as Pressable } from './AnimatedUI';
import { AccountPicker } from './AccountPicker';
import { useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { BottomSheetModal, BottomSheetView } from '@expo/ui/community/bottom-sheet';
import DateTimePicker from '@react-native-community/datetimepicker';
import { budgetStyles as s } from '../styles/budgetStyles';
import { MerchantPicker } from './MerchantPicker';
import { CategoryPicker } from './CategoryPicker';
import { PaymentMethodPicker } from './PaymentMethodPicker';
import { ReceiptPicker } from './ReceiptPicker';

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
  accounts,accountId,setAccountId,form,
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
  receipt,
  setReceipt,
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
  const sheetRef = useRef(null);
  const visible = Boolean(form);
  const [dirty, setDirty] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [splitCategoryPickerVisible, setSplitCategoryPickerVisible] = useState(false);
  const markDirty = () => setDirty(true);
  const change = setter => value => {
    markDirty();
    setter(value);
  };
  const selectChip = (label, selected, onPress) =>
    chip(label, selected, () => {
      markDirty();
      onPress();
    });
  const closeForm = () => {
    if (!dirty) {
      setForm(null);
      return;
    }
    Alert.alert('Discard changes?', 'Your unsaved entry details will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => { setDirty(false); setForm(null); } },
    ]);
  };

  useEffect(() => {
    if (visible) sheetRef.current?.present();
    else sheetRef.current?.dismiss();
  }, [visible]);

  return (
    <>
      <BottomSheetModal
        ref={sheetRef}
        snapPoints={['65%', '92%']}
        enablePanDownToClose
        onDismiss={() => {
          if (!visible) return;
          if (categoryPickerVisible || splitCategoryPickerVisible) {
            setCategoryPickerVisible(false);
            setSplitCategoryPickerVisible(false);
            sheetRef.current?.present();
            return;
          }
          if (!dirty) {
            setForm(null);
            return;
          }
          Alert.alert('Discard changes?', 'Your unsaved entry details will be lost.', [
            { text: 'Keep editing', style: 'cancel', onPress: () => sheetRef.current?.present() },
            { text: 'Discard', style: 'destructive', onPress: () => { setDirty(false); setForm(null); } },
          ]);
        }}>
        <BottomSheetView style={{ flex: 1, backgroundColor: c.card, position: 'relative' }}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
            <ScrollView
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[s.sheet, { backgroundColor: c.card, paddingBottom: 44 }]}>
              <Text style={[text, s.center]}>{FORM_TITLES[form?.kind]}</Text>
              {(form?.kind === 'expense' || form?.kind === 'income') && (
                <View style={s.wrap}>
                  {['expense', 'income'].map(k =>
                    selectChip(k === 'expense' ? 'Expense' : 'Income', form.kind === k, () =>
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
                    onPress={() => {
                      Keyboard.dismiss();
                      markDirty();
                      setCategoryPickerVisible(true);
                    }}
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
                      selectChip(value, subcategory === value, () =>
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
                    onSelect={value => { markDirty(); onSelectMerchant(value); }}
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
                  onChangeText={change(setName)}
                  placeholder="Name"
                  placeholderTextColor={c.muted}
                />
              )}
              {form?.kind === 'rule' ? (
                <TextInput
                  style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                  value={name}
                  onChangeText={change(setName)}
                  placeholder="Word, e.g. uber"
                  placeholderTextColor={c.muted}
                />
              ) : (
                <TextInput
                  style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                  value={amount}
                  onChangeText={change(setAmount)}
                  keyboardType="decimal-pad"
                  placeholder={form?.kind === 'payday' ? 'Day of month (1-31)' : `Amount (${currencyCode})`}
                  placeholderTextColor={c.muted}
                />
              )}
              {(form?.kind === 'expense' || form?.kind === 'income') && (
                <>
                  <AccountPicker accounts={accounts} value={accountId} onChange={change(setAccountId)} c={c}/>
                  <PaymentMethodPicker value={paymentMethod} onChange={change(setPaymentMethod)} c={c} />
                  <TextInput
                    style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                    value={note}
                    onChangeText={change(setNote)}
                    placeholder="Note (optional)"
                    placeholderTextColor={c.muted}
                  />
                  {setReceipt && <ReceiptPicker receipt={receipt} onChange={change(setReceipt)} c={c} disabled={saving} />}
                  <DateTimeRows label="Date and time" value={entryDate} onChange={change(setEntryDate)} c={c} dark={dark} />
                  {selectChip(fav ? '★ Will save as favorite' : '☆ Save as favorite', fav, () => setFav(!fav))}
                </>
              )}
              {form?.kind === 'expense' && (
                <>
                  <View style={[s.between, { marginTop: 2 }]}>
                    <Text style={text}>Split category (optional)</Text>
                    {splitCat && (
                      <Pressable accessibilityRole="button" onPress={() => { markDirty(); setSplitCat(null); }}>
                        <Text style={{ color: c.negative, fontWeight: '600' }}>Remove</Text>
                      </Pressable>
                    )}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      Keyboard.dismiss();
                      markDirty();
                      setSplitCategoryPickerVisible(true);
                    }}
                    style={[s.between, { backgroundColor: c.soft, borderRadius: 13, padding: 13 }]}>
                    <Text style={text}>{splitCat ? `${cats[splitCat]?.icon || '🏷️'}  ${splitCat}` : 'Choose a category to split'}</Text>
                    <Text style={[text, { color: c.muted, fontSize: 20 }]}>›</Text>
                  </Pressable>
                  {splitCat && (
                    <TextInput
                      style={[s.input, { backgroundColor: c.soft, color: c.text }]}
                      value={splitAmount}
                      onChangeText={change(setSplitAmount)}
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
                      selectChip(r[0].toUpperCase() + r.slice(1), repeat === r, () => setRepeat(r))
                    )}
                  </View>
                  <Text style={text}>Remind me on</Text>
                  <DateTimeRows label="Due date and time" value={due} onChange={change(setDue)} c={c} dark={dark} />
                </>
              )}
              {chip('Save', true, submit)}
              {chip('Cancel', false, closeForm)}
            </ScrollView>
          </KeyboardAvoidingView>
          <CategoryPicker
            visible={categoryPickerVisible}
            categories={cats}
            selected={cat}
            c={c}
            accent={c.accent}
            title="Choose category"
            onSelect={value => { markDirty(); setCat(value); }}
            onClose={() => setCategoryPickerVisible(false)}
          />
          <CategoryPicker
            visible={splitCategoryPickerVisible}
            categories={cats}
            selected={splitCat}
            c={c}
            accent={c.accent}
            title="Split category"
            onSelect={value => { markDirty(); setSplitCat(value); }}
            onClose={() => setSplitCategoryPickerVisible(false)}
          />
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}

function DateTimeRows({ label, value, onChange, c, dark }) {
  const [activeMode, setActiveMode] = useState(null);
  const formattedDate = value.toLocaleDateString('en-LK');
  const formattedTime = value.toLocaleTimeString('en-LK', { hour: '2-digit', minute: '2-digit' });

  const handleChange = (event, selectedDate) => {
    if (event.type === 'dismissed') {
      setActiveMode(null);
      return;
    }
    if (!selectedDate) return;
    const next = new Date(selectedDate);
    if (activeMode === 'date') next.setHours(value.getHours(), value.getMinutes(), 0, 0);
    else next.setFullYear(value.getFullYear(), value.getMonth(), value.getDate());
    onChange(next);
    setActiveMode(null);
  };

  return (
    <View style={{ gap: 7 }}>
      <Text style={{ color: c.text }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[
          ['date', formattedDate],
          ['time', formattedTime],
        ].map(([mode, selectedValue]) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={`Choose ${mode}, current ${selectedValue}`}
            onPress={() => setActiveMode(mode)}
            style={{ flex: 1, backgroundColor: c.soft, borderRadius: 12, padding: 13 }}>
            <Text style={{ color: c.text }}>
              {mode === 'date' ? `Date · ${selectedValue}` : `Time · ${selectedValue}`}
            </Text>
          </Pressable>
        ))}
      </View>
      {activeMode && (
        <DateTimePicker
          value={value}
          mode={activeMode}
          display={Platform.OS === 'ios' ? 'compact' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          onChange={handleChange}
        />
      )}
    </View>
  );
}
