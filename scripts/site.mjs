import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import MarkdownIt from 'markdown-it';
const md = new MarkdownIt({ html: false, linkify: false });
// Markdown is parsed with raw HTML disabled. Keep table semantics inside the scrolling wrapper.
md.renderer.rules.table_open = () => '<div class="lib-table-scroll"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';
const parse = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const catalog = parse('dist/components.json');
const chapters = fs
  .readdirSync('column')
  .filter((x) => x.endsWith('.md'))
  .sort()
  .map((file) => {
    const [title, ...body] = fs.readFileSync('column/' + file, 'utf8').split('\n');
    return { file, title: title.replace(/^# /, ''), html: md.render(body.join('\n')) };
  });
fs.mkdirSync('.generated', { recursive: true });
fs.writeFileSync(
  '.generated/data.ts',
  'export const chapters=' +
    JSON.stringify(chapters) +
    ';\nexport const catalog=' +
    JSON.stringify(catalog) +
    ' as unknown as Catalog;\n' +
    'type Catalog={version:string;exports:{name:string;kind:string;description:string;file:string;props:{name:string;type:string;required:boolean;description:string}[][];members:string[];article?:string;example?:string;related?:string[]}[]}',
);
const result = await build({
  configFile: false,
  define: { 'process.env.NODE_ENV': '"production"' },
  resolve: {
    alias: [
      { find: 'aideal-ui/style.css', replacement: path.resolve('dist/esm/style.css') },
      { find: /^aideal-ui$/, replacement: path.resolve('dist/esm/index.js') },
    ],
  },
  build: {
    write: false,
    cssCodeSplit: false,
    lib: { entry: 'site/main.tsx', formats: ['iife'], name: 'AiDeal' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const files = [result].flat().flatMap((x) => x.output);
const code = files.find((x) => x.type === 'chunk').code;
const css = files.find((x) => x.fileName.endsWith('.css')).source;
const template = fs.readFileSync('site/index.html', 'utf8');
const html = template
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => code.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync('docs-dist', { recursive: true });
fs.writeFileSync('docs-dist/index.html', html);
for (const f of ['components.json', 'llms.txt', 'llms-full.txt', 'coverage.json'])
  fs.copyFileSync('dist/' + f, 'docs-dist/' + f);
fs.writeFileSync('docs-dist/.nojekyll', '');
console.log('Site size:', Buffer.byteLength(html), 'bytes');
