import { setTimeout as wait } from 'node:timers/promises';

export function draft(chapter, source) {
  const { id, title, commit, sourceUrl, commitUrl, sources, tests } = chapter;
  const header = '# ' + id + ' · ' + title;
  if (source.split(/\r?\n/, 1)[0] !== header) throw Error('标题与提交不一致 ' + id);
  const body = source.slice(header.length).trim();
  const links = (items) => items.map(({ path, url }) => '[' + path + '](' + url + ')').join('、');
  const after = [
    '## 本篇代码与复现入口',
    '[完整源码](' + sourceUrl + ') · [本篇变更](' + commitUrl + ')',
    '实现见 ' +
      links(
        sources.filter((x) => !['src/index.ts', 'src/style.css'].includes(x.path)).slice(0, 4),
      ) +
      '。',
    tests.length
      ? '测试见 ' + links(tests.slice(0, 4)) + '。'
      : '验证步骤见正文和本次提交中的脚本。',
    '如需还原示例，请在独立检出中切换到提交 `' +
      commit +
      '`，安装锁文件中的依赖并执行 `pnpm check`。仓库访问权限由 GitHub 管理。',
  ];
  const short = id === '53' ? '日期与时间选择器为什么不用时间戳表示「6 月 1 日」？' : title;
  return {
    title: 'AiDeal UI（' + id + '）' + short,
    markdown: [body, ...after].join('\n\n') + '\n',
    platforms: ['csdn'],
    draft: true,
    tags: ['React', 'TypeScript'],
    idempotencyKey: 'aideal-ui-' + id + '-' + commit,
  };
}

function resultState(response, key) {
  const task = response?.task ?? response;
  if (!task || (task.idempotencyKey && task.idempotencyKey !== key)) return 'unknown';
  const results = task.results ?? task.platformResults;
  const row = Array.isArray(results)
    ? results.find((x) => (x.platform ?? x.platformId) === 'csdn')
    : results?.csdn;
  if (results && !row) return 'unknown';
  const status = String(row?.status ?? task.status ?? '').toLowerCase();
  if (
    row?.success === false ||
    ['failed', 'failure', 'error', 'canceled', 'cancelled'].includes(status)
  )
    return 'failed';
  if (row?.success === true || ['success', 'succeeded'].includes(status)) return 'saved';
  if (['pending', 'queued', 'running', 'processing', 'syncing', 'in_progress'].includes(status))
    return 'pending';
  return 'unknown';
}

// A missing response cannot distinguish "lost before send" from "lost after save".
export async function syncDraft(input, previous, record, call, pause = wait) {
  const { idempotencyKey } = input;
  if (previous === 'saved') return 'saved';
  if (!previous) {
    record('pending');
    await call('sync_article', input);
  }
  for (let i = 0; i < 20; i++) {
    if (i) await pause(3000);
    const state = resultState(await call('get_sync_task', { idempotencyKey }), idempotencyKey);
    record(state);
    if (state !== 'pending') return state;
  }
  return 'pending';
}
