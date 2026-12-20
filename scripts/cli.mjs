import { readFileSync } from 'node:fs';
import { searchComponents } from './component-search.mjs';

function query(command, args) {
  const { version, exports: items } = JSON.parse(
    readFileSync(new URL('../dist/components.json', import.meta.url), 'utf8'),
  );
  if (command === 'search') {
    return searchComponents(items, args.join(' ')).map(({ name, kind, description }) => ({
      name,
      kind,
      description,
      version,
    }));
  }

  const [name, prop] = args;
  if (
    !name ||
    !(command === 'info' || command === 'example') ||
    args.length > (command === 'info' ? 2 : 1)
  ) {
    throw Error('用法 node scripts/cli.mjs search <需求> | info <名称> [属性] | example <名称>');
  }
  const item = items.find((x) => x.name === name);
  if (!item) throw Error('未知导出 ' + name);
  if (command === 'example') {
    if (!item.example) throw Error(name + ' 暂无示例');
    return item.example;
  }
  if (prop === undefined) return { version, ...item };

  // Keep the original variant numbers, even if a field exists in only one overload.
  const variants = item.props.flatMap((group, index) =>
    group
      .filter((field) => field.name === prop)
      .map((field) => ({ variant: index + 1, ...field })),
  );
  if (!variants.length) throw Error(name + ' 的目录中没有属性 ' + prop);
  return { version, name, prop, variants };
}

try {
  const result = query(process.argv[2], process.argv.slice(3));
  console.log(typeof result === 'string' ? result : JSON.stringify(result, null, 2));
} catch (error) {
  console.error(error.code === 'ENOENT' ? '请先运行 pnpm build 生成组件目录' : error.message);
  process.exitCode = 1;
}
