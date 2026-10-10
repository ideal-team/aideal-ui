import { strict as assert } from 'node:assert';

// Only opaque sRGB samples. Resolve tokens, backgrounds and alpha compositing before calling.
export function luminance(color) {
  const values = /^#[a-f0-9]{6}$/i.test(color)
    ? color
        .slice(1)
        .match(/../g)
        .map((v) => parseInt(v, 16))
    : /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/.exec(color)?.slice(1).map(Number);
  assert(
    values?.length === 3 && values.every((n) => n >= 0 && n <= 255),
    'Expected an opaque sRGB sample, got ' + color,
  );
  const [r, g, b] = values
    .map((n) => n / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function requireContrast(label, fg, bg, minimum = 4.5) {
  const ratio = contrast(fg, bg);
  assert(
    ratio >= minimum,
    label + ' ' + fg + ' on ' + bg + ' = ' + ratio.toFixed(3) + ' < ' + minimum,
  );
  return ratio;
}
