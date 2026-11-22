// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { Tour } from '../src';

test('SSR produces a closed dialog without resolving a browser-only target', () => {
  const target = vi.fn(() => document.body);
  const steps = [{ title: '欢迎', target }];
  expect(renderToString(<Tour steps={steps} />)).toBe('');
  const html = renderToString(<Tour open steps={steps} />);
  expect(html).toContain('欢迎');
  expect(html).not.toMatch(/<dialog[^>]*\sopen\b/);
  expect(target).not.toHaveBeenCalled();
});
