import { useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MotionModal as Modal, MotionPressable, Slide } from './AnimatedUI';

export function TransactionDetails({ accountName,hidden,transaction, c, money, onClose, onEdit, onDuplicate, onDelete }) {
  const [receiptOpen, setReceiptOpen] = useState(false);
  if (!transaction) return null;
  const date = new Date(transaction.date);

  return (
    <Modal visible presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={c.dark ? 'light' : 'dark'} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 }}>
          <MotionPressable accessibilityRole="button" hitSlop={10} onPress={onClose}>
            <Text style={{ color: c.accent, fontSize: 17 }}>Close</Text>
          </MotionPressable>
          <Text style={{ color: c.text, fontSize: 17, fontWeight: '700' }}>Transaction details</Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
          <Slide>
          <View style={{ backgroundColor: c.card, borderRadius: 20, padding: 18, gap: 12 }}>
            <Text style={{ color: transaction.type === 'income' ? c.positive : c.negative, fontSize: 30, fontWeight: '800' }}>
              {transaction.type === 'income' ? '+' : '-'} {money(transaction.amount)}
            </Text>
            <DetailRow label="Account" value={accountName} c={c}/>
            {!hidden && transaction.conversion && transaction.conversion.originalCurrency!=='LKR' &&
              <DetailRow label="Recorded at" value={transaction.conversion.originalCurrency+' '+Number(transaction.conversion.originalAmount.toFixed(4))+' × '+transaction.conversion.conversionRate+' LKR'} c={c}/>}
            <DetailRow label="Type" value={transaction.type === 'income' ? 'Income' : 'Expense'} c={c} />
            <DetailRow label="Category" value={transaction.category} c={c} />
            {transaction.merchant && <DetailRow label="Merchant" value={transaction.merchant} c={c} />}
            {transaction.paymentMethod && <DetailRow label="Payment method" value={transaction.paymentMethod} c={c} />}
            <DetailRow label="Date" value={date.toLocaleDateString()} c={c} />
            <DetailRow label="Time" value={date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} c={c} />
            <DetailRow label="Note" value={transaction.note || 'No note'} c={c} />
            {transaction.receipt?.uri && (
              <View style={{ gap: 8, marginTop: 4 }}>
                <Text style={{ color: c.text, opacity: 0.6, fontSize: 15 }}>Receipt</Text>
                <MotionPressable accessibilityRole="button" onPress={() => setReceiptOpen(true)}>
                  <Image
                    source={{ uri: transaction.receipt.uri }}
                    style={{ width: '100%', height: 180, borderRadius: 14, backgroundColor: c.bg }}
                    resizeMode="cover"
                  />
                </MotionPressable>
              </View>
            )}
          </View>
          <ActionButton label="Edit transaction" color={c.accent} c={c} onPress={onEdit} />
          <ActionButton label="Duplicate transaction" color={c.positive} c={c} onPress={onDuplicate} />
          <ActionButton label="Delete transaction" color={c.negative} c={c} onPress={onDelete} />
          </Slide>
        </ScrollView>
        {transaction.receipt?.uri && (
          <Modal visible={receiptOpen} presentationStyle="fullScreen" onRequestClose={() => setReceiptOpen(false)}>
            <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
                <MotionPressable accessibilityRole="button" onPress={() => setReceiptOpen(false)}>
                  <Text style={{ color: '#fff', fontSize: 17, fontWeight: '600' }}>Close</Text>
                </MotionPressable>
                <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>Receipt</Text>
                <View style={{ width: 44 }} />
              </View>
              <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 }}>
                <Image source={{ uri: transaction.receipt.uri }} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </View>
            </SafeAreaView>
          </Modal>
        )}
      </SafeAreaView>
    </Modal>
  );
}

function DetailRow({ label, value, c }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16 }}>
      <Text style={{ color: c.text, opacity: 0.6, fontSize: 15 }}>{label}</Text>
      <Text style={{ color: c.text, fontSize: 16, fontWeight: '600', flex: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}

function ActionButton({ label, color, c, onPress }) {
  return (
    <MotionPressable accessibilityRole="button" onPress={onPress} style={{ backgroundColor: c.card, borderRadius: 16, padding: 16 }}>
      <Text style={{ color, textAlign: 'center', fontWeight: '700', fontSize: 17 }}>{label}</Text>
    </MotionPressable>
  );
}
