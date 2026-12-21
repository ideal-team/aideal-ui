import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The first article, not the initial scaffold. No tag or remote lookup needed.
const from = '805cdce0e0265c527bf7c8f5e6c2a47aafb07a84';
const repo = 'https://github.com/ideal-team/aideal-ui';
const git = (...args) =>
  execFileSync('git', ['--no-optional-locks', ...args], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
    timeout: 60000,
  });
const invariant = (ok, message) => {
  if (!ok) throw new Error(message);
};
const linked = (commit, path) => ({
  path,
  url:
    repo +
    '/blob/' +
    commit +
    '/' +
    path.split('/').map(encodeURIComponent).join('/'),
});
const article = (path) => /^column\/.*\.md$/i.test(path);
const source = (path) =>
  /\.(?:[mc]?[jt]sx?|css|scss|less|sh|py|html|vue|svelte)$/.test(path) ||
  /^\.github\/workflows\/.+\.ya?ml$/.test(path);
const test = (path) =>
  /^(?:tests?|e2e)\/|\.(?:test|spec)\.|^scripts\/(?:check-|smoke\.)/.test(path);
function inspect(commit, number) {
  const id = String(number).padStart(2, '0');
  const check = (ok, msg) =>
    invariant(ok, id + ' (' + commit.slice(0, 9) + ') ' + msg);
  const entries = git(
    'diff-tree',
    '-r',
    '--no-renames',
    '--no-commit-id',
    '--name-status',
    '-z',
    commit + '^',
    commit,
  ).split('\0');
  const added = [],
    files = [];
  for (let i = 0; i < entries.length - 1; i += 2) {
    const op = entries[i],
      file = entries[i + 1];
    if (article(file)) {
      check(op !== 'D', 'removed an earlier chapter: ' + file);
      if (op === 'A') added.push(file);
    }
    if ((op === 'A' || op === 'M') && source(file)) files.push(file);
  }
  check(added.length === 1, 'expected one new article, saw ' + added.length);
  const path = added[0];
  check(
    path.startsWith('column/' + id + '-') &&
      /^column\/\d+-[\w-]+\.md$/.test(path),
    'unexpected article path: ' + path,
  );
  const body = git('show', commit + ':' + path).trim();
  const [heading, ...rest] = body.split(/\r?\n/);
  const prefix = '# ' + id + ' · ';
  const title = heading.slice(prefix.length).trim();
  check(
    heading.startsWith(prefix) && title && rest.join('').trim(),
    'missing or misnumbered title or empty body',
  );
  const tests = files.filter(test);
  const sources = files.filter((f) => !test(f));
  // Ignore barrel-only wiring, style imports, empty files, comments and removed lines.
  // This is a structural proxy; human review still establishes relevance and quality.
  const candidates = sources.filter(
    (f) => !['src/index.ts', 'src/style.css'].includes(f),
  );
  const lines = candidates.length
    ? git(
        'diff',
        '--no-ext-diff',
        '--no-textconv',
        '--no-renames',
        '-U0',
        commit + '^',
        commit,
        '--',
        ...candidates,
      ).split('\n')
    : [];
  const substantive = lines
    .filter((l) => l.startsWith('+') && !l.startsWith('+++'))
    .map((l) => l.slice(1).trim())
    .filter(
      (l) =>
        /[\p{L}\d]/u.test(l) &&
        !/^(?:\/\/|\/\*|\*|#\s|import\s|@import\s|export\s+[{*])/.test(l),
    );
  check(
    substantive.length >= 2,
    'expected at least two implementation or workflow lines outside tests and the package barrel',
  );
  return {
    number,
    id,
    title,
    commit,
    path,
    articleUrl: linked(commit, path).url,
    commitUrl: repo + '/commit/' + commit,
    sourceUrl: repo + '/tree/' + commit,
    sources: sources.map((f) => linked(commit, f)),
    tests: tests.map((f) => linked(commit, f)),
  };
}

function select(args, count) {
  if (!args.length) return [];
  const m = /^(\d+)(?:-(\d+))?$/.exec(args[1] ?? '');
  invariant(
    args.length === 2 && args[0] === '--replay' && (m || args[1] === 'all'),
    'Usage: node scripts/history.mjs [--replay 03|03-05|all]',
  );
  const start = m ? Number(m[1]) : 1,
    end = m ? Number(m[2] ?? m[1]) : count;
  invariant(
    start >= 1 && start <= end && end <= count,
    'Invalid replay range, expected chapters 1 to ' + count,
  );
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function replay(root, chapter) {
  const work = mkdtempSync(join(tmpdir(), 'aideal-replay-'));
  const cwd = join(work, 'checkout');
  const env = { ...process.env };
  // Neither git worktree metadata nor a caller's index should bind this clone to the original.
  for (const name of Object.keys(env))
    if (name.startsWith('GIT_') || name === 'NODE_PATH') delete env[name];
  const run = (command, args, dir) =>
    execFileSync(command, args, {
      cwd: dir,
      env,
      stdio: ['ignore', 2, 2],
      timeout: 900000,
    });
  try {
    console.error('Replaying ' + chapter.id + ' ' + chapter.commit);
    run(
      'git',
      ['clone', '--quiet', '--no-checkout', '--no-hardlinks', '--', root, cwd],
      work,
    );
    run('git', ['checkout', '--quiet', '--detach', chapter.commit], cwd);
    run('pnpm', ['install', '--frozen-lockfile'], cwd);
    run('pnpm', ['check'], cwd);
  } finally {
    rmSync(work, { recursive: true, force: true, maxRetries: 3 });
  }
}

function main(args) {
  const root = git('rev-parse', '--show-toplevel').trimEnd();
  process.chdir(root);
  const head = git('rev-parse', 'HEAD').trim();
  invariant(
    git('rev-parse', '--is-shallow-repository').trim() === 'false',
    'Full history is required. Use fetch-depth: 0 in CI.',
  );
  const base = git('rev-parse', from + '^').trim();
  const history = git(
    'rev-list',
    '--first-parent',
    '--reverse',
    '--parents',
    base + '..' + head,
  )
    .trim()
    .split('\n');
  invariant(
    history[0].split(' ')[0] === from,
    'First article is absent from the main line',
  );
  const numbers = select(args, history.length);
  let previous = base;
  const chapters = history.map((line, i) => {
    const [commit, parent, ...others] = line.split(' ');
    invariant(
      previous === parent && !others.length,
      'Expected linear chapter history at ' + commit,
    );
    previous = commit;
    return inspect(commit, i + 1);
  });
  const expected = chapters.map((c) => c.path).sort();
  const actual = git('ls-tree', '-r', '--name-only', '-z', head, '--', 'column')
    .split('\0')
    .filter(article)
    .sort();
  invariant(
    JSON.stringify(expected) === JSON.stringify(actual),
    'HEAD chapter list does not match introductions',
  );
  const passed = [];
  for (const number of numbers) {
    replay(root, chapters[number - 1]);
    passed.push(number);
  }
  const report = {
    schemaVersion: 1,
    from,
    head,
    count: chapters.length,
    structure: 'passed',
    replay: { requested: args[1] ?? null, passed },
    chapters,
  };
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}
try {
  main(process.argv.slice(2));
} catch (error) {
  console.error('History verification failed:', error.message);
  process.exitCode = 1;
}
