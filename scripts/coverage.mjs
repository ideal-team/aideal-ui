import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import ts from 'typescript';
import * as ui from 'aideal-ui';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const catalog = read('dist/components.json');
const reference = read('scripts/reference.json');
const components = catalog.exports.filter((x) => x.kind === 'component');
const byName = new Map(components.map((item) => [item.name, item]));
const slots = {
  FormItem: ['Form.Item'],
  FormList: ['Form.List'],
  CheckboxGroup: ['Checkbox.Group'],
  RadioGroup: ['Radio.Group'],
  RangePicker: ['DatePicker.RangePicker'],
  BackTop: ['FloatButton.BackTop'],
  TextArea: ['Input.TextArea'],
};
// Only imported components used as JSX tags count.
for (const item of components) {
  const file = ts.createSourceFile(
    item.name + '.tsx',
    item.example,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const imported = new Set(),
    tags = new Set();
  function visit(node) {
    if (ts.isImportDeclaration(node) && node.moduleSpecifier.text === 'aideal-ui') {
      const bindings = node.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const b of bindings.elements) imported.add(b.name.text);
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))
      tags.add(node.tagName.getText(file));
    ts.forEachChild(node, visit);
  }
  visit(file);
  const names = [item.name, ...(slots[item.name] ?? [])];
  assert(
    [...tags].some(
      (tag) =>
        imported.has(tag.split('.')[0]) &&
        names.some((n) => tag === n || tag.startsWith(n + '.')),
    ),
    'Missing real JSX usage for ' + item.name,
  );
}
const referenceKeys = reference.topics.filter((t) => t !== 'Util');
const missing = referenceKeys.filter((t) => !byName.has(t));
assert.deepEqual(missing, [], 'Missing catalog component');
const runtime = new Set(components.map((item) => ui[item.name]));
const summary = {
  reference,
  entryCount: components.length,
  directlyRenderable: [...runtime].filter(
    (v) =>
      typeof v === 'function' ||
      v?.$$typeof === Symbol.for('react.forward_ref') ||
      v?.$$typeof === Symbol.for('react.memo'),
  ).length,
  namesInCommon: referenceKeys.length - missing.length,
  missing,
  otherEntries: components
    .filter((item) => !referenceKeys.includes(item.name))
    .map((item) => item.name),
  topics: referenceKeys.map((name) => {
    const found = byName.get(name);
    return {
      name,
      source: found?.file,
      article: found?.article,
      related: found?.related,
      required: found?.props.map((g) => g.filter((f) => f.required).map((f) => f.name)),
    };
  }),
};
writeFileSync('dist/coverage.json', JSON.stringify(summary, null, 2) + '\n');
console.log(
  summary.entryCount +
    ' entries, ' +
    summary.directlyRenderable +
    ' unique renderable components; ' +
    summary.namesInCommon +
    '/' +
    referenceKeys.length +
    ' matching component topic names. This is not a compatibility score.',
);
