import { Text, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { ReduceMotion } from 'react-native-reanimated';
import { LedgerMotion, PressButton } from './AnimatedUI';
import { useReduceMotion } from './MotionPreferences';
import { getContrastingTextColor } from '../utils/theme';
import { formatColomboTime } from '../utils/financial';

export function HistoryRow({
  item,
  first,
  last,
  c,
  money,
  account,
  icon,
  compact,
  open,
  edit,
  duplicate,
  remove,
}) {
  const reduced = useReduceMotion();
  const income = item.type === 'income';
  const actions = [
    ['Edit', edit, c.accent],
    ['Duplicate', duplicate, c.soft],
    ['Delete', remove, c.negative],
  ];
  const amount = money(item.amount);
  const title = item.merchant || item.note || item.category;
  const detail = [
    account,
    item.merchant || item.note ? item.category : null,
    formatColomboTime(item.date),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <LedgerMotion
      style={{
        overflow: 'hidden',
        borderTopLeftRadius: first ? 17 : 0,
        borderTopRightRadius: first ? 17 : 0,
        borderBottomLeftRadius: last ? 17 : 0,
        borderBottomRightRadius: last ? 17 : 0,
      }}
    >
      <Swipeable
        overshootRight={false}
        rightThreshold={55}
        animationOptions={{
          reduceMotion: reduced ? ReduceMotion.Always : ReduceMotion.System,
        }}
        renderRightActions={(_progress, _translation, swipe) => (
          <View style={{ flexDirection: 'row' }}>
            {actions.map(([label, action, color]) => (
              <PressButton
                key={label}
                accessibilityRole="button"
                onPress={() => {
                  swipe.close();
                  action(item);
                }}
                style={{
                  backgroundColor: color,
                  justifyContent: 'center',
                  paddingHorizontal: 12,
                }}
              >
                <Text
                  style={{
                    color: getContrastingTextColor(color),
                    fontWeight: '600',
                  }}
                >
                  {label}
                </Text>
              </PressButton>
            ))}
          </View>
        )}
      >
        <PressButton
          accessibilityRole="button"
          accessibilityHint="Open details and transaction actions"
          accessibilityActions={actions.map(([label]) => ({
            label,
            name: label,
          }))}
          onAccessibilityAction={(event) =>
            actions.find(
              ([label]) => label === event.nativeEvent.actionName,
            )?.[1](item)
          }
          onPress={() => open(item)}
          onLongPress={() => open(item)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: c.card,
            paddingHorizontal: 12,
          }}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 13,
              backgroundColor: c.soft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 18, color: c.text }}>
              {income ? '↙' : icon || '🏷️'}
            </Text>
          </View>
          <View
            style={{
              flex: 1,
              paddingVertical: compact ? 9 : 13,
              borderBottomColor: c.border,
              borderBottomWidth: last ? 0 : 0.5,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                numberOfLines={1}
                style={{ color: c.text, fontWeight: '600', fontSize: 15 }}
              >
                {title}
              </Text>
              <Text
                numberOfLines={compact ? 1 : 2}
                style={{ color: c.muted, fontSize: 12 }}
              >
                {detail}
              </Text>
            </View>
            <Text
              style={{
                color: income ? c.positive : c.negative,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                textAlign: 'right',
                maxWidth: '47%',
              }}
            >
              {income ? '+' : '−'} {amount}
            </Text>
          </View>
        </PressButton>
      </Swipeable>
    </LedgerMotion>
  );
}
