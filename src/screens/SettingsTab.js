import {SecurityPanel} from '../components/AppLock';
import { BackupPanel } from '../components/BackupPanel';
import { PressButton as Pressable } from '../components/AnimatedUI';
import { Appearance } from '../components/Appearance';
import { getContrastingTextColor } from '../utils/theme';
import {Profile} from '../components/Profile';
import {RateSource} from '../components/RateSource';
import {useBudgetData} from '../hooks/useBudgetData';
import {stale} from '../utils/rates';
import {initialAccounts} from "../utils/accounts";
import { useState } from 'react';
import { Platform, Alert, Switch, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CURRENCIES, DEFAULT_PREFERENCES, LANDING_PAGES } from '../constants/preferences';
import { buildDefaultCategories } from '../storage/budgetStorage';
import { cancelAllNotifications } from '../services/notifications';
import { THEME_PRESETS } from '../theme/theme';
const PAGES = {
  appearance: 'Appearance',
  security:'App lock',
  backup: 'Backup and restore',
  landingPage: 'Default landing page',
  amounts: 'Amount visibility',
  motion: 'Motion & haptics',
  transactionLayout: 'Transaction layout',
  currency: 'Default currency',
  currencyFormat: 'Currency display',
  secondaryCurrencies: 'Secondary currencies',
  exchangeRates: 'Exchange rates',
  rules: 'Category rules',
};

