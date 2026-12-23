import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
fs.rmSync('docs-dist', { recursive: true, force: true });
await import('./handbook.cjs');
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
fs.writeFileSync('docs-dist/.nojekyll', '');
console.log('Site size:', Buffer.byteLength(html), 'bytes');
