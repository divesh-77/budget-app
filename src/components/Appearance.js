import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import Animated from 'react-native-reanimated';
import {
  PressButton as Pressable,
  LedgerMotion,
  useColorTransition,
} from './AnimatedUI';
import { Picker } from './ColorPicker';
import { ACCENT_COLORS } from '../constants/preferences';
import { THEME_PRESETS } from '../theme/theme';
import {
  createCustomTheme,
  getContrastingTextColor,
  isHexColor,
  normalizeCustomTheme,
  validateCustomTheme,
} from '../utils/theme';

function Modes({ c, value, change, options }) {
  return (
    <View style={[styles.modePicker, { backgroundColor: c.soft }]}>
      {options.map((mode) => (
        <Pressable
          key={mode}
          accessibilityRole="radio"
          accessibilityState={{ checked: mode === value }}
          onPress={() => change(mode)}
          style={[
            styles.modeOption,
            { backgroundColor: mode === value ? c.card : c.soft },
          ]}
        >
          <Text
            style={{
              color: mode === value ? c.text : c.muted,
              fontWeight: '600',
            }}
          >
            {mode[0].toUpperCase() + mode.slice(1)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Action({ c, children, onPress, expanded, danger = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={{ minHeight: 44, justifyContent: 'center' }}
    >
      <Text style={{ color: danger ? c.negative : c.text, fontWeight: '600' }}>
        {children}
        {expanded === undefined ? '' : expanded ? '  ▴' : '  ▾'}
      </Text>
    </Pressable>
  );
}

function ColorEditor({ c, field, value, change, recent, remember }) {
  return (
    <>
      <View style={styles.row}>
        <View
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: c.border,
            backgroundColor: isHexColor(value) ? value : c.soft,
          }}
        />
        <Text style={{ color: c.muted }}>HEX</Text>
        <TextInput
          accessibilityLabel={field + ' HEX color'}
          autoCorrect={false}
          autoCapitalize="characters"
          maxLength={7}
          value={value}
          onChangeText={(v) =>
            change(v.toUpperCase().replace(/^([0-9A-F]{6})$/, '#$1'))
          }
          onEndEditing={() => {
            if (isHexColor(value)) remember(value);
          }}
          style={[
            styles.input,
            { flex: 1, color: c.text, backgroundColor: c.soft },
          ]}
        />
      </View>
      {!isHexColor(value) && (
        <Text style={{ color: c.negative }}>Use six digits, like #2875AB.</Text>
      )}
      <Picker {...{ c, field, value, change, recent, remember }} />
    </>
  );
}

function Editor({ c, preferences, update, record, close, accentOnly = false }) {
  const [name, rename] = useState(record?.name || 'My theme');
  const [draft, setDraft] = useState(
    () =>
      record?.palette ||
      ((preferences.themeId === 'custom' || !preferences.activeId) &&
        normalizeCustomTheme(preferences.customTheme)) ||
      createCustomTheme(preferences.themeId),
  );
  const [mode, setMode] = useState(c.dark ? 'dark' : 'light');
  const [field, select] = useState('accent');
  const [color, setColor] = useState(c.accent);
  const [recent, setRecent] = useState(preferences.recentColors || []);
  const palette = draft[mode];
  const value = accentOnly ? color : palette[field];
  const error = accentOnly
    ? !isHexColor(color)
      ? 'Enter a valid accent.'
      : ''
    : !name.trim()
      ? 'Enter a name.'
      : validateCustomTheme(draft).errors[0];
  function history(v) {
    return [v, ...recent.filter((x) => x !== v)].slice(0, 10);
  }
  function save() {
    if (error) return;
    const recentColors = history(value);
    if (accentOnly) update({ accentColor: color, recentColors });
    else {
      const id = record?.id || new Date().toISOString();
      const customTheme = normalizeCustomTheme(draft);
      update({
        recentColors,
        customTheme,
        activeId: id,
        themeId: 'custom',
        accentColor: null,
        savedThemes: [
          { id, name: name.trim(), palette: customTheme },
          ...(preferences.savedThemes || []).filter((t) => t.id !== id),
        ],
      });
    }
    close();
  }
  return (
    <LedgerMotion>
      <View style={[styles.panel, { backgroundColor: c.card }]}>
        {!accentOnly && (
          <>
            <TextInput
              accessibilityLabel="Theme name"
              style={[styles.input, { backgroundColor: c.soft, color: c.text }]}
              value={name}
              onChangeText={rename}
            />
            <Modes
              c={c}
              options={['light', 'dark']}
              value={mode}
              change={setMode}
            />
            <View style={styles.row}>
              {THEME_COLOR_FIELDS.map(([key, label]) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected: key === field }}
                  onPress={() => select(key)}
                  style={[
                    styles.row,
                    {
                      minHeight: 42,
                      paddingHorizontal: 9,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: key === field ? c.text : c.border,
                    },
                  ]}
                >
                  <View
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: 7,
                      backgroundColor: isHexColor(palette[key])
                        ? palette[key]
                        : c.soft,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  />
                  <Text style={{ color: c.text }}>{label}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <ThemePreview
          palette={accentOnly ? { ...c, accent: color } : palette}
          fallback={c}
        />
        <ColorEditor
          key={mode + field}
          c={c}
          field={field}
          value={value}
          recent={recent}
          remember={(v) => setRecent(history(v))}
          change={
            accentOnly
              ? setColor
              : (v) =>
                  setDraft((old) => ({
                    ...old,
                    [mode]: { ...old[mode], [field]: v },
                  }))
          }
        />
        {!!error && <Text style={{ color: c.negative }}>{error}</Text>}
        <Pressable
          accessibilityRole="button"
          disabled={!!error}
          onPress={save}
          style={[
            styles.modeOption,
            {
              flex: undefined,
              backgroundColor: c.accent,
              opacity: error ? 0.55 : 1,
            },
          ]}
        >
          <Text style={{ color: c.accentText, fontWeight: '700' }}>
            {accentOnly ? 'Apply accent' : 'Save and apply theme'}
          </Text>
        </Pressable>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Action c={c} onPress={close}>
            Cancel
          </Action>
          {!accentOnly && (
            <Action c={c} onPress={() => setDraft(createCustomTheme())}>
              Reset colors
            </Action>
          )}
        </View>
      </View>
    </LedgerMotion>
  );
}

export function Appearance({ c, preferences, update, confirmDelete }) {
  const [editor, open] = useState(null);
  const library = preferences.savedThemes || [];
  const [initialIndex] = useState(() =>
    Math.max(
      0,
      THEME_PRESETS.findIndex((t) => t.id === preferences.themeId),
    ),
  );
  const activeTheme = [...library, ...THEME_PRESETS].find(
    (t) =>
      t.id ===
      (preferences.themeId === 'custom'
        ? preferences.activeId
        : preferences.themeId),
  );
  const mode = c.dark ? 'dark' : 'light';
  const transition = useColorTransition();
  const close = () => open(null);
  const toggle = (id) => open(editor === id ? null : id);
  const props = { c, preferences, update, close };
  function apply(change) {
    close();
    update(change);
  }
  return (
    <>
      <Modes
        c={c}
        value={preferences.appearance}
        options={['system', 'light', 'dark']}
        change={(appearance) => update({ appearance })}
      />
      <Text style={[styles.rowTitle, { color: c.text }]}>
        Themes · {activeTheme?.name || 'Custom'}
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
        contentOffset={{ x: initialIndex * 154, y: 0 }}
        snapToInterval={154}
        decelerationRate="fast"
      >
        {THEME_PRESETS.map((theme) => (
          <ThemeChoice
            key={theme.id}
            theme={theme}
            palette={theme[mode]}
            selected={theme.id === preferences.themeId}
            c={c}
            onPress={() => apply({ themeId: theme.id, accentColor: null })}
          />
        ))}
      </ScrollView>
      {library.map((t) => (
        <LedgerMotion key={t.id}>
          <Animated.View
            style={[styles.panel, transition, { backgroundColor: c.card }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{
                selected:
                  preferences.themeId === 'custom' &&
                  preferences.activeId === t.id,
              }}
              onPress={() =>
                apply({
                  themeId: 'custom',
                  customTheme: t.palette,
                  activeId: t.id,
                  accentColor: null,
                })
              }
            >
              <Text
                style={[styles.rowTitle, { color: c.text, marginBottom: 8 }]}
              >
                {preferences.themeId === 'custom' &&
                preferences.activeId === t.id
                  ? '✓ '
                  : ''}
                {t.name}
              </Text>
              <ThemePreview palette={t.palette[mode]} fallback={c} />
            </Pressable>
            <View style={[styles.row, { justifyContent: 'space-between' }]}>
              <Action
                c={c}
                expanded={editor === t.id}
                onPress={() => toggle(t.id)}
              >
                Edit / rename
              </Action>
              <Action
                c={c}
                onPress={() =>
                  update({
                    savedThemes: [
                      ...library,
                      {
                        ...t,
                        id: new Date().toISOString(),
                        name: t.name + ' copy',
                      },
                    ],
                  })
                }
              >
                Duplicate
              </Action>
              <Action
                c={c}
                danger
                onPress={() =>
                  confirmDelete(() =>
                    apply({
                      savedThemes: library.filter((x) => x.id !== t.id),
                      ...(preferences.activeId === t.id && {
                        activeId: null,
                        customTheme: null,
                        themeId:
                          preferences.themeId === 'custom'
                            ? 'ocean'
                            : preferences.themeId,
                      }),
                    }),
                  )
                }
              >
                Delete
              </Action>
            </View>
            {editor === t.id && <Editor {...props} record={t} />}
          </Animated.View>
        </LedgerMotion>
      ))}
      <Animated.View
        style={[styles.panel, transition, { backgroundColor: c.card }]}
      >
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <Text style={[styles.rowTitle, { color: c.text }]}>Accent color</Text>
          <Action c={c} onPress={() => apply({ accentColor: null })}>
            {preferences.accentColor ? 'Theme default' : '✓ Theme default'}
          </Action>
        </View>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          {ACCENT_COLORS.map(({ name, value }) => (
            <Pressable
              key={value}
              accessibilityLabel={name}
              accessibilityRole="radio"
              accessibilityState={{
                checked: preferences.accentColor === value,
              }}
              onPress={() => apply({ accentColor: value })}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: value,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: getContrastingTextColor(value) }}>
                {preferences.accentColor === value ? '✓' : ''}
              </Text>
            </Pressable>
          ))}
        </View>
        <Action
          c={c}
          expanded={editor === 'accent'}
          onPress={() => toggle('accent')}
        >
          Custom color · {c.accent}
        </Action>
      </Animated.View>
      {editor === 'accent' && <Editor {...props} accentOnly />}
      <Animated.View
        style={[
          transition,
          { backgroundColor: c.card, padding: 12, borderRadius: 18 },
        ]}
      >
        <Action c={c} expanded={editor === 'new'} onPress={() => toggle('new')}>
          Advanced · Create a theme
        </Action>
      </Animated.View>
      {editor === 'new' && <Editor {...props} />}
    </>
  );
}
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

function ThemeChoice({ theme, palette, selected, onPress, c }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${theme.name} theme`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.themeChoice,
        {
          backgroundColor: c.card,
          borderColor: selected ? c.accent : c.border,
        },
      ]}
    >
      <View
        style={[
          styles.themePreview,
          { backgroundColor: palette.bg, borderColor: palette.border },
        ]}
      >
        <View style={[styles.previewPanel, { backgroundColor: palette.card }]}>
          <View
            style={[styles.previewMark, { backgroundColor: palette.accent }]}
          />
          <View
            style={[styles.previewLine, { backgroundColor: palette.soft }]}
          />
          <View
            style={[
              styles.previewLineShort,
              { backgroundColor: palette.border },
            ]}
          />
        </View>
      </View>
      <View style={styles.themeChoiceLabel}>
        <Text style={[styles.rowTitle, { color: c.text }]}>{theme.name}</Text>
        {selected && (
          <Text style={[styles.rowDetail, { color: c.accent }]}>✓</Text>
        )}
      </View>
    </Pressable>
  );
}

function ThemePreview({ palette, fallback }) {
  const transition = useColorTransition();
  const colors = Object.fromEntries(
    THEME_COLOR_FIELDS.map(([field]) => [
      field,
      isHexColor(palette?.[field]) ? palette[field] : fallback[field],
    ]),
  );
  return (
    <Animated.View
      style={[
        transition,
        styles.customPreview,
        { backgroundColor: colors.bg, borderColor: colors.border },
      ]}
    >
      <Animated.View
        style={[
          transition,
          styles.customPreviewCard,
          { backgroundColor: colors.card },
        ]}
      >
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>
          Your preview
        </Text>
        <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>
          Everyday spending
        </Text>
        <View
          style={[
            styles.row,
            {
              backgroundColor: colors.soft,
              borderRadius: 8,
              marginTop: 10,
              padding: 8,
            },
          ]}
        >
          <Text style={{ color: colors.positive }}>+ Income</Text>
          <Text style={{ color: colors.negative }}>− Expense</Text>
        </View>
        <Animated.View
          style={[
            transition,
            styles.customPreviewAction,
            { backgroundColor: colors.accent },
          ]}
        >
          <Text
            style={{
              color: getContrastingTextColor(colors.accent),
              fontWeight: '700',
            }}
          >
            Save
          </Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = {
  themeChoice: {
    width: 144,
    minHeight: 122,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 9,
    gap: 8,
  },
  themePreview: {
    height: 88,
    borderRadius: 11,
    borderWidth: 1,
    padding: 9,
    justifyContent: 'center',
  },
  previewPanel: {
    height: 56,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'center',
    gap: 5,
  },
  previewMark: { width: 19, height: 6, borderRadius: 4 },
  previewLine: { width: '78%', height: 5, borderRadius: 4 },
  previewLineShort: { width: '48%', height: 4, borderRadius: 4 },
  themeChoiceLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  modePicker: {
    flexDirection: 'row',
    gap: 8,
    padding: 5,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.04)',
  },
  modeOption: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customPreview: { borderRadius: 16, borderWidth: 1, padding: 12 },
  customPreviewCard: { borderRadius: 12, padding: 14, minHeight: 108 },
  customPreviewAction: {
    alignSelf: 'flex-start',
    borderRadius: 9,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginTop: 12,
  },

  rowTitle: { fontWeight: '600', fontSize: 15, flexShrink: 1 },
  rowDetail: { fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  panel: { padding: 14, borderRadius: 18, gap: 14 },
  input: { padding: 12, borderRadius: 12, fontSize: 16 },
};
