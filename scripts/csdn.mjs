import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, existsSync, renameSync } from 'node:fs';
import { join, basename, isAbsolute } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { draft, syncDraft } from './csdn-sync.mjs';

const cmd = (bin, ...args) =>
  execFileSync(bin, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const output = '.generated/csdn';
const records = '.generated/csdn-status';
const save = (file, data) => {
  const temp = file + '.' + process.pid + '.tmp';
  writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { mode: 0o600 });
  renameSync(temp, file);
};
async function run(args) {
  if (
    args.length &&
    (args[0] !== '--send' || args.length > 2 || (args[1] && !/^\d+$/.test(args[1])))
  )
    throw Error('用法为 pnpm csdn [--send [篇号]]');
  const history = JSON.parse(cmd(process.execPath, 'scripts/history.mjs'));
  mkdirSync(output, { recursive: true });
  const articles = history.chapters.map((c) => {
    const revision = cmd('git', 'log', '-1', '--format=%H', history.head, '--', c.path).trim();
    const source = cmd('git', 'show', revision + ':' + c.path);
    const title = source.split(/\r?\n/, 1)[0].replace(/^# \d+ · /, '');
    const current = {
      ...c,
      title,
      commit: revision,
      sourceUrl: c.sourceUrl.replace(c.commit, revision),
      articleUrl: c.articleUrl.replace(c.commit, revision),
    };
    const input = draft(current, source);
    const file = basename(c.path);
    writeFileSync(join(output, file), '# ' + input.title + '\n\n' + input.markdown);
    return {
      id: c.id,
      file,
      commit: current.commit,
      originalCommit: c.commit,
      sourceUrl: current.sourceUrl,
      articleUrl: current.articleUrl,
      tests: c.tests,
      input,
    };
  });
  save(join(output, 'manifest.json'), {
    head: history.head,
    count: articles.length,
    articles: articles.map(({ input: { markdown, ...payload }, ...entry }) => ({
      ...entry,
      ...payload,
    })),
  });
  console.log('已导出 ' + articles.length + ' 篇到 ' + output);
  if (!args.length) return;
  const selected = articles.filter((a) => !args[1] || Number(a.id) === Number(args[1]));
  if (!selected.length) throw Error('篇号不存在');
  const token = process.env.CSDN_PUBLISH_MCP_TOKEN;
  if (!token)
    throw Error(
      '缺少 CSDN_PUBLISH_MCP_TOKEN。请在 CSDN 多平台发布助手中开启 MCP 并在本机配置。未发送稿件。',
    );
  const client = new Client({ name: 'aideal-column', version: '1.0.0' });
  const entry = process.env.CSDN_MCP_ENTRY;
  if (entry && !isAbsolute(entry)) throw Error('CSDN_MCP_ENTRY 应为本地 JS 入口的绝对路径。');
  const transport = new StdioClientTransport({
    command: entry ? process.execPath : 'npx',
    args: entry ? [entry] : ['-y', 'csdn-article-sync-mcp@1.0.1'],
    env: {
      CSDN_PUBLISH_MCP_TOKEN: token,
      ...(process.env.CSDN_PUBLISH_MCP_PORT
        ? { CSDN_PUBLISH_MCP_PORT: process.env.CSDN_PUBLISH_MCP_PORT }
        : {}),
    },
    stderr: 'ignore',
  });
  const call = async (name, params) => {
    try {
      const res = await client.callTool({ name, arguments: params });
      if (res.isError) throw Error();
      return JSON.parse(res.content[0].text);
    } catch {
      throw Error(name + ' 调用失败，请检查扩展连接与登录状态。已有任务请用原键查询。');
    }
  };
  try {
    try {
      await client.connect(transport);
    } catch {
      throw Error('无法启动本机 CSDN MCP，请检查 Node 与 npx。');
    }
    const auth = await call('check_auth', { platform: 'csdn' });
    if (
      (auth?.isAuthenticated ??
        auth?.authenticated ??
        auth?.isLoggedIn ??
        auth?.loggedIn ??
        auth) !== true
    )
      throw Error('未确认 CSDN 登录状态，已停止。');
    mkdirSync(records, { recursive: true });
    for (const { id, input } of selected) {
      const key = input.idempotencyKey;
      const file = join(records, key + '.json');
      const prev = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).state : undefined;
      console.log('检查 ' + id + ' ' + key);
      const result = await syncDraft(input, prev, (state) => save(file, { key, state }), call);
      if (result !== 'saved')
        throw Error(
          '第 ' + id + ' 篇状态为 ' + result + '，已停止后续发送。重新运行只会查询本篇。',
        );
      console.log(id + ' 已确认保存草稿');
    }
  } finally {
    await client.close();
  }
}
run(process.argv.slice(2)).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
