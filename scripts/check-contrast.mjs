import assert from 'node:assert/strict';
import { palettes } from 'aideal-ui';
import { contrast, requireContrast } from './contrast.mjs';

assert.equal(contrast('#ffffff', 'rgb(0, 0, 0)'), 21);
assert.equal(contrast('#2457df', '#2457df'), 1);
assert.throws(() => contrast('rgba(0, 0, 0, 0.5)', '#ffffff'));
assert.throws(() => contrast('rgb(256, 0, 0)', '#000000'));
assert.throws(() =>
  requireContrast('dark danger on white', palettes.dark.danger, palettes.light.surface),
);
assert.throws(() => requireContrast('inherited dark label', palettes.dark.onPrimary, '#2457df'));
for (const [mode, t] of Object.entries(palettes)) {
  for (const [ink, paper, min] of [
    ['text', 'surface', 4.5],
    ['muted', 'surface', 4.5],
    ['danger', 'surface', 4.5],
    ['primary', 'surface', 4.5],
    ['onPrimary', 'primary', 4.5],
    ['border', 'surface', 3],
  ]) {
    const ratio = requireContrast(mode + ' ' + ink, t[ink], t[paper], min);
    console.log(mode, ink, '/', paper, ratio.toFixed(2));
  }
}
