import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = resolve(root, '.generated/Preview.tsx');
const imports = new Set(['react', 'aideal-ui', 'aideal-ui/style.css']);
const members = new Map([
  ['Form.Item', 'FormItem'],
  ['Form.List', 'FormList'],
  ['Checkbox.Group', 'CheckboxGroup'],
  ['Radio.Group', 'RadioGroup'],
  ['Input.TextArea', 'TextArea'],
  ['Typography.Link', 'Link'],
  ['Grid.Col', 'Col'],
  ['Grid.Row', 'Row'],
  ['DatePicker.RangePicker', 'RangePicker'],
  ['FloatButton.BackTop', 'BackTop'],
]);
const options = {
  strict: true,
  skipLibCheck: true,
  noEmit: true,
  types: [],
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2020,
  jsx: ts.JsxEmit.ReactJSX,
  paths: { 'aideal-ui': [resolve(root, 'dist/esm/index.d.ts')] },
};
ts.setLocalizedDiagnosticMessages(
  createRequire(import.meta.url)('typescript/lib/zh-cn/diagnosticMessages.generated.json'),
);

// Resolve the actual binding so a locally defined Select cannot pass as the imported one.
function usesComponent(tag, checker, component) {
  const parts = [];
  while (ts.isPropertyAccessExpression(tag)) {
    parts.unshift(tag.name.text);
    tag = tag.expression;
  }
  const binding = checker.getSymbolAtLocation(tag)?.declarations?.[0];
  if (!binding) return;
  const from = ts.findAncestor(binding, ts.isImportDeclaration);
  if (from?.moduleSpecifier.text !== 'aideal-ui' || from.importClause.isTypeOnly) return;
  if (ts.isImportSpecifier(binding) && !binding.isTypeOnly) {
    parts.unshift((binding.propertyName ?? binding.name).text);
  } else if (!ts.isNamespaceImport(binding)) return;
  return parts[0] === component || members.get(parts.join('.')) === component;
}

export function checkGenerated(text, component) {
  const blocks = [
    ...text.matchAll(/^```(?:tsx?|jsx?|typescript)?[ \t]*\r?\n([\s\S]*?)^```[ \t]*$/gim),
  ];
  const code = (blocks.length === 1 ? blocks[0][1] : text).trim();
  const fail = (msg) => ({ code, diagnostics: [msg] });
  if (!code || blocks.length > 1) return fail('请返回一段完整的 TSX 代码。');
  const source = ts.createSourceFile(file, code, options.target, true);
  const line = (position) =>
    '第 ' + (source.getLineAndCharacterOfPosition(position).line + 1) + ' 行';
  const directive = /@(?:ts-|jsx)|\/\/\/\s*<reference/i.exec(code);
  if (
    directive ||
    source.referencedFiles.length ||
    source.typeReferenceDirectives.length ||
    source.libReferenceDirectives.length
  )
    return fail(line(directive?.index ?? 0) + '，请移除编译器指令。');

  const tags = [];
  function inspect(node) {
    if (
      (node.moduleSpecifier && !imports.has(node.moduleSpecifier.text)) ||
      ts.isImportTypeNode(node) ||
      ts.isImportEqualsDeclaration(node) ||
      ts.isModuleDeclaration(node) ||
      (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          node.expression.text === 'require'))
    )
      return node;
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) tags.push(node.tagName);
    return ts.forEachChild(node, inspect);
  }
  const blocked = inspect(source);
  if (blocked)
    return fail(line(blocked.getStart()) + '，只允许静态导入 React、aideal-ui 和组件样式。');

  // Supply one virtual file. Only the trusted library declarations resolve transitive dependencies.
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile;
  host.getSourceFile = (path, ...args) => (path === file ? source : read(path, ...args));
  host.resolveModuleNameLiterals = (names, from) =>
    names.map(({ text }) =>
      from === file && !imports.has(text) && text !== 'react/jsx-runtime'
        ? { resolvedModule: undefined }
        : ts.resolveModuleName(text, from, options, host),
    );
  const program = ts.createProgram([file], options, host);
  const diagnostics = ts
    .getPreEmitDiagnostics(program, source)
    .slice(0, 4)
    .map((d) => {
      let message = d.messageText;
      while (message.next?.length) message = message.next[0];
      const detail = typeof message === 'string' ? message : message.messageText;
      return (
        line(d.start ?? 0) + ' TS' + d.code + ' ' + detail.replaceAll(root, '').slice(0, 180)
      );
    });
  if (
    !diagnostics.length &&
    !tags.some((tag) => usesComponent(tag, program.getTypeChecker(), component))
  )
    return fail('请从 aideal-ui 导入 ' + component + ' 并在 JSX 中使用它。');
  return { code, diagnostics };
}

if (!isMainThread && workerData?.kind === 'check-tsx') {
  parentPort.postMessage(checkGenerated(workerData.code, workerData.component));
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const valid = `import { Select as Pick } from 'aideal-ui';
export default () => <Pick aria-label="部门" value={0} options={[{label:'研发', value:0}]} />;`;
  const check = (text) => checkGenerated(text, 'Select').diagnostics;
  assert.deepEqual(checkGenerated('```tsx\n' + valid + '\n```', 'Select'), {
    code: valid,
    diagnostics: [],
  });
  assert.deepEqual(
    check(valid.replace('{ Select as Pick }', '* as UI').replace('<Pick', '<UI.Select')),
    [],
  );
  assert.match(check(valid.replace('value={0}', 'mode="multiple" value={0}'))[0], /第 2 行 TS/);
  assert.match(check(valid.slice(0, -3))[0], /第 2 行 TS/);
  assert.ok(check("import {Select} from 'aideal-ui'; export default () => <div/>;").length);
  assert.ok(check('const Select = () => null; export default () => <Select/>;').length);
  assert.ok(
    check(
      "import {Select} from 'aideal-ui'; export default function Demo(){const Select = () => null; return <Select/>}",
    ).length,
  );
  const member = "import { Input } from 'aideal-ui'; export default () => <Input.TextArea/>;";
  assert.deepEqual(checkGenerated(member, 'TextArea').diagnostics, []);
  assert.deepEqual(checkGenerated(member, 'Input').diagnostics, []);
  for (const prefix of [
    '// @ts-nocheck',
    '// @ts-ignore',
    '/// <reference path="local.ts"/>',
    "import './local';",
    "import('./local');",
  ]) {
    assert.ok(check(prefix + '\n' + valid).length);
  }
  console.log('TSX checks passed for generated examples, invalid props, imports and directives.');
}