export function SettingsTab({ page, data: sourceData, c: theme, text, open, confirmDelete, save, accent }) {
  if (['themes', 'accent', 'customTheme'].includes(page)) page = 'appearance';
  const router = useRouter();
  const data = { ...sourceData, ...theme, accent };
  const preferences = data.preferences || DEFAULT_PREFERENCES;
  const {refresh,rateStatus}=useBudgetData();
  const exchangeRates = preferences.exchangeRates || { LKR: 1 };
  const [rateDrafts, setRateDrafts] = useState({});
  const updatePreferences = change =>
    save(d=>({...d,preferences:{...d.preferences,...change}}));
  const selectedPreset = THEME_PRESETS.find(item => item.id === preferences.themeId);
  const selectedThemeName = preferences.themeId === 'custom' ? 'Custom' : selectedPreset?.name || 'Ocean';
  const openPage = name => router.push(`/settings/${name}`);
  const setOption = (key, value) => {
    updatePreferences({ [key]: value });
    router.back();
  };
  const currentCurrency = CURRENCIES.find(currency => currency.code === preferences.defaultCurrency) || CURRENCIES[0];

  if (page) {
    return (
      <View style={styles.page}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to settings"
          onPress={() => router.back()}
          style={styles.back}>
          <Text style={[text, { color: accent, fontSize: 17 }]}>‹  Settings</Text>
        </Pressable>
        <Text style={[text, styles.title]}>{PAGES[page]}</Text>
        {page === 'appearance' && <Appearance c={data} preferences={preferences} update={updatePreferences} confirmDelete={confirmDelete} />}
        {page === 'security' && Platform.OS!=='web' && <SecurityPanel c={data}/>}
        {page === 'backup' && <BackupPanel c={data} />}
        {page === 'landingPage' && (
          <SettingsGroup title="OPEN THE APP TO" c={data}>
            {LANDING_PAGES.map((destination, index) => (
              <ChoiceRow
                key={destination}
                label={destination}
                selected={preferences.landingPage === destination}
                onPress={() => setOption('landingPage', destination)}
                c={data}
                accent={accent}
                last={index === LANDING_PAGES.length - 1}
              />
            ))}
          </SettingsGroup>
        )}
        {page === 'amounts' && (
          <SettingsGroup title="AMOUNT VISIBILITY" c={data}>
            <ToggleRow
              label="Show amounts"
              detail="Hide balances and transaction values"
              value={preferences.amountsVisible !== false}
              onValueChange={value => updatePreferences({ amountsVisible: value })}
              c={data}
              accent={accent}
            />
          </SettingsGroup>
        )}
        {page === 'motion' && (
          <SettingsGroup title="MOTION & FEEDBACK" c={data}>
            <ToggleRow
              label="Animations"
              detail="Also respects Reduce Motion on your device"
              value={preferences.animationsEnabled !== false}
              onValueChange={value => updatePreferences({ animationsEnabled: value })}
              c={data}
              accent={accent}
            />
            <ToggleRow
              label="Haptic feedback"
              detail="Subtle feedback on supported devices"
              value={preferences.hapticsEnabled === true}
              onValueChange={value => updatePreferences({ hapticsEnabled: value })}
              c={data}
              accent={accent}
              last
            />
          </SettingsGroup>
        )}
        {page === 'transactionLayout' && (
          <SettingsGroup title="TRANSACTION DENSITY" c={data}>
            <ChoiceRow label="Comfortable" detail="More breathing room" selected={preferences.transactionLayout !== 'compact'} onPress={() => setOption('transactionLayout', 'comfortable')} c={data} accent={accent} />
            <ChoiceRow label="Compact" detail="See more transactions at once" selected={preferences.transactionLayout === 'compact'} onPress={() => setOption('transactionLayout', 'compact')} c={data} accent={accent} last />
          </SettingsGroup>
        )}
        {page === 'currency' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>
              Your saved amounts stay in LKR. New amounts are converted using your latest rates.
            </Text>
            <SettingsGroup title="DISPLAY CURRENCY" c={data}>
              {CURRENCIES.map((currency, index) => {
                const configured = Boolean(exchangeRates[currency.code]);
                return (
                  <ChoiceRow
                    key={currency.code}
                    label={`${currency.code}  ·  ${currency.name}`}
                    detail={!configured ? 'Refresh rates to use this currency' : undefined}
                    selected={preferences.defaultCurrency === currency.code}
                    onPress={() => {
                      if (!configured) {
                        openPage('exchangeRates');
                        return;
                      }
                      setOption('defaultCurrency', currency.code);
                    }}
                    c={data}
                    accent={accent}
                    disabled={!configured}
                    last={index === CURRENCIES.length - 1}
                  />
                );
              })}
            </SettingsGroup>
          </>
        )}
        {page === 'currencyFormat' && (
          <SettingsGroup title="NUMBER FORMAT" c={data}>
            <ChoiceRow label={`${currentCurrency.symbol}  12,345`} detail="Symbol first" selected={preferences.currencyFormat === 'symbol'} onPress={() => setOption('currencyFormat', 'symbol')} c={data} accent={accent} />
            <ChoiceRow label={`${currentCurrency.code}  12,345`} detail="Currency code first" selected={preferences.currencyFormat === 'code'} onPress={() => setOption('currencyFormat', 'code')} c={data} accent={accent} />
            <ChoiceRow label={`12,345  ${currentCurrency.code}`} detail="Currency code after amount" selected={preferences.currencyFormat === 'suffix'} onPress={() => setOption('currencyFormat', 'suffix')} c={data} accent={accent} last />
          </SettingsGroup>
        )}
        {page === 'secondaryCurrencies' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>Show up to two converted values alongside your default currency.</Text>
            <SettingsGroup title="SECONDARY CURRENCIES" c={data}>
              {CURRENCIES.filter(currency => currency.code !== preferences.defaultCurrency).map((currency, index, currencies) => {
                const configured = Boolean(exchangeRates[currency.code]);
                const selected = preferences.secondaryCurrencies.includes(currency.code);
                return (
                  <ChoiceRow
                    key={currency.code}
                    label={`${currency.code}  ·  ${currency.name}`}
                    detail={!configured ? 'Refresh rates to enable' : undefined}
                    selected={selected}
                    disabled={!configured}
                    onPress={() => {
                      const secondaryCurrencies = selected
                        ? preferences.secondaryCurrencies.filter(code => code !== currency.code)
                        : [...preferences.secondaryCurrencies, currency.code];
                      if (secondaryCurrencies.length > 2) {
                        Alert.alert('Limit reached', 'Choose up to two secondary currencies.');
                        return;
                      }
                      updatePreferences({ secondaryCurrencies });
                    }}
                    c={data}
                    accent={accent}
                    last={index === currencies.length - 1}
                  />
                );
              })}
            </SettingsGroup>
          </>
        )}
        {page === 'exchangeRates' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>
              Daily rates · {preferences.rateTime?new Date(preferences.rateTime).toLocaleString():'No cache'} {stale(preferences)?'· Stale':''}
            </Text>
            <RateSource c={data}/>
            <Pressable onPress={()=>refresh(true)}><Text style={{color:accent,paddingVertical:12}}>Refresh Now</Text></Pressable>
            <Text style={text}>{rateStatus}</Text>
            <Text style={text}>Save a manual override or tap Auto to return to daily quotes.
            </Text>
            <SettingsGroup title="RATES · LKR PER UNIT" c={data}>
              {CURRENCIES.filter(currency => currency.code !== 'LKR').map(currency => {
                const value = rateDrafts[currency.code] ?? String(exchangeRates[currency.code] || '');
                return (
                  <View key={currency.code} style={[styles.rateRow, { borderBottomColor: data.dark ? '#303442' : '#ECEEF2' }]}>
                    <View style={styles.rateHeading}>
                      <Text style={[text, { fontWeight: '600' }]}>{currency.code}</Text>
                      <Text style={[text, styles.secondary]}> {currency.name}</Text>
                      {preferences.overrides?.[currency.code]&&<Pressable onPress={()=>{
                        if(!preferences.automatic?.[currency.code])return Alert.alert('Refresh first');
                        const overrides={...preferences.overrides};
                        delete overrides[currency.code];
                        updatePreferences({overrides,exchangeRates:{...preferences.automatic,...overrides}});
                        setRateDrafts(d=>({...d,[currency.code]:undefined}));
                      }}><Text style={{color:accent}}>Manual · Auto</Text></Pressable>}
                    </View>
                    <TextInput
                      accessibilityLabel={`LKR per one ${currency.code}`}
                      keyboardType="decimal-pad"
                      value={value}
                      onChangeText={rate => setRateDrafts(current => ({ ...current, [currency.code]: rate }))}
                      placeholder="Rate"
                      placeholderTextColor={data.muted}
                      style={[styles.rateInput, { backgroundColor: data.soft, color: data.text }]}
                    />
                    <Pressable accessibilityRole="button" onPress={() => saveRate(currency.code)} style={styles.rateSave}>
                      <Text style={{ color: accent, fontWeight: '600' }}>Save</Text>
                    </Pressable>
                  </View>
                );
              })}
            </SettingsGroup>
          </>
        )}
        {page === 'rules' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>Automatically categorize transactions when their note contains a matching word.</Text>
            <SettingsGroup title="SAVED RULES" c={data}>
              {(data.rules || []).length === 0 ? (
                <View style={styles.info}>
                  <Text style={[text, styles.secondary]}>No category rules yet.</Text>
                </View>
              ) : (data.rules || []).map((rule, index) => (
                <SettingRow
                  key={rule.id}
                  title={`“${rule.word}”`}
                  detail={rule.category}
                  c={data}
                  onLongPress={() => confirmDelete(() => save({ rules: data.rules.filter(item => item.id !== rule.id) }))}
                  last={index === data.rules.length - 1}
                />
              ))}
            </SettingsGroup>
            <Pressable accessibilityRole="button" onPress={() => open('rule')} style={[styles.action, { backgroundColor: accent }]}>
              <Text style={[styles.actionText, { color: data.accentText }]}>Add category rule</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  function saveRate(code) {
    const rawRate = rateDrafts[code] ?? String(exchangeRates[code] || '');
    const rate = Number(rawRate.replace(/,/g, ''));
    if (!Number.isFinite(rate) || rate <= 0) {
      Alert.alert('Enter a valid rate', `Enter a positive LKR value for one ${code}.`);
      return;
    }
    updatePreferences({ overrides:{...(preferences.overrides??exchangeRates),[code]:rate}, exchangeRates: { ...exchangeRates, [code]: rate } });
    setRateDrafts(current => ({ ...current, [code]: String(rate) }));
  }

  return (
    <View style={styles.page}>
      <Profile data={data} c={data}/>
      <Text style={[text, styles.intro]}>A little more control, without the clutter.</Text>
      <SettingsGroup title="PERSONALIZATION" c={data}>
        <SettingRow icon="⌂" title="Customize Home Screen" detail="Choose and arrange sections" onPress={()=>openPage("customize-home")} c={data}/>
        <SettingRow icon="◐" title="Appearance" detail={selectedThemeName + ' · Theme and accent'} value={labelFor(preferences.appearance)} onPress={() => openPage('appearance')} c={data} />
        <SettingRow icon="⌂" title="Default landing page" detail="Where you start each time" value={preferences.landingPage} onPress={() => openPage('landingPage')} c={data} />
        <SettingRow icon="◉" title="Amount visibility" detail="Keep balances private" value={preferences.amountsVisible === false ? 'Hidden' : 'Visible'} onPress={() => openPage('amounts')} c={data} />
        <SettingRow icon="✳" title="Motion & haptics" detail="Animation and touch feedback" value="Customize" onPress={() => openPage('motion')} c={data} />
        <SettingRow icon="☷" title="Transaction layout" detail="Adjust list density" value={preferences.transactionLayout === 'compact' ? 'Compact' : 'Comfortable'} onPress={() => openPage('transactionLayout')} c={data} last />
      </SettingsGroup>
      <SettingsGroup title="FINANCIAL PREFERENCES" c={data}>
        <SettingRow icon="$" title="Default currency" detail={currentCurrency.name} value={currentCurrency.code} onPress={() => openPage('currency')} c={data} />
        <SettingRow icon="↔" title="Currency display" detail="Choose symbols or currency codes" value="Format" onPress={() => openPage('currencyFormat')} c={data} />
        <SettingRow icon="＋" title="Secondary currencies" detail="Show converted amounts" value={`${preferences.secondaryCurrencies.length} selected`} onPress={() => openPage('secondaryCurrencies')} c={data} />
        <SettingRow icon="⌁" title="Exchange rates" detail="Daily quotes and overrides" value={stale(preferences)?"Stale":"Daily"} onPress={() => openPage('exchangeRates')} c={data} last />
      </SettingsGroup>
      <SettingsGroup title="DATA & PRIVACY" c={data}>
        {Platform.OS!=='web' && <SettingRow icon="◈" title="App lock" detail="Device authentication and timeout" onPress={()=>openPage('security')} c={data}/>}
        <SettingRow icon="⇅" title="Backup and restore" detail="Local JSON and CSV files" onPress={()=>openPage('backup')} c={data} />
        <SettingRow icon="⌕" title="Category rules" detail="Review automatic categorization" value={`${(data.rules || []).length}`} onPress={() => openPage('rules')} c={data} />
        <SettingRow icon="!" title="Reset all data" detail="Remove saved budgets and transactions" value="" onPress={() => confirmDelete(() => {
          cancelAllNotifications();
          save({
            profile: null,
            budget: 0,
            ...initialAccounts(), items: [],
            goals: [],
            limits: {},
            favorites: [],
            rules: [],
            bills: [],
            debts: [],
            payday: 0,
            categories: buildDefaultCategories(),
            bnplPlans: [],
            subscriptions: [],
            customMerchants: [],
            favoriteMerchants: [],
            recentMerchants: [],
            dark: false,
            preferences: { ...DEFAULT_PREFERENCES, secondaryCurrencies: [], exchangeRates: { LKR: 1 } },
          });
        })} c={data} destructive last />
      </SettingsGroup>
      <Text style={[text, styles.footer]}>Your financial data and settings stay on this device.</Text>
    </View>
  );
}

