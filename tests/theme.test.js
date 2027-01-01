import {rgb,hsv} from '../src/utils/color.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { THEME_PRESETS } from '../src/theme/theme.js';
import { migratePreferences } from '../src/utils/preferences.js';
import {
  createCustomTheme,
  resolveTheme,
  validateCustomTheme,
  validateThemePalette,
} from '../src/utils/theme.js';

test('all built-in palettes meet the theme contrast requirements', () => {
  assert.equal(THEME_PRESETS.length, 14);
  for (const theme of THEME_PRESETS) {
    assert.equal(validateThemePalette(theme.light).valid, true, `${theme.name} light`);
    assert.equal(validateThemePalette(theme.dark).valid, true, `${theme.name} dark`);
  }
});

test('custom palettes are rejected when text contrast is insufficient', () => {
  const customTheme = createCustomTheme('ocean');
  customTheme.light.text = customTheme.light.bg;

  const validation = validateCustomTheme(customTheme);
  assert.equal(validation.valid, false);
  assert.match(validation.errors.join(' '), /Light: Text needs a contrast ratio/);
});

test('theme migration preserves valid custom colors and falls back from invalid themes', () => {
  const customTheme = createCustomTheme('rose');
  const migrated = migratePreferences({ themeId: 'custom', customTheme }, false, true);
  assert.equal(migrated.themeId, 'custom');
  assert.deepEqual(migrated.customTheme, customTheme);

  const invalidTheme = {
    ...customTheme,
    dark: { ...customTheme.dark, text: customTheme.dark.bg },
  };
  const invalid = migratePreferences({ themeId: 'custom', customTheme: invalidTheme }, false, true);
  assert.equal(invalid.themeId, 'ocean');
  assert.equal(invalid.customTheme, null);
});

test('theme resolution follows system appearance and the selected custom palette', () => {
  const forest = THEME_PRESETS.find(theme => theme.id === 'forest');
  const preferences = migratePreferences({
    themeId: 'forest',
    accentColor: null,
    appearance: 'system',
  }, false, true);
  assert.equal(resolveTheme(preferences, 'light').bg, forest.light.bg);
  assert.equal(resolveTheme(preferences, 'dark').bg, forest.dark.bg);
  assert.equal(resolveTheme(preferences, 'dark').accent, forest.dark.accent);
  const legacyAccent = migratePreferences({
    themeId: 'forest',
    accentColor: '#2E92E4',
    appearance: 'dark',
  }, false, true);
  assert.equal(resolveTheme(legacyAccent, 'light').accent, '#2E92E4');

  const customTheme = createCustomTheme('rose');
  const customPreferences = migratePreferences({
    themeId: 'custom',
    customTheme,
    appearance: 'dark',
  }, false, true);
  const resolved = resolveTheme(customPreferences, 'light');
  assert.equal(resolved.bg, customTheme.dark.bg);
  assert.equal(resolved.accent, customTheme.dark.accent);
});

test('multiple named palettes and recent colors survive reload',()=>{
 const savedThemes=['rose','ocean'].map(name=>({id:name,name,palette:createCustomTheme(name)}));
 const p=migratePreferences(JSON.parse(JSON.stringify({savedThemes,recentColors:['#123456']})));
 assert.deepEqual(p.savedThemes,savedThemes);
 assert.equal(p.recentColors[0],'#123456');
 assert.equal(resolveTheme({themeId:'amoled'},'dark').bg,'#000000');
});
test('picker round trip',()=>{for(const v of ['#00FF00','#0044AA','#000000','#FF0022'])assert.equal(rgb(hsv(v)),v)});

test('Classic starts new profiles with the original surfaces and respects saved themes',()=>{
 const p=migratePreferences(null);
 assert.equal(resolveTheme(p,'light').bg,'#F1F3F6');
 assert.equal(resolveTheme(p,'dark').card,'#1B1E2B');
 assert.equal(migratePreferences({themeId:'ocean'}).themeId,'ocean');
});

test('an accent override survives reload without modifying either saved palette', () => {
  const palette = createCustomTheme('forest');
  const settings = {
    themeId: 'custom', activeId: 'saved', customTheme: palette,
    savedThemes: [{ id: 'saved', name: 'Forest copy', palette }],
    appearance: 'system', accentColor: '#a12453',
  };
  const restored = migratePreferences(JSON.parse(JSON.stringify(settings)), false, true);
  for (const mode of ['light', 'dark']) {
    assert.equal(resolveTheme(restored, mode).accent, '#A12453');
    assert.equal(resolveTheme({ ...restored, accentColor: null }, mode).accent, palette[mode].accent);
  }
  assert.deepEqual(restored.savedThemes, settings.savedThemes);
  assert.equal(restored.activeId, 'saved');
});
