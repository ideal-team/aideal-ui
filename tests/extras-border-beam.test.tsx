import { StrictMode, createRef, forwardRef, useImperativeHandle } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BorderBeam, Card, type BorderBeamItem } from '../src';

const layers = (container: Element) =>
  Array.from(container.querySelectorAll<HTMLElement>('.ai-border-beam'));
const read = (el: HTMLElement, name: string) => el.style.getPropertyValue('--ai-beam-' + name);

test('decorates the existing HTML node without swallowing clicks, refs or keyboard events', async () => {
  const click = vi.fn(),
    ref = createRef<HTMLButtonElement>(),
    user = userEvent.setup();
  const view = render(
    <StrictMode>
      <BorderBeam className="accent" style={{ pointerEvents: 'auto' }}>
        <button className="order" ref={ref} onClick={click}>
          查看凭证
        </button>
      </BorderBeam>
    </StrictMode>,
  );
  const button = screen.getByRole('button', { name: '查看凭证' });
  expect(view.container.firstElementChild).toBe(button);
  expect(ref.current).toBe(button);
  expect(button).toHaveClass('order', 'ai-border-beam-host');
  const [layer] = layers(button);
  expect(layer).toHaveAttribute('aria-hidden', 'true');
  expect(layer).toHaveClass('accent');
  expect(layer.style.pointerEvents).toBe('none');
  expect(layer.tabIndex).toBe(-1);
  expect(read(layer, 'size')).toBe('100px');
  expect(read(layer, 'width')).toBe('1px');
  expect(read(layer, 'duration')).toBe('6s');
  await user.tab();
  expect(button).toHaveFocus();
  await user.keyboard('{Enter}');
  await user.click(button);
  expect(click).toHaveBeenCalledTimes(2);
  view.unmount();
  expect(ref.current).toBeNull();
});

test('items determine count and inherit missing fields; frozen gradient stops remain in place', () => {
  const color = Object.freeze([
    { color: 'blue', percent: 110 },
    { color: 'red', percent: -5 },
    { color: 'green', percent: 40 },
  ]);
  const items: readonly BorderBeamItem[] = Object.freeze([
    {},
    { color: 'gold', size: '3rem', outset: 0, lineWidth: 4 },
  ]);
  const { container } = render(
    <BorderBeam
      items={items}
      count={4}
      color={color}
      lineWidth="0.2em"
      size={54}
      duration={5}
      outset={2}
    >
      <section>订单</section>
    </BorderBeam>,
  );
  const nodes = layers(container);
  expect(nodes).toHaveLength(2);
  const [a, b] = nodes;
  expect(read(a, 'delay')).toBe('0s');
  expect(read(b, 'delay')).toBe('-2.5s');
  expect(read(a, 'width')).toBe('0.2em');
  expect(read(a, 'size')).toBe('54px');
  expect(a.style.inset).toBe('-2px');
  expect(read(b, 'width')).toBe('4px');
  expect(read(b, 'size')).toBe('3rem');
  expect(b.style.inset).toBe('0px');
  expect(read(a, 'gradient')).toBe(
    'linear-gradient(to left, red 0%, green 28%, blue 70%, transparent 100%)',
  );
  expect(read(b, 'gradient')).toBe(
    'linear-gradient(to left, gold 0%, gold 70%, transparent 100%)',
  );
  expect(color.map((x) => x.percent)).toEqual([110, -5, 40]);
});

test('cycles are evenly phased and pausing or clearing beams preserves the child and its focus', async () => {
  const user = userEvent.setup();
  const demo = (paused: boolean, items?: readonly BorderBeamItem[]) => (
    <BorderBeam duration={9} count={3} paused={paused} items={items}>
      <div>
        <input aria-label="备注" />
      </div>
    </BorderBeam>
  );
  const view = render(demo(false));
  const input = screen.getByLabelText('备注');
  await user.type(input, '已核对');
  const original = layers(view.container);
  expect(original.map((node) => read(node, 'delay'))).toEqual(['0s', '-3s', '-6s']);
  view.rerender(demo(true));
  expect(layers(view.container)[0]).toBe(original[0]);
  expect(original[0]).toHaveAttribute('data-paused', 'true');
  view.rerender(demo(false, []));
  expect(layers(view.container)).toHaveLength(0);
  expect(input).toHaveValue('已核对');
  expect(input).toHaveFocus();
});

