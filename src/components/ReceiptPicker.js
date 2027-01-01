import { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { MotionModal as Modal, MotionPressable } from './AnimatedUI';
import { saveReceiptImage } from '../utils/receipts';

export function ReceiptPicker({ receipt, onChange, c, disabled = false }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const pickImage = async (source) => {
    if (busy || disabled) return;
    setBusy(true);
    try {
      const perm = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission required',
          source === 'camera'
            ? 'Camera access is needed to take a receipt photo.'
            : 'Photo library access is needed to attach a receipt.',
        );
        return;
      }
      const options = {
        mediaTypes: ['images'],
        quality: 0.7,
        allowsEditing: false,
      };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
      if (result.canceled || !result.assets?.[0]?.uri) return;
      const asset = result.assets[0];
      const saved = await saveReceiptImage(asset.uri, {
        width: asset.width,
        height: asset.height,
        mimeType: asset.mimeType,
      });
      onChange(saved);
    } catch {
      Alert.alert('Receipt error', 'Could not attach the selected receipt image.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 10 }}>
      <Text style={{ color: c.text, opacity: 0.7, fontSize: 13, fontWeight: '600' }}>Receipt attachment</Text>
      {receipt?.uri ? (
        <View style={{ backgroundColor: c.bg, borderRadius: 14, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <MotionPressable accessibilityRole="button" onPress={() => setPreviewOpen(true)}>
            <Image
              source={{ uri: receipt.uri }}
              style={{ width: 56, height: 56, borderRadius: 10, backgroundColor: c.card }}
              resizeMode="cover"
            />
          </MotionPressable>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ color: c.text, fontSize: 14, fontWeight: '600' }}>Receipt attached</Text>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              <MotionPressable accessibilityRole="button" onPress={() => setPreviewOpen(true)}>
                <Text style={{ color: c.accent, fontSize: 13, fontWeight: '600' }}>View</Text>
              </MotionPressable>
              <MotionPressable accessibilityRole="button" disabled={busy || disabled} onPress={() => pickImage('library')}>
                <Text style={{ color: c.accent, fontSize: 13, fontWeight: '600' }}>Replace</Text>
              </MotionPressable>
              <MotionPressable accessibilityRole="button" disabled={busy || disabled} onPress={() => onChange(null)}>
                <Text style={{ color: c.negative, fontSize: 13, fontWeight: '600' }}>Remove</Text>
              </MotionPressable>
            </View>
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <MotionPressable
            accessibilityRole="button"
            disabled={busy || disabled}
            onPress={() => pickImage('camera')}
            style={{ flex: 1, backgroundColor: c.bg, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }}
          >
            <Text style={{ color: c.accent, fontSize: 14, fontWeight: '600' }}>Take photo</Text>
          </MotionPressable>
          <MotionPressable
            accessibilityRole="button"
            disabled={busy || disabled}
            onPress={() => pickImage('library')}
            style={{ flex: 1, backgroundColor: c.bg, borderRadius: 12, paddingVertical: 11, alignItems: 'center' }}
          >
            <Text style={{ color: c.accent, fontSize: 14, fontWeight: '600' }}>Choose photo</Text>
          </MotionPressable>
        </View>
      )}

      {receipt?.uri && (
        <Modal visible={previewOpen} presentationStyle="fullScreen" onRequestClose={() => setPreviewOpen(false)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
              <MotionPressable accessibilityRole="button" onPress={() => setPreviewOpen(false)}>
                <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>Close</Text>
              </MotionPressable>
              <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Receipt</Text>
              <View style={{ width: 44 }} />
            </View>
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
              <Image
                source={{ uri: receipt.uri }}
                style={{ width: '100%', height: '100%' }}
                resizeMode="contain"
              />
            </View>
          </SafeAreaView>
        </Modal>
      )}
    </View>
  );
}
