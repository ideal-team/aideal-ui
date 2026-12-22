import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const { exports: entries } = JSON.parse(readFileSync('dist/components.json', 'utf8'));
const slider = entries.find((e) => e.name === 'Slider');
const rate = entries.find((e) => e.name === 'Rate');
assert.match(slider.description, /双滑块/);
assert.match(rate.description, /半星/);
const field = (list, key) => list.find((f) => f.name === key);
assert.equal(slider.props.length, 2);
const range = slider.props.find((list) => field(list, 'range')?.required);
const single = slider.props.find((list) => !field(list, 'range')?.required);
assert.equal(field(range, 'range').type, 'true');
assert.match(field(single, 'range').type, /false/);
for (const key of ['value', 'defaultValue', 'onChange', 'onChangeComplete']) {
  assert.match(field(range, key).type, /\[number, number\]/);
  assert.match(field(single, key).type, /\bnumber\b/);
  assert.doesNotMatch(field(single, key).type, /\[/);
}
assert.match(field(range, 'ariaLabelForHandle').type, /\[string, string\]/);
assert.match(field(rate.props[0], 'allowHalf').type, /boolean/);

const program = ts.createProgram(['scripts/fixtures/range.tsx'], {
  noEmit: true,
  strict: true,
  skipLibCheck: false,
  types: ['react'],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2020,
  jsx: ts.JsxEmit.ReactJSX,
  baseUrl: '.',
  paths: { 'aideal-ui': ['dist/esm/index.d.ts'] },
});
const errors = ts.getPreEmitDiagnostics(program);
assert.equal(
  errors.length,
  0,
  ts.formatDiagnostics(errors, {
    getCurrentDirectory: process.cwd,
    getCanonicalFileName: (name) => name,
    getNewLine: () => '\n',
  }),
);
console.log('Slider and Rate metadata, positive and negative consumer types passed');
