import { useRef, useState } from 'react';
import { Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { CURRENCY } from '../constants/budget';
import { validCategoryName, categorySpending, groupCategories, subcategorySpending } from '../utils/categories';
import { fromBaseCurrency, toBaseCurrency } from '../utils/financial';
import { MotionModal as Modal, LedgerMotion, MotionPressable, Slide } from './AnimatedUI';

const ICONS = ['🍲', '🛺', '🧾', '🛒', '🎲', '🗂️', '🏷️', '☕', '🏠', '✈️', '❤️', '🎓'];
const COLORS = ['#F59E0B', '#3B82F6', '#8B5CF6', '#EC4899', '#14B8A6', '#94A3B8', '#EF4444', '#22C55E'];

export function CategoryManager({ visible, data, c, money, onClose, onSave }) {
  const initialBudget = useRef(null);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('🏷️');
  const [color, setColor] = useState(COLORS[0]);
  const [budget, setBudget] = useState('');
  const [subcategories, setSubcategories] = useState([]);
  const [subcategory, setSubcategory] = useState('');
  const [reassignTo, setReassignTo] = useState('');
  const [expandedGroup, setExpandedGroup] = useState('Everyday');

  const pending = useRef(false);
  const [busy,setBusy] = useState(false);
  const commit = async change => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await onSave(change);
      setEditing(null);
      onClose();
    } catch(error) { Alert.alert('Could not save category',error.message); }
    finally { pending.current=false; setBusy(false); }
  };
  const close = () => {
    if (pending.current) return;
    setEditing(null);
    onClose();
  };

  const categories = data.categories || {};
  const preferences = data.preferences || {};
  const currency = preferences.defaultCurrency || CURRENCY.code;
  const openNew = () => {
    setEditing('');
    initialBudget.current = null;
    setSubcategory('');
    setName('');
    setIcon('🏷️');
    setColor(COLORS[0]);
    setBudget('');
    setSubcategories([]);
    setReassignTo('');
  };
  const openEdit = (key, value) => {
    setEditing(key);
    setSubcategory('');
    setName(key);
    setIcon(value.icon || '🏷️');
    setColor(value.color || COLORS[0]);
    const displayedBudget = fromBaseCurrency(
      data.limits?.[key] || 0,
      currency,
      preferences.exchangeRates
    );
    initialBudget.current={text:data.limits?.[key] ? String(Math.round(displayedBudget * 100) / 100) : '', value:data.limits?.[key]||0};
    setBudget(initialBudget.current.text);
    setSubcategories(value.subcategories || []);
    setReassignTo('');
  };
  const saveCategory = () => {
    const cleanName = name.trim();
    if (!cleanName) return Alert.alert('Category name required', 'Enter a name for this category.');
    if (!validCategoryName(cleanName,categories,editing))
      return Alert.alert('Invalid or duplicate category', 'Choose another unique name.');
    const amount = Number(budget || 0);
    if (!Number.isFinite(amount) || amount < 0)
      return Alert.alert('Invalid budget', 'Enter zero or a positive category budget.');
    let baseAmount = 0;
    if (amount > 0) {
      try {
        baseAmount = toBaseCurrency(amount, preferences);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return Alert.alert('Exchange rate required', error.message);
      }
    }
    if (budget===initialBudget.current?.text) baseAmount=initialBudget.current.value;
    if (!Number.isSafeInteger(Math.round(baseAmount*100)))
      return Alert.alert('Invalid budget', 'Enter a budget within the supported amount range.');
    const next = { ...categories };
    if (editing && editing !== cleanName) {
      delete next[editing];
    }
    next[cleanName] = { ...categories[editing], name: cleanName, icon, color, subcategories };
    commit({ name:cleanName, editing, limit:baseAmount, categories: next, renamedCategory: editing && editing !== cleanName ? { from: editing, to: cleanName } : null });
  };
  const addSubcategory = () => {
    const clean = subcategory.trim();
    if (!clean) return;
    if (!subcategories.some(v=>v.toLowerCase()===clean.toLowerCase())) setSubcategories([...subcategories, clean]);
    setSubcategory('');
  };

  const deleteCategory = key => {
    if (Object.keys(categories).length <= 1) {
      Alert.alert('Cannot delete category', 'Keep at least one category.');
      return;
    }
    const target = (reassignTo && reassignTo !== key && categories[reassignTo])
      ? reassignTo
      : Object.keys(categories).find(name => name !== key);
    if (!target || target === key) {
      Alert.alert('Cannot delete category', 'Select a valid category to reassign existing transactions.');
      return;
    }
    Alert.alert(
      'Delete category?',
      `Existing transactions in "${key}" will be reassigned to "${target}".`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            commit({
              categories: Object.fromEntries(Object.entries(categories).filter(([name]) => name !== key)),
              deletedCategory: { from: key, to: target },
            });
          },
        },
      ]
    );
  };

  return (
    <Modal visible={visible} presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={c.dark ? 'light' : 'dark'} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
          <MotionPressable accessibilityRole="button" onPress={close} hitSlop={10}><Text style={{ color: c.accent, fontSize: 17 }}>Close</Text></MotionPressable>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Categories</Text>
          <MotionPressable accessibilityRole="button" onPress={openNew} hitSlop={10}><Text style={{ color: c.accent, fontSize: 17, fontWeight: '700' }}>New</Text></MotionPressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 12, paddingBottom: 64 }}>
          <Slide key={editing || 'category-list'}>
          {editing === null && groupCategories(categories).map(group => (
            <View key={group.title} style={{ gap: 8 }}>
              <MotionPressable
                accessibilityRole="button"
                accessibilityState={{ expanded: expandedGroup === group.title }}
                onPress={() => setExpandedGroup(current => current === group.title ? null : group.title)}
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 6 }}>
                <Text style={{ color: c.text, fontSize: 14, fontWeight: '700' }}>{group.title}  ·  {group.categories.length}</Text>
                <Text style={{ color: c.text, fontSize: 18 }}>{expandedGroup === group.title ? '−' : '+'}</Text>
              </MotionPressable>
              {expandedGroup === group.title && group.categories.map(([key, value]) => {
                const spending = categorySpending(data.items || [], key);
                return (
                  <LedgerMotion key={key}><MotionPressable onPress={() => openEdit(key, value)} style={{ backgroundColor: c.card, borderRadius: 18, padding: 16, gap: 8 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>{value.icon || '🏷️'}  {key}</Text>
                      <Text style={{ color: c.text, fontWeight: '700' }}>{money(spending)}</Text>
                    </View>
                    {data.limits?.[key] > 0 && (
                      <Text style={{ color: c.text, opacity: 0.65 }}>{money(spending)} of {money(data.limits?.[key])} budget</Text>
                    )}
                    {(value.subcategories || []).length > 0 && (
                      <Text style={{ color: c.text, opacity: 0.65 }}>{value.subcategories.join(' · ')}</Text>
                    )}
                  </MotionPressable></LedgerMotion>
                );
              })}
            </View>
          ))}

          {editing !== null && (
            <View style={{ backgroundColor: c.card, borderRadius: 20, padding: 16, gap: 14 }}>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>{editing ? 'Edit category' : 'New category'}</Text>
              <TextInput value={name} onChangeText={setName} placeholder="Category name" placeholderTextColor={c.muted} style={{ color: c.text, backgroundColor: c.soft, borderRadius: 12, padding: 14, fontSize: 17 }} />
              <Text style={{ color: c.text, fontWeight: '700' }}>Icon</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {ICONS.map(value => <MotionPressable key={value} onPress={() => setIcon(value)} style={{ backgroundColor: icon === value ? c.accent : c.soft, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20 }}>{value}</Text></MotionPressable>)}
              </View>
              <Text style={{ color: c.text, fontWeight: '700' }}>Color</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {COLORS.map(value => <MotionPressable key={value} onPress={() => setColor(value)} style={{ backgroundColor: value, width: 36, height: 36, borderRadius: 18, borderWidth: color === value ? 3 : 0, borderColor: c.text }} />)}
              </View>
              <TextInput value={budget} onChangeText={setBudget} keyboardType="decimal-pad" placeholder={`Monthly category budget in ${currency} (optional)`} placeholderTextColor={c.muted} style={{ color: c.text, backgroundColor: c.soft, borderRadius: 12, padding: 14, fontSize: 17 }} />
              <Text style={{ color: c.text, fontWeight: '700' }}>Subcategories</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput value={subcategory} onChangeText={setSubcategory} placeholder="Add subcategory" placeholderTextColor={c.muted} style={{ flex: 1, color: c.text, backgroundColor: c.soft, borderRadius: 12, padding: 14 }} />
                <MotionPressable onPress={addSubcategory} style={{ backgroundColor: c.accent, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center' }}><Text style={{ color: c.accentText, fontWeight: '700' }}>Add</Text></MotionPressable>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {subcategories.map(value => (
                  <MotionPressable key={value} onPress={() => setSubcategories(subcategories.filter(item => item !== value))} style={{ backgroundColor: c.soft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                    <Text style={{ color: c.text }}>{value} ×</Text>
                  </MotionPressable>
                ))}
              </View>
              {editing && (
                <>
                  <Text style={{ color: c.text, fontWeight: '700' }}>Reassign before deletion</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {Object.keys(categories).filter(value => value !== editing).map(value => (
                      <MotionPressable key={value} onPress={() => setReassignTo(value)} style={{ backgroundColor: reassignTo === value ? c.accent : c.soft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                        <Text style={{ color: reassignTo === value ? c.accentText : c.text }}>{value}</Text>
                      </MotionPressable>
                    ))}
                  </View>
                  {subcategories.map(value => (
                    <Text key={value} style={{ color: c.text, opacity: 0.65 }}>
                      {value}: {money(subcategorySpending(data.items || [], editing, value))}
                    </Text>
                  ))}
                </>
              )}
              <MotionPressable disabled={busy} onPress={saveCategory} style={{ backgroundColor: c.accent, borderRadius: 14, padding: 15 }}><Text style={{ color: c.accentText, textAlign: 'center', fontWeight: '700' }}>{busy?'Saving…':'Save category'}</Text></MotionPressable>
              {editing && <MotionPressable onPress={() => deleteCategory(editing)} style={{ backgroundColor: c.soft, borderRadius: 14, padding: 15 }}><Text style={{ color: c.negative, textAlign: 'center', fontWeight: '700' }}>Delete category</Text></MotionPressable>}
              <MotionPressable onPress={() => setEditing(null)} style={{ padding: 10 }}><Text style={{ color: c.text, textAlign: 'center' }}>Back</Text></MotionPressable>
            </View>
          )}
          </Slide>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