function labelFor(appearance) {
  return appearance === 'system' ? 'System' : appearance === 'dark' ? 'Dark' : 'Light';
}

function SettingsGroup({ title, c, children }) {
  return (
    <View style={styles.group}>
      <Text style={[styles.groupTitle, { color: c.muted }]}>{title}</Text>
      <View style={[styles.groupContent, { backgroundColor: c.card }]}>{children}</View>
    </View>
  );
}

function SettingRow({ icon, title, detail, value, onPress, onLongPress, c, destructive, last }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: c.border }]}>
      {icon && (
        <View style={[styles.icon, { backgroundColor: destructive ? c.negative : c.accent }]}>
          <Text style={[styles.iconText, { color: destructive ? getContrastingTextColor(c.negative) : c.accentText }]}>{icon}</Text>
        </View>
      )}
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, { color: destructive ? c.negative : c.text }]}>{title}</Text>
        {detail && <Text style={[styles.rowDetail, { color: c.muted }]}>{detail}</Text>}
      </View>
      {!!value && <Text style={[styles.rowValue, { color: c.muted }]}>{value}</Text>}
      {!!onPress && <Text style={[styles.chevron, { color: c.muted }]}>›</Text>}
    </Pressable>
  );
}

function ChoiceRow({ label, detail, selected, onPress, c, accent, swatch, disabled, last }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, !last && { borderBottomWidth: 1, borderBottomColor: c.border }, disabled && { opacity: 0.5 }]}>
      {swatch && <View style={[styles.swatch, { backgroundColor: swatch }]} />}
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, { color: c.text }]}>{label}</Text>
        {!!detail && <Text style={[styles.rowDetail, { color: c.muted }]}>{detail}</Text>}
      </View>
      {selected && <Text style={{ color: accent, fontSize: 20, fontWeight: '700' }}>✓</Text>}
    </Pressable>
  );
}

