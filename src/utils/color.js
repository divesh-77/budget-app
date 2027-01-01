export function rgb([h, s, v]) {
  const channel = (n) => {
    const k = (n + h * 6) % 6;
    return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))))
      .toString(16)
      .padStart(2, '0');
  };
  return ('#' + [5, 3, 1].map(channel).join('')).toUpperCase();
}
export function hsv(hex) {
  const [r, g, b] = [1, 3, 5].map(
    (i) => parseInt(hex.slice(i, i + 2), 16) / 255,
  );
  const v = Math.max(r, g, b),
    d = v - Math.min(r, g, b);
  const h = !d
    ? 0
    : v === r
      ? (g - b) / d
      : v === g
        ? 2 + (b - r) / d
        : 4 + (r - g) / d;
  return [((h + 6) % 6) / 6, v ? d / v : 0, v];
}
