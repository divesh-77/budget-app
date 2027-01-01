import {router,useLocalSearchParams} from 'expo-router';
import {HistoryRow} from '../components/HistoryRow';
import {HistoryDate} from '../components/HistoryDate';
import {formatColomboDate} from '../utils/financial';
import { PressButton as Pressable, MotionModal as Modal } from '../components/AnimatedUI';
import {RateSource} from '../components/RateSource';
import { useState,useEffect,useMemo } from 'react';
import { Alert, SectionList, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { budgetStyles as s } from '../styles/budgetStyles';
import { groupCategories } from '../utils/categories';
import { groupTransactionsByDate } from '../utils/transactions';

const DEFAULT_FILTERS = {
  accountId:'all',merchant:'All',search: '',
  category: 'All',
  type: 'All',
  startDate: '',
  endDate: '',
  minAmount: '',
  maxAmount: '',
  sort: 'newest',
};

export function TransactionsTab({deleteTransaction,
  data,
  c,
  text,
  card,
  cats,
  historyFilters,
  updateHistoryFilter,
  duplicates,
  filteredTransactions,
  money,
  red,
  chip,
  row,
  openTransaction,editTransaction,duplicateSelectedTransaction,
  save,
  onBrowseMerchants,
  currencyCode,
}) {
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [draftFilters, setDraftFilters] = useState(historyFilters);
  const [duplicatesExpanded, setDuplicatesExpanded] = useState(false);
  const {transactionId}=useLocalSearchParams();
  useEffect(()=>{
    if(!transactionId)return;
    const item=data.items.find(i=>String(i.id)===transactionId);
    router.setParams({transactionId:''});
    if(item)openTransaction(item);
  },[transactionId,data.items,openTransaction]);
  const accounts=useMemo(()=>new Map(data.accounts.map(a=>[a.id,a.name])),[data.accounts]);
  const merchants=useMemo(()=>[...new Set(data.items.map(i=>i.merchant).filter(Boolean))].sort(),[data.items]);
  const activeFilterCount = [
    historyFilters.accountId!=='all',
    historyFilters.merchant!=='All',
    historyFilters.category !== 'All',
    historyFilters.startDate,
    historyFilters.endDate,
    historyFilters.minAmount,
    historyFilters.maxAmount,
    historyFilters.sort !== 'newest',
  ].filter(Boolean).length;

  const openFilters = () => {
    setDraftFilters({ ...historyFilters });
    setFiltersVisible(true);
  };
  const applyFilters = () => {
    const validDate = value => {
      if (!value) return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
      const date = new Date(`${value}T00:00:00.000Z`);
      return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
    };
    if (!validDate(draftFilters.startDate) || !validDate(draftFilters.endDate)) {
      Alert.alert('Check the date range', 'Use valid dates in YYYY-MM-DD format.');
      return;
    }
    if (draftFilters.startDate && draftFilters.endDate && draftFilters.startDate > draftFilters.endDate) {
      Alert.alert('Check the date range', 'The end date must be on or after the start date.');
      return;
    }
    const min = draftFilters.minAmount === '' ? null : Number(draftFilters.minAmount);
    const max = draftFilters.maxAmount === '' ? null : Number(draftFilters.maxAmount);
    if ((min !== null && (!Number.isFinite(min) || min < 0))
      || (max !== null && (!Number.isFinite(max) || max < 0))
      || (min !== null && max !== null && min > max)) {
      Alert.alert('Check the amount range', 'Amounts must be zero or higher, and the maximum must not be below the minimum.');
      return;
    }
    Object.entries(draftFilters).forEach(([key, value]) => updateHistoryFilter(key, value));
    setFiltersVisible(false);
  };
  const clearDraftFilters = () => setDraftFilters({ ...DEFAULT_FILTERS });
  const updateDraftFilter = (key, value) =>
    setDraftFilters(current => ({ ...current, [key]: value }));
  const sortedLabel = {
    newest: 'Newest first',
    oldest: 'Oldest first',
    highest: 'Highest amount',
    lowest: 'Lowest amount',
  }[historyFilters.sort];
  const activeFilterSummary = [
    accounts.get(historyFilters.accountId),
    historyFilters.merchant!=='All'&&historyFilters.merchant,
    historyFilters.category !== 'All' && historyFilters.category,
    (historyFilters.startDate || historyFilters.endDate)
      && `${historyFilters.startDate || '…'} – ${historyFilters.endDate || '…'}`,
    data.preferences.amountsVisible!==false && (historyFilters.minAmount || historyFilters.maxAmount)
      && `${historyFilters.minAmount || '…'} – ${historyFilters.maxAmount || '…'} ${currencyCode}`,
  ].filter(Boolean).join('  ·  ');

  const sections = useMemo(()=>groupTransactionsByDate(filteredTransactions),[filteredTransactions]);
  const listHeader = (
    <View style={{ gap: 12 }}>
      <View style={s.between}>
        <View style={styles.sectionCopy}>
          <Text style={[text, { fontSize: 17, fontWeight: '700' }]}>Transactions</Text>
          <Text style={[text, styles.secondary]}>{filteredTransactions.length} transaction{filteredTransactions.length === 1 ? '' : 's'} · {sortedLabel}</Text>
        </View>
        {chip('Merchants', false, onBrowseMerchants)}
      </View>
      <View style={s.wrap}>
        {chip('Calendar',false,()=>router.push('/calendar'))}
        {chip('Monthly recap',false,()=>router.push('/recap'))}
      </View>
      <View style={[s.between, { gap: 8 }]}>
        <TextInput
          accessibilityLabel="Search transactions"
          style={[s.input, styles.search, { flex: 1, backgroundColor: c.card, color: c.text }]}
          value={historyFilters.search}
          onChangeText={value => updateHistoryFilter('search', value)}
          placeholder="Search merchant, category or note"
          placeholderTextColor={c.muted}
        />
        {!!historyFilters.search && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear transaction search" onPress={() => updateHistoryFilter('search', '')} hitSlop={8}>
            <Text style={{ color: c.accent, fontWeight: '600' }}>Clear</Text>
          </Pressable>
        )}
      </View>
      <View style={s.wrap}>
        <View style={s.wrap}>
          {['All', 'expense', 'income'].map(type =>
            chip(
              type === 'All' ? 'All' : type === 'expense' ? 'Expenses' : 'Income',
              historyFilters.type === type,
              () => updateHistoryFilter('type', type)
            )
          )}
        </View>
        {chip(activeFilterCount ? `Filters · ${activeFilterCount}` : 'Filters', false, openFilters)}
      </View>
      {!!activeFilterSummary && <Text style={[text, styles.activeFilters]}>{activeFilterSummary}</Text>}
      {duplicates.length > 0 && (
        <View style={[card, styles.duplicateNotice]}>
          <View style={s.between}>
            <View style={styles.sectionCopy}>
              <Text style={[text, { fontWeight: '700' }]}>Possible duplicates</Text>
              <Text style={[text, styles.secondary]}>{duplicates.length} transaction{duplicates.length === 1 ? '' : 's'} to review</Text>
            </View>
            {chip(duplicatesExpanded ? 'Hide' : 'Review', false, () => setDuplicatesExpanded(value => !value))}
          </View>
          {duplicatesExpanded && duplicates.map(item => (
            <View key={`duplicate-${item.id}`} style={styles.duplicateCard}>
              {row(`${item.category} · ${formatColomboDate(item.date)}`, money(item.amount), red)}
              <View style={s.wrap}>
                {chip('Keep both', false, () =>
                  save(d=>({...d,items:d.items.map(t=>t.id===item.id?{...t,checked:true}:t)}))
                )}
                {chip('Delete copy', true, () =>
                  deleteTransaction(item)
                )}
              </View>
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <>
      <SectionList
        ListFooterComponent={data.preferences.automatic ? <RateSource c={c}/> : null}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 160 }}
        sections={sections}
        extraData={data}
        keyExtractor={item => String(item.id)}
        renderItem={({ item,index,section }) => (
          <HistoryRow item={item} first={index===0} last={index===section.data.length-1} c={c} money={money}
            compact={data.preferences.transactionLayout==='compact'} account={accounts.get(item.accountId)} icon={cats[item.category]?.icon}
            open={openTransaction} edit={editTransaction} duplicate={duplicateSelectedTransaction} remove={deleteTransaction}/>
        )}
        renderSectionHeader={({ section }) => (
          <View style={[styles.dayHeader, { backgroundColor: c.bg }]}>
            <Text style={{ color: c.text, fontWeight: '700' }}>{section.title}</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>
              Spent {money(section.expenses)} · Income {money(section.income)}
            </Text>
          </View>
        )}

        ListHeaderComponent={listHeader}
        ListEmptyComponent={(
          <View style={[card, { marginTop: 8 }]}>
            <Text style={[text, styles.emptyTitle]}>
              {data.items.length === 0 ? 'Your transactions will appear here' : 'No transactions match these filters'}
            </Text>
            <Text style={[text, styles.secondary]}>
              {data.items.length === 0 ? 'Add an expense or income to start building your history.' : 'Try adjusting or clearing your filters.'}
            </Text>
          </View>
        )}
      />
      <Modal visible={filtersVisible} presentationStyle="fullScreen" onRequestClose={() => setFiltersVisible(false)}>
        <SafeAreaView style={[styles.filterScreen, { backgroundColor: c.bg }]}>
          <StatusBar style={c.dark ? 'light' : 'dark'} />
          <View style={styles.filterHeader}>
            <Pressable accessibilityRole="button" onPress={() => setFiltersVisible(false)} hitSlop={10}>
              <Text style={{ color: c.accent, fontSize: 17 }}>Cancel</Text>
            </Pressable>
            <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Filters & sorting</Text>
            <Pressable accessibilityRole="button" onPress={applyFilters} hitSlop={10}>
              <Text style={{ color: c.accent, fontSize: 17, fontWeight: '700' }}>Apply</Text>
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filterContent}>
            <View style={s.between}>
              <Text style={[text, styles.filterTitle]}>Account</Text>
              <Pressable accessibilityRole="button" onPress={clearDraftFilters}>
                <Text style={{ color: c.accent, fontWeight: '600' }}>Clear all</Text>
              </Pressable>
            </View>
            <View style={s.wrap}>
              {chip('All accounts',draftFilters.accountId==='all',()=>updateDraftFilter('accountId','all'))}
              {data.accounts.map(a=><View key={a.id}>{chip(a.name,draftFilters.accountId===a.id,()=>updateDraftFilter('accountId',a.id))}</View>)}
            </View>
            <Text style={[text,styles.filterTitle]}>Merchant</Text>
            <ScrollView horizontal contentContainerStyle={{gap:8}}>
              {chip('All merchants',draftFilters.merchant==='All',()=>updateDraftFilter('merchant','All'))}
              {merchants.map(name=>chip(name,draftFilters.merchant===name,()=>updateDraftFilter('merchant',name)))}
            </ScrollView>
            <Text style={[text,styles.filterTitle]}>Category</Text>
            <View style={s.wrap}>
              {chip('All categories', draftFilters.category === 'All', () => updateDraftFilter('category', 'All'))}
            </View>
            {groupCategories(cats).map(group => (
              <View key={group.title} style={styles.categoryGroup}>
                <Text style={[text, styles.groupTitle]}>{group.title}</Text>
                <View style={s.wrap}>
                  {group.categories.map(([name]) =>
                    chip(name, draftFilters.category === name, () => updateDraftFilter('category', name))
                  )}
                </View>
              </View>
            ))}
            <View style={styles.filterGroup}>
              <Text style={[text, styles.filterTitle]}>Date range</Text>
              <HistoryDate c={c} label="Start" value={draftFilters.startDate} change={value=>updateDraftFilter('startDate',value)}/>
              <HistoryDate c={c} label="End" value={draftFilters.endDate} change={value=>updateDraftFilter('endDate',value)}/>
            </View>
            <View style={styles.filterGroup}>
              <Text style={[text, styles.filterTitle]}>Amount range · {currencyCode}</Text>
              <View style={s.wrap}>
                <TextInput
                  accessibilityLabel="Minimum amount"
                  style={[s.input, styles.rangeInput, { backgroundColor: c.card, color: c.text }]}
                  value={draftFilters.minAmount}
                  onChangeText={value => updateDraftFilter('minAmount', value)}
                  keyboardType="decimal-pad"
                  placeholder="Minimum"
                  placeholderTextColor={c.muted}
                />
                <TextInput
                  accessibilityLabel="Maximum amount"
                  style={[s.input, styles.rangeInput, { backgroundColor: c.card, color: c.text }]}
                  value={draftFilters.maxAmount}
                  onChangeText={value => updateDraftFilter('maxAmount', value)}
                  keyboardType="decimal-pad"
                  placeholder="Maximum"
                  placeholderTextColor={c.muted}
                />
              </View>
            </View>
            <View style={styles.filterGroup}>
              <Text style={[text, styles.filterTitle]}>Sort by</Text>
              <View style={s.wrap}>
                {[
                  ['newest', 'Newest'],
                  ['oldest', 'Oldest'],
                  ['highest', 'Highest amount'],
                  ['lowest', 'Lowest amount'],
                ].map(([sort, label]) =>
                  chip(label, draftFilters.sort === sort, () => updateDraftFilter('sort', sort))
                )}
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = {
  sectionCopy: { flex: 1, gap: 3 },
  secondary: { fontSize: 13, opacity: 0.68 },
  search: { fontSize: 16 },
  activeFilters: { fontSize: 12, lineHeight: 18, marginTop: -6 },
  duplicateNotice: { gap: 12 },
  duplicateCard: { gap: 8 },
  emptyTitle: { fontWeight: '700', marginBottom: 4 },
  dayHeader: { minHeight: 46, flexWrap:'wrap', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingVertical: 7 },
  filterScreen: { flex: 1 },
  filterHeader: { minHeight: 54, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20 },
  filterContent: { padding: 20, paddingBottom: 48, gap: 15 },
  filterTitle: { fontSize: 15, fontWeight: '700' },
  categoryGroup: { gap: 7 },
  groupTitle: { fontSize: 12, letterSpacing: 0.6, fontWeight: '700', opacity: 0.68 },
  filterGroup: { gap: 8 },
  rangeInput: { flex: 1, minWidth: 140, fontSize: 15 },
};
