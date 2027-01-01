import { PressButton as Pressable } from './AnimatedUI';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { isHexColor } from '../utils/theme';
import { hsv, rgb } from '../utils/color';

export function Picker({ field, value, c, change, recent, remember }) {
  const safe = isHexColor(value) ? value : c.accent;
  const [draft, set] = useState(() => hsv(safe));
  const channels = rgb(draft) === safe.toUpperCase() ? draft : hsv(safe);
  const [width, measure] = useState(1);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.text, fontWeight: '700' }}>
        Editing {field} · {safe}
      </Text>
      {['Hue', 'Saturation', 'Brightness'].map((label, i) => {
        const replace = (n) => channels.map((x, j) => (j === i ? n : x));
        const updateChannel = (fraction) => {
          const next = replace(Math.max(0, Math.min(1, fraction)));
          set(next);
          const hex = rgb(next);
          change(hex);
          return hex;
        };
        const update = (e) => updateChannel(e.nativeEvent.locationX / width);
        const max = i ? 100 : 360;
        return (
          <View key={label} style={{ gap: 4 }}>
            <Text style={{ color: c.muted }}>
              {label} · {Math.round(channels[i] * (i ? 100 : 360))}
              {i ? '%' : '°'}
            </Text>
            <View
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel={label}
              accessibilityValue={{ min: 0, max, now: Math.round(channels[i] * max) }}
              accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
              onAccessibilityAction={({ nativeEvent }) => {
                const step = nativeEvent.actionName === 'increment' ? 1 : -1;
                remember(updateChannel(channels[i] + step / max));
              }}
              onLayout={(e) => measure(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onResponderGrant={update}
              onResponderMove={update}
              onResponderRelease={(e) => remember(update(e))}
              style={{
                flexDirection: 'row',
                height: 34,
                overflow: 'hidden',
                borderRadius: 10,
              }}
            >
              {Array.from({ length: 48 }, (_, j) => (
                <View
                  key={j}
                  pointerEvents="none"
                  style={{
                    flex: 1,
                    backgroundColor: rgb(i ? replace(j / 47) : [j / 47, 1, 1]),
                  }}
                />
              ))}
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  height: 34,
                  width: 8,
                  borderWidth: 2,
                  borderColor: c.text,
                  backgroundColor: c.card,
                  left: channels[i] * (width - 8),
                }}
              />
            </View>
          </View>
        );
      })}
      {!!recent.length && <Text style={{ color: c.muted }}>Recent colors</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {recent.map((v) => (
          <Pressable
            key={v}
            accessibilityLabel={v}
            onPress={() => change(v)}
            style={{
              width: 34,
              height: 34,
              borderRadius: 17,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: v,
            }}
          />
        ))}
      </View>
    </View>
  );
}