function ToggleRow({ label, detail, value, onValueChange, c, accent, last }) {
  return (
    <View style={[styles.choice, !last && { borderBottomWidth: 1, borderBottomColor: c.border }]}>
      <View style={styles.rowCopy}>
        <Text style={[styles.rowTitle, { color: c.text }]}>{label}</Text>
        <Text style={[styles.rowDetail, { color: c.muted }]}>{detail}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={detail}
        value={value}
        onValueChange={onValueChange}
        trackColor={{ true: accent }}
      />
    </View>
  );
}

const styles = {
  page: { gap: 18, paddingBottom: 18 },
  intro: { fontSize: 15, lineHeight: 22, opacity: 0.72, marginBottom: 2 },
  title: { fontSize: 25, fontWeight: '700' },
  back: { alignSelf: 'flex-start', paddingVertical: 2, paddingRight: 16 },
  pageDescription: { lineHeight: 21, marginTop: -8 },
  group: { gap: 7 },
  groupTitle: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, paddingHorizontal: 8 },
  groupContent: { borderRadius: 18, overflow: 'hidden', paddingHorizontal: 14 },
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 10 },
  rowCopy: { flex: 1, gap: 3 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowDetail: { fontSize: 12, lineHeight: 17 },
  rowValue: { fontSize: 13, marginLeft: 4 },
  icon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  iconText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  chevron: { fontSize: 23, paddingLeft: 2 },
  choice: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  swatch: { width: 20, height: 20, borderRadius: 10 },
  info: { paddingVertical: 15, gap: 5 },
  rateRow: { minHeight: 67, flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: 1 },
  rateHeading: { flex: 1, gap: 3 },
  rateInput: { width: 96, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 9, textAlign: 'right' },
  rateSave: { padding: 8 },
  action: { borderRadius: 14, padding: 13, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  footer: { fontSize: 12, opacity: 0.65, textAlign: 'center', lineHeight: 18, marginTop: 4 },
};
