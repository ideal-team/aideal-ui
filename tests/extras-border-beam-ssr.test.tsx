// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { BorderBeam } from '../src';

test('SSR needs no window or DOM and preserves the original interactive content', () => {
  const html = renderToString(
    <BorderBeam count={3}>
      <button>复核</button>
    </BorderBeam>,
  );
  expect(html).toContain('复核');
  expect(html).toContain('ai-border-beam-host');
  expect(html).not.toContain('<span');
});
