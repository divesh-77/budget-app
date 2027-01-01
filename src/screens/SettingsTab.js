import {Picker} from '../components/ColorPicker';
import {Profile} from '../components/Profile';
import {RateSource} from '../components/RateSource';
import {useBudgetData} from '../hooks/useBudgetData';
import {stale} from '../utils/rates';
import {initialAccounts} from "../utils/accounts";
import { useState } from 'react';
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useRouter,useLocalSearchParams } from 'expo-router';
import { CURRENCIES, ACCENT_COLORS, DEFAULT_PREFERENCES, LANDING_PAGES } from '../constants/preferences';
import { buildDefaultCategories } from '../storage/budgetStorage';
import { cancelAllNotifications } from '../services/notifications';
import { THEME_PRESETS } from '../theme/theme';
import {
  createCustomTheme,
  getContrastingTextColor,
  isHexColor,
  normalizeCustomTheme,
  validateCustomTheme,
  validateThemePalette,
} from '../utils/theme';

const PAGES = {
  themes: 'Themes',
  customTheme: 'Custom theme',
  appearance: 'Appearance',
  accent: 'Accent color',
  appIcon: 'App icon',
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

const THEME_COLOR_FIELDS = [
  ['bg', 'Background'],
  ['card', 'Card'],
  ['text', 'Primary text'],
  ['muted', 'Secondary text'],
  ['soft', 'Soft surface'],
  ['border', 'Border'],
  ['accent', 'Accent'],
  ['positive', 'Positive'],
  ['negative', 'Negative'],
];

export function SettingsTab({ page, data: sourceData, c: theme, text, open, confirmDelete, save, accent }) {
  const router = useRouter();
  const data = { ...sourceData, ...theme, accent };
  const preferences = data.preferences || DEFAULT_PREFERENCES;
  const {refresh,rateStatus}=useBudgetData();
  const exchangeRates = preferences.exchangeRates || { LKR: 1 };
  const [rateDrafts, setRateDrafts] = useState({});
  const {paletteId}=useLocalSearchParams();
  const library=preferences.savedThemes||[];
  const target=library.find(t=>t.id===paletteId);
  const [name,rename]=useState(target?.name||'My theme');
  const [advanced,toggle]=useState(false);
  const [fieldKey,selectField]=useState('accent');
  const [recent,remember]=useState(preferences.recentColors||[]);
  const [themeDraft, setThemeDraft] = useState(
    () => target?.palette || normalizeCustomTheme(preferences.customTheme) || createCustomTheme(preferences.themeId)
  );
  const [themeMode, setThemeMode] = useState(() => data.dark ? 'dark' : 'light');
  const [themeError, setThemeError] = useState('');
  const updatePreferences = change =>
    save(d=>({...d,preferences:{...d.preferences,...change}}));
  const selectedPreset = THEME_PRESETS.find(item => item.id === preferences.themeId);
  const selectedThemeName = preferences.themeId === 'custom' ? 'Custom' : selectedPreset?.name || 'Ocean';
  const selectedAccent = ACCENT_COLORS.find(color => color.value === preferences.accentColor)
    || { name: preferences.accentColor == null ? 'Theme default' : 'Custom' };
  const openPage = name => router.push(`/settings/${name}`);
  const setOption = (key, value) => {
    updatePreferences({ [key]: value });
    router.back();
  };
  const currentCurrency = CURRENCIES.find(currency => currency.code === preferences.defaultCurrency) || CURRENCIES[0];

  function selectTheme(themeId) {
    const preset = THEME_PRESETS.find(item => item.id === themeId);
    if (preset) updatePreferences({ themeId, accentColor: null });
  }

  function saveCustomTheme() {
    const validation = validateCustomTheme(themeDraft);
    if (!validation.valid) {
      setThemeError(validation.errors.join(' '));
      return;
    }
    const customTheme = normalizeCustomTheme(themeDraft);
    if (!customTheme) {
      setThemeError('Check the theme colors and try again.');
      return;
    }
    if(!name.trim())return setThemeError('Enter a name.');
    const id=target?.id||new Date().toISOString();
    const record={id,name:name.trim(),palette:customTheme};
    updatePreferences({
      savedThemes:[record,...library.filter(t=>t.id!==id)],activeId:id,
      recentColors:[...new Set([customTheme[themeMode][fieldKey],...recent])].slice(0,10),
      themeId: 'custom',
      customTheme,
      accentColor: null,
    });
    router.back();
  }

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
        {page === 'themes' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>
              Choose a palette that adapts to your System, Light, or Dark appearance.
            </Text>
            <Text style={[styles.groupTitle, { color: data.muted }]}>BUILT-IN THEMES</Text>
            <View style={styles.themeGrid}>
              {THEME_PRESETS.map(themeOption => (
                <ThemeChoice
                  key={themeOption.id}
                  theme={themeOption}
                  palette={themeOption[data.dark ? 'dark' : 'light']}
                  selected={preferences.themeId === themeOption.id}
                  onPress={() => selectTheme(themeOption.id)}
                  c={data}
                />
              ))}
            </View>
            {library.map(t=><View key={t.id} style={{backgroundColor:data.card,padding:16,borderRadius:18,gap:14}}>
              <Pressable onPress={()=>updatePreferences({themeId:'custom',customTheme:t.palette,activeId:t.id,accentColor:null})}>
                <Text style={[text,{fontWeight:'700'}]}>{preferences.themeId==='custom'&&preferences.activeId===t.id?'✓ ':''}{t.name}</Text>
                <ThemePreview palette={t.palette[data.dark?'dark':'light']} fallback={data}/>
              </Pressable>
              <View style={{flexDirection:'row',gap:14,flexWrap:'wrap'}}>
                <Pressable onPress={()=>router.push({pathname:'/settings/customTheme',params:{paletteId:t.id}})}><Text style={{color:accent}}>Edit / rename</Text></Pressable>
                <Pressable onPress={()=>updatePreferences({savedThemes:[...library,{...t,id:new Date().toISOString(),name:t.name+' copy'}]})}><Text style={{color:accent}}>Duplicate</Text></Pressable>
                <Pressable onPress={()=>confirmDelete(()=>updatePreferences({savedThemes:library.filter(x=>x.id!==t.id),...(preferences.activeId===t.id&&{activeId:null,customTheme:null,themeId:preferences.themeId==='custom'?'ocean':preferences.themeId})}))}><Text style={{color:data.negative}}>Delete</Text></Pressable>
              </View>
            </View>)}
            <SettingsGroup title="CUSTOM" c={data}>
              <SettingRow
                title="Create your own theme"
                detail="Edit colors for both light and dark appearance"
                value={preferences.themeId === 'custom' ? 'Selected' : 'Edit'}
                onPress={() => openPage('customTheme')}
                c={data}
                last
              />
            </SettingsGroup>
          </>
        )}
        {page === 'customTheme' && (
          <>
            <Text style={[text, styles.secondary, styles.pageDescription]}>
              Keep text readable in both appearances. Changes apply after you save.
            </Text>
            <View style={styles.modePicker}>
              {['light', 'dark'].map(mode => (
                <Pressable
                  key={mode}
                  accessibilityRole="button"
                  accessibilityState={{ selected: themeMode === mode }}
                  onPress={() => setThemeMode(mode)}
                  style={[
                    styles.modeOption,
                    { backgroundColor: themeMode === mode ? accent : data.card },
                  ]}>
                  <Text style={{
                    color: themeMode === mode ? data.accentText : data.text,
                    fontWeight: '600',
                    textTransform: 'capitalize',
                  }}>
                    {mode}
                  </Text>
                </Pressable>
              ))}
            </View>
            <TextInput accessibilityLabel="Theme name" value={name} onChangeText={rename} style={{color:data.text,backgroundColor:data.card,padding:14,borderRadius:14}}/>
            <View style={{flexDirection:'row',justifyContent:'space-between'}}>
              {['Basic','Advanced'].map((v,i)=><Pressable key={v} onPress={()=>{toggle(!!i);selectField('accent')}}><Text style={{fontWeight:'700',color:advanced===!!i?accent:data.muted}}>{v}</Text></Pressable>)}
              <Pressable onPress={()=>{setThemeDraft(createCustomTheme());setThemeError('')}}><Text style={{color:accent}}>Reset colors</Text></Pressable>
            </View>
            <ThemePreview palette={themeDraft[themeMode]} fallback={data} />
            <Picker key={themeMode+fieldKey} field={fieldKey} c={data} recent={recent} value={themeDraft[themeMode][fieldKey]}
              change={v=>{setThemeDraft({...themeDraft,[themeMode]:{...themeDraft[themeMode],[fieldKey]:v}});setThemeError('')}}
              remember={v=>remember(old=>[v,...old.filter(x=>x!==v)].slice(0,10))}/>
            <SettingsGroup title={`${themeMode.toUpperCase()} COLORS`} c={data}>
              {THEME_COLOR_FIELDS.filter(([k])=>advanced||k==="accent").map(([field, label], index) => {
                const value = themeDraft[themeMode][field] || '';
                return (
                  <View
                    key={field}
                    style={[
                      styles.colorInputRow,
                      index < THEME_COLOR_FIELDS.length - 1 && { borderBottomWidth: 1, borderBottomColor: data.border },
                    ]}>
                    <Pressable accessibilityLabel={"Pick "+label} onPress={()=>selectField(field)} style={[
                      styles.colorSwatch,
                      { backgroundColor: isHexColor(value) ? value : data.soft },
                    ]} />
                    <Text style={[styles.rowTitle, { color: data.text }]}>{label}</Text>
                    <TextInput
                      accessibilityLabel={`${themeMode} ${label} hex color`}
                      onFocus={()=>selectField(field)}
                      onEndEditing={()=>{if(isHexColor(value))remember(value)}}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      maxLength={7}
                      onChangeText={nextValue => {
                        setThemeDraft(current => ({
                          ...current,
                          [themeMode]: { ...current[themeMode], [field]: nextValue },
                        }));
                        setThemeError('');
                      }}
                      placeholder="#112233"
                      placeholderTextColor={data.muted}
                      style={[styles.colorInput, { backgroundColor: data.soft, color: data.text }]}
                      value={value}
                    />
                  </View>
                );
              })}
            </SettingsGroup>
            {!validateThemePalette(themeDraft[themeMode]).valid && (
              <Text style={[styles.validationText, { color: data.negative }]}>
                {validateThemePalette(themeDraft[themeMode]).errors[0]}
              </Text>
            )}
            {!!themeError && <Text style={[styles.validationText, { color: data.negative }]}>{themeError}</Text>}
            <Pressable
              accessibilityRole="button"
              onPress={saveCustomTheme}
              style={[styles.action, { backgroundColor: accent }]}>
              <Text style={[styles.actionText, { color: data.accentText }]}>Save custom theme</Text>
            </Pressable>
          </>
        )}
        {page === 'appearance' && (
          <SettingsGroup title="APPEARANCE" c={data}>
            <ChoiceRow label="System" detail="Match your device" selected={preferences.appearance === 'system'} onPress={() => setOption('appearance', 'system')} c={data} accent={accent} />
            <ChoiceRow label="Light" selected={preferences.appearance === 'light'} onPress={() => setOption('appearance', 'light')} c={data} accent={accent} />
            <ChoiceRow label="Dark" selected={preferences.appearance === 'dark'} onPress={() => setOption('appearance', 'dark')} c={data} accent={accent} last />
          </SettingsGroup>
        )}
        {page === 'accent' && (
          <SettingsGroup title="ACCENT COLOR" c={data}>
            <ChoiceRow
              label="Theme default"
              detail="Follow the selected palette"
              selected={preferences.accentColor == null}
              onPress={() => setOption('accentColor', null)}
              c={data}
              accent={accent}
            />
            {ACCENT_COLORS.map((color, index) => (
              <ChoiceRow
                key={color.value}
                label={color.name}
                selected={preferences.accentColor === color.value}
                onPress={() => setOption('accentColor', color.value)}
                c={data}
                accent={color.value}
                swatch={color.value}
                last={index === ACCENT_COLORS.length - 1}
              />
            ))}
          </SettingsGroup>
        )}
        {page === 'appIcon' && (
          <SettingsGroup title="APP ICON" c={data}>
            <View style={styles.info}>
              <Text style={[text, { fontSize: 16, fontWeight: '600' }]}>Default icon</Text>
              <Text style={[text, styles.secondary]}>Alternate app icons are not configured in this build.</Text>
            </View>
          </SettingsGroup>
        )}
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
        <SettingRow icon="◒" title="Theme" detail="Choose a built-in or custom palette" value={selectedThemeName} onPress={() => openPage('themes')} c={data} />
        <SettingRow icon="◐" title="Appearance" detail="System, light or dark" value={labelFor(preferences.appearance)} onPress={() => openPage('appearance')} c={data} />
        <SettingRow icon="●" title="Accent color" detail="Make the app feel like yours" value={selectedAccent?.name || 'Ocean'} onPress={() => openPage('accent')} c={data} />
        <SettingRow icon="▣" title="App icon" detail="Choose a home screen icon" value="Default" onPress={() => openPage('appIcon')} c={data} />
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

function ThemeChoice({ theme, palette, selected, onPress, c }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${theme.name} theme`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.themeChoice,
        { backgroundColor: c.card, borderColor: selected ? c.accent : c.border },
      ]}>
      <View style={[styles.themePreview, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        <View style={[styles.previewPanel, { backgroundColor: palette.card }]}>
          <View style={[styles.previewMark, { backgroundColor: palette.accent }]} />
          <View style={[styles.previewLine, { backgroundColor: palette.soft }]} />
          <View style={[styles.previewLineShort, { backgroundColor: palette.border }]} />
        </View>
      </View>
      <View style={styles.themeChoiceLabel}>
        <Text style={[styles.rowTitle, { color: c.text }]}>{theme.name}</Text>
        {selected && <Text style={[styles.rowDetail, { color: c.accent }]}>Selected</Text>}
      </View>
    </Pressable>
  );
}

function ThemePreview({ palette, fallback }) {
  const colors = Object.fromEntries(
    ['bg', 'card', 'text', 'muted', 'soft', 'border', 'accent'].map(field => [
      field,
      isHexColor(palette?.[field]) ? palette[field] : fallback[field],
    ])
  );
  return (
    <View style={[styles.customPreview, { backgroundColor: colors.bg, borderColor: colors.border }]}>
      <View style={[styles.customPreviewCard, { backgroundColor: colors.card }]}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>Your preview</Text>
        <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>Everyday spending</Text>
        <View style={[styles.customPreviewAction, { backgroundColor: colors.accent }]}>
          <Text style={{
            color: getContrastingTextColor(colors.accent),
            fontWeight: '700',
          }}>
            Save
          </Text>
        </View>
      </View>
    </View>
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
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  themeChoice: { width: '48%', minHeight: 150, borderRadius: 16, borderWidth: 1.5, padding: 9, gap: 8 },
  themePreview: { height: 88, borderRadius: 11, borderWidth: 1, padding: 9, justifyContent: 'center' },
  previewPanel: { height: 56, borderRadius: 8, padding: 8, justifyContent: 'center', gap: 5 },
  previewMark: { width: 19, height: 6, borderRadius: 4 },
  previewLine: { width: '78%', height: 5, borderRadius: 4 },
  previewLineShort: { width: '48%', height: 4, borderRadius: 4 },
  themeChoiceLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  modePicker: { flexDirection: 'row', gap: 8, padding: 5, borderRadius: 14, backgroundColor: 'rgba(0, 0, 0, 0.04)' },
  modeOption: { flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  customPreview: { borderRadius: 16, borderWidth: 1, padding: 12 },
  customPreviewCard: { borderRadius: 12, padding: 14, minHeight: 108 },
  customPreviewAction: { alignSelf: 'flex-start', borderRadius: 9, paddingHorizontal: 16, paddingVertical: 8, marginTop: 12 },
  colorInputRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10 },
  colorSwatch: { width: 22, height: 22, borderRadius: 11, borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.14)' },
  colorInput: { width: 92, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 8, textAlign: 'center', fontSize: 13 },
  validationText: { fontSize: 13, lineHeight: 19 },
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
