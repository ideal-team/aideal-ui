import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainThread, parentPort, workerData } from 'node:worker_threads';
import ts from 'typescript';
import { members } from './component-members.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const file = resolve(root, '.generated/Preview.tsx');
const imports = new Set(['react', 'aideal-ui', 'aideal-ui/style.css']);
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

// React 19's FC and memo signatures can hide the async modifier of the render function.
function unwrap(node, checker) {
  const seen = new Set();
  while (node && !seen.has(node)) {
    seen.add(node);
    if (ts.isVariableDeclaration(node)) node = node.initializer;
    else if (
      ts.isExportAssignment(node) ||
      ts.isParenthesizedExpression(node) ||
      ts.isSatisfiesExpression(node)
    )
      node = node.expression;
    else if (ts.isIdentifier(node)) {
      const decl = checker.getSymbolAtLocation(node)?.valueDeclaration;
      if (!decl || !ts.isVariableDeclaration(decl) || !(decl.parent.flags & ts.NodeFlags.Const))
        break;
      node = decl.initializer;
    } else if (ts.isCallExpression(node)) {
      const wrapper = checker.getResolvedSignature(node)?.declaration?.name?.text;
      if (wrapper !== 'memo' && wrapper !== 'forwardRef') break;
      node = node.arguments[0];
    } else break;
  }
  return node;
}

// Resolve the actual binding so a locally defined Select cannot pass as the imported one.
function usesComponent(tag, checker, component) {
  const parts = [];
  tag = unwrap(tag, checker);
  while (tag && ts.isPropertyAccessExpression(tag)) {
    parts.unshift(tag.name.text);
    tag = unwrap(tag.expression, checker);
  }
  if (!tag || !ts.isIdentifier(tag)) return;
  const binding = checker.getSymbolAtLocation(tag)?.declarations?.[0];
  if (!binding) return;
  const from = ts.findAncestor(binding, ts.isImportDeclaration);
  if (from?.moduleSpecifier.text !== 'aideal-ui' || from.importClause.isTypeOnly) return;
  if (ts.isImportSpecifier(binding) && !binding.isTypeOnly) {
    parts.unshift((binding.propertyName ?? binding.name).text);
  } else if (!ts.isNamespaceImport(binding)) return;
  return parts[0] === component || members.get(parts.join('.')) === component;
}

