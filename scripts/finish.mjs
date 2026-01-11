import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import ts from 'typescript';

// Browser bundlers resolve extensionless paths. Node ESM requires file names.
const root = 'dist/esm';
writeFileSync(join(root, 'package.json'), '{"type":"module"}\n');
for (const file of readdirSync(root, { recursive: true })) {
  if (!/\.(js|d\.ts)$/.test(file)) continue;
  const path = join(root, file);
  const source = readFileSync(path, 'utf8');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  let output = source;
  for (const statement of [...tree.statements].reverse()) {
    const spec = statement.moduleSpecifier;
    if (
      !spec ||
      !ts.isStringLiteral(spec) ||
      !spec.text.startsWith('.') ||
      /\.[a-z]+$/i.test(spec.text)
    )
      continue;
    const tail = ['.js', '/index.js'].find((ext) =>
      existsSync(join(dirname(path), spec.text + ext)),
    );
    if (!tail) throw Error('Missing module ' + spec.text + ' in ' + file);
    output =
      output.slice(0, spec.getStart()) +
      JSON.stringify(spec.text + tail) +
      output.slice(spec.end);
  }
  writeFileSync(path, output);
}
