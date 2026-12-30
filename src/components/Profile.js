import { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { File, Paths } from 'expo-file-system';
import { AVATAR_COLORS, CURRENCIES } from '../constants/budget';
import { buildProfileChange } from '../utils/profile';
import { COLORS } from '../theme/theme';

export function Profile({ data, c, onSave }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const current = {
    name: '', username: '', age: '', occupation: '', income: null, savings: null,
    salaryDate: null, currency: 'INR', color: 'Indigo', pictureUri: null, ...data.profile,
  };
  const accent = data.dark ? '#72B9FF' : '#0066C9';
  const close = () => { if (!busy) setDraft(null); };
  const update = (key, value) => setDraft(old => ({ ...old, [key]: value }));

  async function submit() {
    if (busy) return;
    try {
      const change = buildProfileChange(draft, data);
      setBusy(true);
      await onSave(change);
      setDraft(null);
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
      const destination = new File(Paths.document, 'profile-avatar.jpg');
      if (destination.exists) destination.delete();
      await new File(result.assets[0].uri).copy(destination);
      update('pictureUri', destination.uri);
    } catch {
      Alert.alert('Could not save picture', 'Choose the photo again or try a different image.');
    }
  }

  function removePicture() {
    if (draft.pictureUri) {
      try {
        const file = new File(draft.pictureUri);
        if (file.exists) file.delete();
      } catch {}
    }
    update('pictureUri', null);
  }

  function field(key, label, placeholder, keyboardType = 'default', maxLength = 40) {
    return (
      <View style={{ paddingVertical: 9 }}>
        <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          placeholder={placeholder}
          placeholderTextColor={c.text + '99'}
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

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Edit profile"
        onPress={() => setDraft({
          ...current,
          budget: String(data.budget || ''),
          payday: String(data.payday || ''),
          income: current.income == null ? '' : String(current.income),
          savings: current.savings == null ? '' : String(current.savings),
          salaryDate: current.salaryDate == null ? '' : String(current.salaryDate),
        })}>
        {avatar(current, 44)}
      </Pressable>
      {draft && (
        <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
          <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
            <View style={[profileStyles.row, profileStyles.padding]}>
              <Pressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={close}>
                <Text style={{ color: accent, fontSize: 17 }}>Cancel</Text>
              </Pressable>
              <Text style={{ color: c.text, fontSize: 17, fontWeight: '600' }}>My profile</Text>
              <Pressable accessibilityRole="button" disabled={busy} hitSlop={10} onPress={submit}>
                <Text style={{ color: accent, fontSize: 17, fontWeight: '700' }}>{busy ? 'Saving…' : 'Save'}</Text>
              </Pressable>
            </View>
            <ScrollView
              automaticallyAdjustKeyboardInsets
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: 64 }}>
              <View style={{ alignItems: 'center', gap: 8 }}>
                {avatar(draft, 88)}
                <View style={[profileStyles.wrap, { justifyContent: 'center' }]}>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(false)} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Photo library</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" disabled={busy} onPress={() => choosePicture(true)} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                    <Text style={{ color: c.text, fontWeight: '600' }}>Camera</Text>
                  </Pressable>
                  {draft.pictureUri && (
                    <Pressable accessibilityRole="button" disabled={busy} onPress={removePicture} style={[profileStyles.chip, { backgroundColor: c.soft }]}>
                      <Text style={{ color: COLORS.red, fontWeight: '600' }}>Remove</Text>
                    </Pressable>
                  )}
                </View>
                <View style={[profileStyles.wrap, { justifyContent: 'center' }]}>
                  {Object.entries(AVATAR_COLORS).map(([name, color]) => (
                    <Pressable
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
                    </Pressable>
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
              <Text style={{ color: c.text, fontSize: 20, fontWeight: '700' }}>Currency</Text>
              <View style={[profileStyles.card, { backgroundColor: c.card }]}>
                <View style={profileStyles.wrap}>
                  {Object.entries(CURRENCIES).map(([code, item]) => (
                    <Pressable
                      key={code}
                      accessibilityRole="button"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected: draft.currency === code }}
                      disabled={busy}
                      onPress={() => update('currency', code)}
                      style={[profileStyles.chip, { backgroundColor: draft.currency === code ? COLORS.blue : c.soft }]}>
                      <Text style={{ color: draft.currency === code ? '#fff' : c.text, fontWeight: '700' }}>{code} · {item.symbol}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Text style={{ color: c.text, opacity: 0.75, lineHeight: 20 }}>
                Budget and payday update Home. Income estimates do not create transactions. Changing currency only changes display; existing amounts are not converted. Clear a field to remove it.
              </Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

const profileStyles = {
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  padding: { paddingHorizontal: 20, paddingVertical: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 14, paddingVertical: 11, paddingHorizontal: 18 },
  card: { borderRadius: 20, padding: 18, gap: 10 },
};
