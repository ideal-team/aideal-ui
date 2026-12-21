import { ConfigProvider, palettes, useConfig, tokenStyle } from '../src';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
function Probe() {
  const c = useConfig();
  return <span>{[c.locale, c.size, c.disabled, c.tokens.primary].join('/')}</span>;
}
test('nested configuration preserves explicit false, resets palette on mode change', () => {
  const view = render(
    <ConfigProvider size="small" disabled locale="en-US" tokens={{ primary: 'red' }}>
      <ConfigProvider disabled={false}>
        <Probe />
      </ConfigProvider>
      <ConfigProvider mode="dark">
        <Probe />
      </ConfigProvider>
    </ConfigProvider>,
  );
  expect(view.getByText('en-US/small/false/red')).toBeVisible();
  expect(view.getByText('en-US/small/true/' + palettes.dark.primary)).toBeVisible();
});
function lum(hex: string) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)!
    .map((x) => parseInt(x, 16) / 255)
    .map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
test('default CSS stays in sync with tokens', () => {
  const css = readFileSync('src/theme.css', 'utf8').replace(/\s/g, '');
  for (const [key, val] of Object.entries(tokenStyle(palettes.light)))
    expect(css).toContain(key + ':' + val + ';');
});
test.each(Object.values(palettes))('normal text contrast', (t) => {
  for (const [a, b] of [
    [t.text, t.surface],
    [t.muted, t.surface],
    [t.primary, t.surface],
    [t.danger, t.surface],
    [t.onPrimary, t.primary],
  ]) {
    const [x, y] = [lum(a), lum(b)].sort((a, b) => a - b);
    expect((y + 0.05) / (x + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
});
