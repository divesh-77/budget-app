import {router} from 'expo-router';
import { useState } from 'react';
import { Alert, Image, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { AVATAR_COLORS, CURRENCY } from '../constants/budget';
import { CURRENCIES } from '../constants/preferences';
import { buildProfileChange } from '../utils/profile';
import { fromBaseCurrency } from '../utils/financial';
import { COLORS } from '../theme/theme';
import { MotionPressable } from './AnimatedUI';

export function Profile({ data, c, onSave, editing, home, preview }) {

  const [busy, setBusy] = useState(false);
  const current = {
    name: '', username: '', age: '', occupation: '', income: null, savings: null,
    salaryDate: null, currency: CURRENCY.code, color: 'Indigo', pictureUri: null, ...data.profile,
  };
  const preferences = data.preferences || {};
  const currency = CURRENCIES.find(item => item.code === preferences.defaultCurrency) || CURRENCIES[0];
  const [draft,setDraft]=useState(()=>({
          ...current,
          budget: String(Math.round(fromBaseCurrency(data.budget || 0, currency.code, preferences.exchangeRates) * 100) / 100 || ''),
          payday: String(data.payday || ''),
          income: current.income == null ? '' : String(Math.round(fromBaseCurrency(current.income, currency.code, preferences.exchangeRates) * 100) / 100),
          savings: current.savings == null ? '' : String(Math.round(fromBaseCurrency(current.savings, currency.code, preferences.exchangeRates) * 100) / 100),
          salaryDate: current.salaryDate == null ? '' : String(current.salaryDate),
  }));
  const accent = c.accent;
  const close = () => { if (!busy) router.back(); };
  const update = (key, value) => setDraft(old => ({ ...old, [key]: value }));

  async function submit() {
    if (busy) return;
    try {
      const change = buildProfileChange(draft, data);
      setBusy(true);
      await onSave(change);
      if(current.pictureUri && current.pictureUri!==draft.pictureUri){
        try {
          const file=new File(current.pictureUri);
          if(file.exists)file.delete();
        } catch(error){console.warn('Old avatar cleanup failed',error)}
      }
      router.back();
    } catch (error) {
      Alert.alert('Could not save profile', error.message);
    } finally {
      setBusy(false);
    }
  }

  function avatar(person, size) {
    const initials = (person.name.trim() || person.username.replace(/^@+/, '').trim())
      .split(/\s+/).slice(0, 2).map(word => Array.from(word)[0]).join('').toUpperCase();
    return (
      <View style={{
        width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: AVATAR_COLORS[person.color] || AVATAR_COLORS.Indigo,
      }}>
        {person.pictureUri ? (
          <Image source={{ uri: person.pictureUri }} style={{ width: size, height: size }} resizeMode="cover" />
        ) : initials ? (
          <Text numberOfLines={1} adjustsFontSizeToFit style={{
            color: 'white', fontWeight: '600', fontSize: size * 0.39,
          }}>{initials}</Text>
        ) : (
          <View style={{ alignItems: 'center', gap: size * 0.04 }}>
            <View style={{ width: size * 0.29, height: size * 0.29, borderRadius: size, backgroundColor: 'white' }} />
            <View style={{ width: size * 0.56, height: size * 0.25, borderTopLeftRadius: size, borderTopRightRadius: size, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: 'white' }} />
          </View>
        )}
      </View>
    );
  }

  async function choosePicture(camera) {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', camera
        ? 'Allow camera access to take a photo.'
        : 'Allow photo library access to choose a picture.');
      return;
    }
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.82 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.82 });
    if (result.canceled) return;
    try {
      const destination = new File(Paths.document, `profile-avatar-${Date.now()}.jpg`);

      await new File(result.assets[0].uri).copy(destination);
      update('pictureUri', destination.uri);
    } catch {
      Alert.alert('Could not save picture', 'Choose the photo again or try a different image.');
    }
  }

  function removePicture() {
    update('pictureUri', null);
  }

  function field(key, label, placeholder, keyboardType = 'default', maxLength = 40) {
    return (
      <View style={{ paddingVertical: 9 }}>
        <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={c.muted}
          value={draft[key]}
          onChangeText={value => update(key, value)}
          editable={!busy}
          autoCorrect={false}
          autoCapitalize={key === 'name' ? 'words' : 'none'}
          keyboardType={keyboardType}
          maxLength={maxLength}
          style={{ color: c.text, fontSize: 17, minHeight: 44, borderBottomWidth: 1, borderColor: c.soft }}
        />
      </View>
    );
  }

  if(home)return <MotionPressable accessibilityRole="button" accessibilityLabel="Preview profile" onPress={()=>router.push('/profile-preview')}>{avatar(current,44)}</MotionPressable>;
  if(preview)return <SafeAreaView style={{flex:1,backgroundColor:c.bg}}>
    <ScrollView contentContainerStyle={{padding:20,gap:22}}>
      <MotionPressable onPress={()=>router.back()}><Text style={{color:accent,fontSize:17}}>‹ Home</Text></MotionPressable>
      <View style={{alignItems:'center',gap:10}}>
        {avatar(current,92)}
        <Text style={{fontSize:24,fontWeight:'700',color:c.text}}>{current.name||'My profile'}</Text>
        {!!current.username&&<Text style={{color:c.muted,fontSize:16}}>@{current.username.replace(/^@+/,'')}</Text>}
      </View>
      {(!!current.occupation||!!current.age||!!data.payday)&&<View style={[profileStyles.card,{backgroundColor:c.card}]}>
        {[['Occupation',current.occupation],['Age',current.age],['Payday',data.payday?'Day '+data.payday:null]].filter(([,v])=>v).map(([key,v])=>
          <View key={key} style={profileStyles.row}><Text style={{color:c.muted}}>{key}</Text><Text style={{color:c.text,flexShrink:1}}>{v}</Text></View>)}
      </View>}
    </ScrollView>
  </SafeAreaView>;
  if(!editing)return <MotionPressable accessibilityRole="button" accessibilityLabel="Edit profile"
    onPress={()=>router.push('/settings/profile')} style={{backgroundColor:c.card,padding:20,borderRadius:24,flexDirection:'row',gap:16,alignItems:'center'}}>
    {avatar(current,66)}
    <View style={{flex:1,gap:5}}>
      <Text style={{fontSize:21,fontWeight:'700',color:c.text}}>{current.name||'My profile'}</Text>
      {!!(current.username||current.occupation)&&<Text style={{color:c.muted}}>{current.username?'@'+current.username:current.occupation}</Text>}
      <Text style={{color:c.accent,fontWeight:'600'}}>Edit profile  ›</Text>
    </View>
  </MotionPressable>;
  return (
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <StatusBar style={c.dark ? 'light' : 'dark'} />
            <View style={[profileStyles.row, profileStyles.padding]}>
              <MotionPressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={close}>
                <Text style={{ color: accent, fontSize: 17 }}>Cancel</Text>
              </MotionPressable>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>My profile</Text>
              <MotionPressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={submit}>
                <Text style={{ color: accent, fontSize: 17, fontWeight: '700' }}>{busy ? 'Saving…' : 'Save'}</Text>
              </MotionPressable>
            </View>
            <ScrollView
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 64 }}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                {avatar(draft, 88)}
                <View style={[profileStyles.wrap, { justifyContent: 'center' }]}>
                  <MotionPressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(false)} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Photo library</Text>
                  </MotionPressable>
                  <MotionPressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(true)} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Camera</Text>
                  </MotionPressable>
                  {draft.pictureUri && (
                    <MotionPressable accessibilityRole="button" disabled={busy} onPress={removePicture} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                      <Text style={{ color: COLORS.red, fontWeight: '600' }}>Remove</Text>
                    </MotionPressable>
                  )}
                </View>
                <View style={[profileStyles.wrap, { justifyContent: 'center' }]}>
                  {Object.entries(AVATAR_COLORS).map(([name, color]) => (
                    <MotionPressable
                      key={name}
                      accessibilityRole="button"
                      accessibilityLabel={name + ' avatar'}
                      accessibilityState={{ selected: draft.color === name }}
                      disabled={busy}
                      onPress={() => update('color', name)}
                      style={{ padding: 6 }}>
                      <View style={{ backgroundColor: color, width: 32, height: 32, borderRadius: 16, justifyContent: 'center' }}>
                        <Text style={{ color: 'white', textAlign: 'center', fontSize: 18 }}>{draft.color === name ? '✓' : ''}</Text>
                      </View>
                    </MotionPressable>
                  ))}
                </View>
              </View>
              <View style={[profileStyles.card, { backgroundColor: c.card }]}>
                {field('name', 'Display name', 'Your name')}
                {field('username', 'Username', 'Your username', 'default', 24)}
                {field('age', 'Age', 'Optional', 'number-pad', 3)}
                {field('occupation', 'Occupation', 'Optional')}
              </View>
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Monthly plan</Text>
              <View style={[profileStyles.card, { backgroundColor: c.card }]}>
                {field('budget', 'Monthly budget', 'No budget', 'decimal-pad', 16)}
                {field('income', 'Monthly income estimate', 'Optional', 'decimal-pad', 16)}
                {field('savings', 'Monthly savings target', 'Optional', 'decimal-pad', 16)}
                {field('payday', 'Payday', 'Day of month (1–31)', 'number-pad', 2)}
                {field('salaryDate', 'Salary date', 'Optional (1–31)', 'number-pad', 2)}
              </View>
              <View style={[profileStyles.card, { backgroundColor: c.card }]}>
                <Text style={{ color: c.text, fontSize: 15, fontWeight: '700' }}>Currency</Text>
                <Text style={{ color: c.text, fontSize: 17 }}>{currency.symbol} — {currency.name}</Text>
              </View>
              <Text style={{ color: c.text, opacity: 0.75, lineHeight: 20 }}>
                Budget and payday update Home. Income estimates do not create transactions. Clear a field to remove it.
              </Text>
            </ScrollView>
          </SafeAreaView>

  );
}

const profileStyles = {
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  padding: { paddingHorizontal: 20, paddingVertical: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18 },
  card: { borderRadius: 20, padding: 18, gap: 10 },
};
