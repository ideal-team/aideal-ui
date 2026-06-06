import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { Bubble, Markdown, CodeBlock } from '../src/ai/Bubble';

it('keeps received text while loading, forwards the article, and renders a footer', () => {
  const ref = createRef<HTMLElement>();
  const { rerender } = render(
    <Bubble ref={ref} header="向导" footer="离线" content="部分内容" placement="end" loading />,
  );
  expect(ref.current).toBe(screen.getByRole('article'));
  expect(ref.current).toHaveAttribute('data-placement', 'end');
  expect(screen.getByText('部分内容')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('正在生成');
  expect(screen.getByText('离线')).toBeInTheDocument();
  rerender(<Bubble content={0} />);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.getByText('0')).toBeInTheDocument();
});

it('never interprets model HTML, markdown links or language names as markup', () => {
  const input =
    '<img src=x> [点开](javascript:void(0))\n```"><svg>\n```ts\n<script>alert()</script>\n```';
  const { container } = render(<Markdown>{input}</Markdown>);
  expect(container.querySelector('script,img,svg,a')).toBeNull();
  expect(screen.getByRole('code')).toHaveTextContent('<script>alert()</script>');
  expect(renderToString(<Markdown>{input}</Markdown>)).toContain('&lt;img');
});

it('normalizes CRLF, keeps blank lines, and handles multiple fences and a missing closer', async () => {
  const onCopyCode = vi.fn();
  render(
    <Markdown onCopyCode={onCopyCode}>
      {'intro\r\n```c++\r\n  a\r\n\r\nb\r\n```\r\n```\r\nend'}
    </Markdown>,
  );
  expect(screen.getAllByRole('code')).toHaveLength(2);
  await userEvent.setup().click(screen.getAllByRole('button', { name: '复制代码' })[0]);
  expect(onCopyCode).toHaveBeenCalledWith('  a\n\nb');
  expect(screen.getAllByRole('code')[1]).toHaveTextContent('end');
});

it('does not promise copy if the application does not supply a handler', () => {
  render(<CodeBlock>{'<video />'}</CodeBlock>);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('code').parentElement).toHaveAttribute('tabindex', '0');
});
