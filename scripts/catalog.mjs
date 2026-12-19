import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import ts from 'typescript';
const root = process.cwd();
const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const pkg = json('package.json');
const cfg = ts.parseJsonConfigFileContent(json('tsconfig.json'), ts.sys, root);
const program = ts.createProgram(cfg.fileNames, cfg.options);
const checker = program.getTypeChecker();
const entry = program.getSourceFile(path.resolve('src/index.ts'));
const symbols = checker.getExportsOfModule(checker.getSymbolAtLocation(entry));
const articles = fs
  .readdirSync('column')
  .filter((file) => /^\d+-.*\.md$/.test(file))
  .sort()
  .map((file) => {
    const text = fs.readFileSync('column/' + file, 'utf8').trim();
    const title = text.split('\n')[0].replace(/^# /, '');
    const demo = [...text.matchAll(/^```tsx\s*\n([\s\S]*?)^```/gm)]
      .map((m) => m[1])
      .find((s) => /export default/.test(s));
    return { file, title, demo, text };
  });
const descriptions = json('scripts/terms.json');
const extra = json('scripts/examples.json');

const primary = {
  Notification: 38,
  Result: 38,
  ResizeObserver: 40,
  Trigger: 37,
  Message: 38,
  Spin: 38,
  Popover: 37,
  CheckboxGroup: 6,
  RadioGroup: 7,
  Flex: 4,
  Grid: 4,
  Link: 39,
  CodeBlock: 43,
  Alert: 38,
  XScroll: 40,
};
const related = {
  Button: [83],
  Select: [76, 72],
  TreeSelect: [76, 72],
  AutoComplete: [72],
  Slider: [77],
  Rate: [77],
  Form: [10, 69],
  Upload: [78],
  Table: [22, 49, 85],
  VirtualList: [24, 79],
  Watermark: [75],
  QRCode: [75],
  ConfigProvider: [74],
  Layout: [73],
  Switch: [73],
  Modal: [65],
  List: [79],
  Input: [11],
  Listy: [23, 24],
};
const chapterByNumber = (number) => {
  const file = articles.find((a) => parseInt(a.file) === number)?.file;
  assert.ok(file, 'Missing linked chapter ' + number);
  return file;
};

const exports = [];
function describe(signature) {
  const element = signature.getParameters()[0];
  if (!element) return [[]];
  const props = checker.getTypeOfSymbolAtLocation(element, entry);
  // One signature can describe multiple mutually exclusive sets of props.
  return (props.isUnion() ? props.types : [props]).map(describeProps);
}
function describeProps(props) {
  const fields = checker.getPropertiesOfType(props);
  return fields
    .filter((field) => {
      const definitions = field.declarations ?? [];
      return (
        !definitions.length ||
        definitions.some((d) => !d.getSourceFile().fileName.includes('node_modules')) ||
        [
          'children',
          'value',
          'defaultValue',
          'type',
          'name',
          'href',
          'target',
          'onChange',
          'onClick',
          'id',
          'disabled',
          'placeholder',
          'checked',
          'required',
          'readOnly',
          'multiple',
          'autoFocus',
          'aria-label',
          'className',
          'style',
          'ref',
        ].includes(field.name)
      );
    })
    .map((field) => {
      const type = checker.getTypeOfSymbolAtLocation(field, entry);
      const label = checker.typeToString(
        type,
        entry,
        ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
      );
      return {
        name: field.name,
        required: !(field.flags & ts.SymbolFlags.Optional),
        type: label.replaceAll(root + '/', ''),
        description: ts.displayPartsToString(field.getDocumentationComment(checker)),
      };
    })
    .sort(
      (a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name, 'en'),
    );
}
for (const item of symbols) {
  const symbol = item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item;
  if (!(symbol.flags & ts.SymbolFlags.Value)) continue;
  const name = item.name;
  const source = symbol.valueDeclaration ?? symbol.declarations?.[0];
  if (!source) continue;
  const type = checker.getTypeOfSymbolAtLocation(symbol, entry);
  const calls = type.getCallSignatures();
  const signatures = calls.length ? calls : type.getConstructSignatures();
  const kind = /^use[A-Z]/.test(name)
    ? 'hook'
    : /^[A-Z]/.test(name) && !['FormStore'].includes(name)
      ? 'component'
      : 'utility';
  const pattern = new RegExp('\\b' + name + '\\b');
  const aliases = {
    FormItem: 'Form.Item',
    CheckboxGroup: 'Checkbox.Group',
    RadioGroup: 'Radio.Group',
  };
  const example =
    (primary[name]
      ? articles.find((a) => a.file === chapterByNumber(primary[name]))
      : undefined) ??
    articles.find((a) => aliases[name] && a.demo?.includes(aliases[name])) ??
    articles.find((a) => a.demo && pattern.test(a.demo)) ??
    articles.find((a) => pattern.test(a.title)) ??
    articles.find((a) => pattern.test(a.text));
  const snippet = extra[name]
    ? extra[name].includes('export default')
      ? extra[name]
      : 'import { ' +
        name +
        " } from 'aideal-ui';\nexport default function Demo(){return " +
        extra[name] +
        '}'
    : example?.demo && (pattern.test(example.demo) || aliases[name])
      ? example.demo
      : undefined;
  const file = path.relative(root, source.getSourceFile().fileName);
  const props = kind === 'component' ? signatures.flatMap(describe) : [];
  const members = type
    .getProperties()
    .filter((p) => /^[A-Z]|^use[A-Z]/.test(p.name))
    .map((p) => p.name);
  exports.push({
    name,
    kind,
    file,
    description: descriptions[name] ?? '',
    members,
    props,
    article: example?.file,
    related: (related[name] ?? []).map(chapterByNumber),

    example: snippet,
  });
}
exports.sort((a, b) => a.name.localeCompare(b.name, 'en'));
const runtime = await import('../dist/esm/index.js');
const { palettes } = runtime;
assert.deepEqual(exports.map((x) => x.name).sort(), Object.keys(runtime).sort());
const catalog = {
  palettes,
  name: pkg.name,
  version: pkg.version,
  style: 'aideal-ui/style.css',
  exports,
};
assert.equal(new Set(exports.map((x) => x.name)).size, exports.length);
const btn = exports.find((x) => x.name === 'Button');
assert.equal(btn.props.length, 2);
assert.ok(btn.props.some((list) => list.some((p) => p.name === 'href' && p.required)));
assert.ok(exports.find((x) => x.name === 'Form').members.includes('Item'));
for (const [name, discriminant] of [
  ['Select', 'mode'],
  ['TreeSelect', 'multiple'],
]) {
  const entry = exports.find((item) => item.name === name);
  assert.equal(entry.props.length, 2, name + ' single and multiple');
  const multi = entry.props.find((fields) =>
    fields.some((f) => f.name === discriminant && f.required),
  );
  assert(
    multi?.some((f) => f.name === 'value' && f.type.includes('[]')),
    name + ' array value',
  );
}
for (const key of [...Object.keys(related)])
  assert(
    exports.some((e) => e.name === key),
    'Unknown component ' + key,
  );
const str = JSON.stringify(catalog, null, 2);
assert.ok(!str.includes(root), 'local path leaked into metadata');
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/components.json', str + '\n');
const summary = [
  '# AiDeal UI ' + pkg.version,
  '',
  '> React 19.3.1 · import "aideal-ui/style.css"',
  '',
  ...exports.map((e) => '- ' + e.name + ' (' + e.kind + ') ' + e.description + ' — ' + e.file),
];
fs.writeFileSync('dist/llms.txt', summary.join('\n') + '\n');
fs.writeFileSync(
  'dist/llms-full.txt',
  [...summary, ...articles.map((x) => x.text)].join('\n\n') + '\n',
);
console.log(
  'Catalog:',
  exports.length,
  'runtime exports,',
  exports.filter((e) => e.kind === 'component').length,
  'component entries',
);
