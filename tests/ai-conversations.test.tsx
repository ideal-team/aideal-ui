import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Conversations, Sources } from '../src/ai/Conversations';

const threads = [
  { key: 'a', label: '旧任务' },
  { key: 'b', label: '新任务' },
  { key: 'c', label: '已归档', disabled: true },
];

it('keeps the active thread by stable key across reordering, and never opens a different thread after deletion', async () => {
  const user = userEvent.setup(),
    onActiveChange = vi.fn();
  const props = { defaultActiveKey: 'a', onActiveChange };
  const { rerender } = render(<Conversations {...props} items={threads} />);
  await user.click(screen.getByRole('button', { name: '已归档' }));
  await user.click(screen.getByRole('button', { name: '新任务' }));
  await user.click(screen.getByRole('button', { name: '新任务' }));
  expect(onActiveChange).toHaveBeenCalledExactlyOnceWith('b', threads[1]);
  rerender(<Conversations {...props} items={[...threads].reverse()} />);
  expect(screen.getByRole('button', { current: true })).toHaveTextContent('新任务');
  rerender(<Conversations {...props} items={[threads[0]]} />);
  expect(screen.queryByRole('button', { current: true })).toBeNull();
});

it('reports a requested change without overriding a controlled selection', async () => {
  const onActiveChange = vi.fn();
  render(<Conversations items={threads} activeKey="b" onActiveChange={onActiveChange} />);
  await userEvent.setup().click(screen.getByRole('button', { name: '旧任务' }));
  expect(screen.getByRole('button', { current: true })).toHaveTextContent('新任务');
  expect(onActiveChange).toHaveBeenCalledWith('a', threads[0]);
});

const links = [
  'https://DOCS.EXAMPLE.COM/v1',
  'https://docs.example.com.fake.org',
  'https://docs.example.com:444/path',
  'data:text/html,hello',
  'javascript:alert(1)',
  'https://user@docs.example.com',
  'http://docs.example.com',
  '//docs.example.com',
  '/docs',
  'bad input',
].map((url, i) => ({ url, key: String(i), title: '文档 ' + i }));

it('shows the normalized destination, filters unsafe links and keeps positions stable', async () => {
  render(<Sources defaultExpanded={false} items={links} allowedHosts={['docs.example.com']} />);
  const toggle = screen.getByRole('button', { expanded: false });
  expect(screen.queryByRole('link')).toBeNull();
  await userEvent.setup().click(toggle);
  expect(toggle).toHaveAttribute('aria-controls', screen.getByRole('list').id);
  expect(screen.getAllByRole('listitem')).toHaveLength(links.length);
  const link = screen.getByRole('link', { name: '文档 0 (docs.example.com)' });
  expect(screen.getAllByRole('link')).toHaveLength(1);
  expect(link).toHaveAttribute('href', 'https://docs.example.com/v1');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});

it('respects a controlled expansion, empty allowlist and disabled state', async () => {
  const onExpand = vi.fn();
  const { rerender } = render(
    <Sources allowedHosts={[]} items={links} expanded onExpand={onExpand} />,
  );
  await userEvent.setup().click(screen.getByRole('button'));
  expect(onExpand).toHaveBeenCalledWith(false);
  expect(screen.getByRole('list')).toBeVisible();
  expect(screen.queryByRole('link')).toBeNull();
  rerender(<Sources items={links} disabled />);
  expect(screen.getByRole('button')).toBeDisabled();
  expect(screen.queryByRole('link')).toBeNull();
  rerender(<Sources items={[]} />);
  expect(screen.queryByRole('button')).toBeNull();
});