// Follow local references from the default export, including helpers and prebuilt JSX.
// Unrelated module-level examples must not satisfy the selected component check.
function usesFromDefault(source, checker, component, target) {
  const pending = new Set(target.declarations);
  function visit(node) {
    if (ts.isTypeNode(node) || ts.isVariableDeclaration(node) || ts.isFunctionDeclaration(node))
      return;
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      if (usesComponent(node.tagName, checker, component)) return true;
    }
    if (ts.isIdentifier(node)) {
      const decl = checker.getSymbolAtLocation(node)?.valueDeclaration;
      if (decl?.getSourceFile() === source) pending.add(decl);
    }
    return ts.forEachChild(node, visit);
  }
  for (const decl of pending) {
    if (decl.getSourceFile() === source && ts.forEachChild(decl, visit)) return true;
  }
  return false;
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
  // Only parsed comments can be directives. A string such as user@jsx.dev is plain data.
  const directive = source.commentDirectives?.[0] ?? source.pragmas.values().next().value;
  if (directive) return fail(line(directive.range?.pos ?? 0) + '，请移除编译器指令。');

  function inspect(node) {
    if (
      node.kind === ts.SyntaxKind.AnyKeyword ||
      node.kind === ts.SyntaxKind.DeclareKeyword ||
      ((ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) &&
        !ts.isConstAssertion(node))
    )
      return line(node.getStart()) + '，请移除 any、declare 声明或 as const 以外的类型断言。';
    if (
      (node.moduleSpecifier && !imports.has(node.moduleSpecifier.text)) ||
      ts.isImportTypeNode(node) ||
      ts.isImportEqualsDeclaration(node) ||
      ts.isModuleDeclaration(node) ||
      (ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          node.expression.text === 'require'))
    )
      return line(node.getStart()) + '，只允许静态导入 React、aideal-ui 和组件样式。';
    return ts.forEachChild(node, inspect);
  }
  const blocked = inspect(source);
  if (blocked) return fail(blocked);

  // Type-check a separate consumer without evaluating any generated JavaScript.
  const mountPath = resolve(root, '.generated/Mount.tsx');
  const mount = ts.createSourceFile(
    mountPath,
    `import Demo from './Preview';
     const element = <Demo />;
     type Result = ReturnType<typeof Demo>;
     const synchronous: [Result] extends [PromiseLike<unknown>] ? never : true = true;`,
    options.target,
    true,
  );
  const virtual = new Map([
    [file, source],
    [mountPath, mount],
  ]);
  const host = ts.createCompilerHost(options);
  const read = host.getSourceFile;
  host.getSourceFile = (path, ...args) => virtual.get(path) ?? read(path, ...args);
  host.resolveModuleNameLiterals = (names, from) =>
    names.map(({ text }) => {
      if (from === mountPath && text === './Preview')
        return {
          resolvedModule: {
            resolvedFileName: file,
            extension: ts.Extension.Tsx,
            isExternalLibraryImport: false,
          },
        };
      if (from === file && !imports.has(text) && text !== 'react/jsx-runtime')
        return { resolvedModule: undefined };
      return ts.resolveModuleName(text, from, options, host);
    });
  const program = ts.createProgram([file, mountPath], options, host);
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
  if (diagnostics.length) return { code, diagnostics };
  const invalidExport =
    '请默认导出一个可以直接写成 <Demo /> 的同步函数组件，调用方无需传入必填属性。';
  if (program.getSemanticDiagnostics(mount).length) return fail(invalidExport);
  const checker = program.getTypeChecker();
  const binding = checker.getSymbolAtLocation(mount.statements[0].importClause.name);
  const target = checker.getAliasedSymbol(binding);
  const render = target.valueDeclaration && unwrap(target.valueDeclaration, checker);
  if (render && ts.getModifiers(render)?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword))
    return fail(invalidExport);
  if (!usesFromDefault(source, checker, component, target))
    return fail('请从 aideal-ui 导入 ' + component + ' 并在默认导出的组件中使用它的 JSX 标签。');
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
  const imported = "import { Select } from 'aideal-ui';";
  const tag = '<Select aria-label="部门" options={[]} />';
  for (const body of [
    'const row = ' + tag + '; export default 1;',
    'export const Demo = () => ' + tag + ';',
    'const row = ' + tag + "; export default 'div';",
    'export default ' + tag + ';',
    'export default async function Demo(){ return ' + tag + '; }',
    "import type { FC } from 'react'; const Demo: FC = async () => " +
      tag +
      '; export default Demo;',
    "import { memo } from 'react'; export default memo(async () => " + tag + ');',
    'export default function Demo(p:{id:string}){ return ' + tag + '; }',
  ])
    assert.match(check(imported + body)[0], /默认导出/);
  assert.deepEqual(
    check(imported + 'export default function Demo(p:{id?:string}){ return ' + tag + '; }'),
    [],
  );
  for (const body of [
    'const row: any = ' + tag + '; export default row;',
    'export default ' + tag + ' as unknown as () => null;',
    'const row = ' + tag + '; declare const Demo: () => typeof row; export default Demo;',
    'const row = ' + tag + '; export default () => <div/>;',
    'export default function Demo(){const row = ' + tag + '; return <div/>;}',
  ])
    assert.ok(check(imported + body).length, body);
  for (const body of [
    'const row = ' + tag + '; const Demo = () => row; export { Demo as default };',
    'const data = { label: "部门" } as const; export default () => <Select aria-label={data.label} options={[]} />;',
    'function Row(){ return ' + tag + '; } export default () => <Row/>;',
    'const Pick = Select; export default () => <Pick aria-label="user@jsx.dev" options={[]} />;',
    "import type { FC } from 'react'; const Demo: FC = () => " + tag + '; export default Demo;',
    'export default function Demo(){const row = ' +
      tag +
      '; return <div onClick={async () => {}}>{row}</div>;}',
    "import { memo } from 'react'; export default memo(() => " + tag + ');',
  ])
    assert.deepEqual(check(imported + body), [], body);
  const member = "import { Input } from 'aideal-ui'; export default () => <Input.TextArea/>;";
  assert.deepEqual(checkGenerated(member, 'TextArea').diagnostics, []);
  assert.deepEqual(checkGenerated(member, 'Input').diagnostics, []);
  for (const prefix of [
    '// @ts-nocheck',
    '// @ts-ignore',
    '// @ts-expect-error',
    '/** @jsxImportSource unknown */',
    '/// <reference path="local.ts"/>',
    "import './local';",
    "import('./local');",
  ]) {
    assert.ok(check(prefix + '\n' + valid).length);
  }
  console.log('TSX checks passed for generated examples, invalid props, imports and directives.');
}
