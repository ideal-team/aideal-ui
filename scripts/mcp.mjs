import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, sep } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
const base = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(readFileSync(resolve(base, 'dist/components.json'), 'utf8'));
const server = new McpServer({ name: catalog.name, version: catalog.version });
const list = catalog.exports.map(({ name, kind, description }) => ({ name, kind, description }));
const named = { name: z.string().min(1).max(80) };
function get(name) {
  const item = catalog.exports.find((x) => x.name === name);
  if (!item) throw Error('Unknown export: ' + name);
  return item;
}
function add(name, description, inputSchema, handler) {
  server.registerTool(
    name,
    {
      description,
      inputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    },
    async (args) => {
      const value = handler(args);
      return {
        content: [
          { type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value) },
        ],
      };
    },
  );
}
add('list_components', '列出已验证的运行时导出和版本', {}, () => ({
  version: catalog.version,
  style: catalog.style,
  items: list,
}));
add(
  'search_components',
  '用名称或中文用途搜索组件',
  { query: z.string().trim().min(1).max(100) },
  ({ query }) =>
    list.filter((i) =>
      (i.name + ' ' + i.description).toLowerCase().includes(query.toLowerCase()),
    ),
);
add('get_component_api', '获取具体属性重载与复合成员', named, ({ name }) => get(name));
add('get_component_examples', '获取示例与文章文件名', named, ({ name }) => {
  const item = get(name);
  return {
    example: item.example ?? null,
    article: item.article ?? null,
    related: item.related ?? [],
  };
});
add('get_component_source', '只读当前项目中登记的组件源文件', named, ({ name }) => {
  const target = realpathSync(resolve(base, get(name).file));
  if (!target.startsWith(realpathSync(resolve(base, 'src')) + sep) || !target.match(/\.tsx?$/))
    throw Error('Source unavailable');
  return readFileSync(target, 'utf8');
});
add(
  'get_design_tokens',
  '按模式查询默认设计变量',
  { mode: z.enum(['light', 'dark']) },
  ({ mode }) => catalog.palettes[mode],
);
add(
  'get_pattern',
  '查找示例任务组合',
  { pattern: z.enum(['form', 'table', 'chat']) },
  ({ pattern }) => get({ form: 'Form', table: 'Table', chat: 'ThoughtChain' }[pattern]).example,
);
add(
  'validate_component_usage',
  '预检属性名与必填项。原生扩展属性和类型应再用 tsc 检查',
  { ...named, props: z.array(z.string().max(128)).max(150) },
  ({ name, props }) => {
    const item = get(name);
    return {
      variants: item.props.map((group) => ({
        missing: group.filter((p) => p.required && !props.includes(p.name)).map((p) => p.name),
        unlisted: props.filter(
          (key) =>
            !/^aria-|^data-/.test(key) &&
            !group.some((p) => p.name === key && p.type !== 'undefined' && p.type !== 'never'),
        ),
      })),
      requiresTypeCheck: true,
    };
  },
);
add('get_migration_guide', '当前测试范围与升级步骤', {}, () => ({
  version: catalog.version,
  react: '19.3.1',
  steps: [
    '比较目标版本 components.json',
    '检查主题与样式入口',
    '安装目标 tarball 并编译示例',
    '回放键盘、表单与弹层测试',
  ],
}));
await server.connect(new StdioServerTransport());
