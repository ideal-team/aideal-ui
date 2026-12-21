import { defineConfig } from 'dumi';
import path from 'node:path';

// Maintain a separate lab so contributors get fast-reloading source examples.
export default defineConfig({
  outputPath: 'lab-dist',
  alias: { 'aideal-ui': path.resolve('src') },
  themeConfig: { name: 'AiDeal UI', nav: [{ title: '开发实验室', link: '/' }] },
  hash: true,
});
