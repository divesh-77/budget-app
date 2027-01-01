import { THEME_PRESETS } from '../theme/theme.js';

export const THEME_COLOR_FIELDS = ['bg', 'card', 'text', 'muted', 'soft', 'border', 'accent', 'positive', 'negative'];

export function isHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function linearize(channel) {
  const normalized = channel / 255;
  return normalized <= 0.04045
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(color) {
  if (!isHexColor(color)) return null;
  const red = linearize(parseInt(color.slice(1, 3), 16));
  const green = linearize(parseInt(color.slice(3, 5), 16));
  const blue = linearize(parseInt(color.slice(5, 7), 16));
  return (0.2126 * red) + (0.7152 * green) + (0.0722 * blue);
}

export function contrastRatio(firstColor, secondColor) {
  const first = luminance(firstColor);
  const second = luminance(secondColor);
  if (first === null || second === null) return 0;
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getContrastingTextColor(backgroundColor) {
  const whiteContrast = contrastRatio(backgroundColor, '#FFFFFF');
  const darkContrast = contrastRatio(backgroundColor, '#111827');
  return whiteContrast >= darkContrast ? '#FFFFFF' : '#111827';
}

export function validateThemePalette(palette) {
  const errors = [];
  if (!palette || typeof palette !== 'object') {
    return { valid: false, errors: ['Theme colors are missing.'] };
  }

  THEME_COLOR_FIELDS.forEach(field => {
    if (!isHexColor(palette[field])) errors.push(`${field} must be a 6-digit hex color.`);
  });
  if (errors.length > 0) return { valid: false, errors };

  if (contrastRatio(palette.text, palette.bg) < 4.5) {
    errors.push('Text needs a contrast ratio of at least 4.5 against the background.');
  }
  if (contrastRatio(palette.text, palette.card) < 4.5) {
    errors.push('Text needs a contrast ratio of at least 4.5 against cards.');
  }
  if (contrastRatio(palette.muted, palette.bg) < 4.5) {
    errors.push('Secondary text needs a contrast ratio of at least 4.5 against the background.');
  }
  if (contrastRatio(palette.muted, palette.card) < 4.5) {
    errors.push('Secondary text needs a contrast ratio of at least 4.5 against cards.');
  }
  [['accent', 'Accent'], ['positive', 'Positive'], ['negative', 'Negative']].forEach(([field, label]) => {
    if (contrastRatio(palette[field], palette.bg) < 4.5) {
      errors.push(`${label} color needs a contrast ratio of at least 4.5 against the background.`);
    }
    if (contrastRatio(palette[field], palette.card) < 4.5) {
      errors.push(`${label} color needs a contrast ratio of at least 4.5 against cards.`);
    }
  });
  if (Math.max(
    contrastRatio(palette.accent, '#FFFFFF'),
    contrastRatio(palette.accent, '#111827')
  ) < 4.5) {
    errors.push('Accent color needs enough contrast for text on buttons.');
  }

  return { valid: errors.length === 0, errors };
}

export function validateCustomTheme(customTheme) {
  if (!customTheme || typeof customTheme !== 'object') {
    return { valid: false, errors: ['Theme colors are missing.'] };
  }

  const errors = [];
  ['light', 'dark'].forEach(mode => {
    const result = validateThemePalette(customTheme[mode]);
    errors.push(...result.errors.map(error => `${mode === 'light' ? 'Light' : 'Dark'}: ${error}`));
  });
  return { valid: errors.length === 0, errors };
}

export function normalizeCustomTheme(customTheme) {
  if (!customTheme || typeof customTheme !== 'object') return null;

  const normalized = {};
  ['light', 'dark'].forEach(mode => {
    const palette = customTheme[mode];
    if (!palette || typeof palette !== 'object') return;
    normalized[mode] = Object.fromEntries(
      THEME_COLOR_FIELDS.map(field => [
        field,
        isHexColor(palette[field]) ? palette[field].toUpperCase() : palette[field],
      ])
    );
  });
  return validateCustomTheme(normalized).valid ? normalized : null;
}

export function createCustomTheme(themeId = 'ocean') {
  const preset = THEME_PRESETS.find(theme => theme.id === themeId) || THEME_PRESETS[0];
  return {
    light: { ...preset.light },
    dark: { ...preset.dark },
  };
}

export function resolveTheme(preferences = {}, systemColorScheme = 'light') {
  const customTheme = normalizeCustomTheme(preferences.customTheme);
  const themeId = preferences.themeId === 'custom' && customTheme
    ? 'custom'
    : preferences.themeId;
  const preset = THEME_PRESETS.find(theme => theme.id === themeId) || THEME_PRESETS[0];
  const appearance = preferences.appearance || 'system';
  const dark = appearance === 'dark' || (appearance === 'system' && systemColorScheme === 'dark');
  const palette = themeId === 'custom' && customTheme
    ? customTheme[dark ? 'dark' : 'light']
    : preset[dark ? 'dark' : 'light'];
  const accent = isHexColor(preferences.accentColor)
    ? preferences.accentColor.toUpperCase()
    : palette.accent;

  return {
    ...palette,
    dark,
    accent,
    accentText: getContrastingTextColor(accent),
  };
}