test('a forwarded Card hosts decoration on its root, preserving the callback ref', () => {
  const ref = vi.fn();
  const view = render(
    <BorderBeam>
      <Card ref={ref} title="签收凭证">
        配送完成
      </Card>
    </BorderBeam>,
  );
  const card = screen.getByRole('article', { name: '签收凭证' });
  expect(layers(card)[0].parentElement).toBe(card);
  expect(ref).toHaveBeenLastCalledWith(card);
  view.unmount();
  expect(ref).toHaveBeenLastCalledWith(null);
});

test('a React 19 callback ref cleans up once without a second null callback', () => {
  const cleanup = vi.fn(() => {});
  const ref = vi.fn((node: HTMLButtonElement | null) => (node ? cleanup : undefined));
  const view = render(
    <BorderBeam>
      <button ref={ref}>复核</button>
    </BorderBeam>,
  );
  expect(ref).toHaveBeenCalledWith(screen.getByRole('button', { name: '复核' }));
  expect(cleanup).not.toHaveBeenCalled();
  view.unmount();
  expect(cleanup).toHaveBeenCalledTimes(1);
  expect(ref).toHaveBeenCalledTimes(1);
});

test('automatic outset tracks unequal border widths and observers disconnect on unmount', async () => {
  const disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  try {
    const demo = (width: string) => (
      <BorderBeam>
        <div style={{ borderStyle: 'solid', borderWidth: width }}>单据</div>
      </BorderBeam>
    );
    const view = render(demo('1px 2px 3px 4px'));
    const [node] = layers(view.container);
    expect(node.style.inset).toBe('-1px -2px -3px -4px');
    view.rerender(demo('0px 5px 8px 7px'));
    await waitFor(() => expect(node.style.inset).toBe('0px -5px -8px -7px'));
    view.unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});

test('direct text updates and element replacement cannot discard or duplicate the layer', () => {
  const view = render(
    <BorderBeam>
      <span>旧值</span>
    </BorderBeam>,
  );
  const [layer] = layers(view.container);
  view.rerender(
    <BorderBeam>
      <span>新值</span>
    </BorderBeam>,
  );
  expect(layers(view.container)).toEqual([layer]);
  view.rerender(
    <BorderBeam>
      <div>替换</div>
    </BorderBeam>,
  );
  expect(layer.isConnected).toBe(false);
  expect(layers(view.container)).toHaveLength(1);
  expect(screen.getByText('替换').firstElementChild).toBe(layers(view.container)[0]);
});

test('an invalid numeric configuration falls back to defaults without invalid CSS', () => {
  const { container } = render(
    <BorderBeam duration={NaN} count={Infinity} lineWidth={-1} size={NaN} color={[]}>
      <div>失败回退</div>
    </BorderBeam>,
  );
  const nodes = layers(container);
  expect(nodes).toHaveLength(1);
  expect(read(nodes[0], 'duration')).toBe('6s');
  expect(read(nodes[0], 'width')).toBe('1px');
  expect(read(nodes[0], 'size')).toBe('100px');
  expect(read(nodes[0], 'gradient')).toBe('');
});

test('unsupported hosts keep their contents without mounting stray decorative portals', () => {
  const Plain = () => <span>文本</span>;
  const Handle = forwardRef(function Handle(_, ref) {
    useImperativeHandle(ref, () => ({ reset: () => {} }));
    return <button>选择</button>;
  });
  const { container } = render(
    <>
      <BorderBeam>
        <Plain />
      </BorderBeam>
      <BorderBeam>
        <Handle />
      </BorderBeam>
      <BorderBeam>
        <>
          <span>甲</span>
          <span>乙</span>
        </>
      </BorderBeam>
      <BorderBeam>
        <input aria-label="输入" />
      </BorderBeam>
      <BorderBeam>
        <div style={{ position: 'static' }}>静态</div>
      </BorderBeam>
    </>,
  );
  expect(layers(container)).toHaveLength(0);
  expect(screen.getByRole('button', { name: '选择' })).toBeVisible();
  expect(screen.getByLabelText('输入')).toBeVisible();
  expect(screen.getByText('文本')).toBeVisible();
});
