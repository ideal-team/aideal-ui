import { render, screen, act, fireEvent } from '@testing-library/react';
import { Affix, Anchor, type AnchorItem } from '../src/navigation/Anchor';
import { renderToString } from 'react-dom/server';
const items: AnchorItem[] = [
  { href: '#missing', title: '未加载' },
  { href: '#a', title: '退款' },
  { href: '#b', title: '审计' },
];
function box(y: number) {
  return new DOMRect(0, y, 50, 70);
}
it('renders native fragments before mount and uses one sticky edge', () => {
  expect(renderToString(<Anchor items={items} />)).toContain('href="#a"');
  render(
    <Affix offsetBottom={12}>
      <Anchor items={items} />
    </Affix>,
  );
  expect(screen.getByRole('navigation').parentElement).toHaveStyle({
    position: 'sticky',
    bottom: '12px',
  });
  expect(screen.getByText('审计')).not.toHaveAttribute('aria-current');
});
it('uses the scrollport padding edge and selects a short last section at the bottom', () => {
  const area = document.createElement('div');
  const a = document.createElement('h2'),
    b = document.createElement('h2');
  a.id = 'a';
  b.id = 'b';
  area.append(a, b);
  document.body.append(area);
  Object.defineProperties(area, {
    clientTop: { value: 4 },
    clientHeight: { value: 100 },
    scrollHeight: { value: 500 },
  });
  area.getBoundingClientRect = () => box(100);
  for (const el of [a, b]) el.getClientRects = () => [box(0)] as unknown as DOMRectList;
  a.getBoundingClientRect = () => box(124 - area.scrollTop);
  b.getBoundingClientRect = () => box(580 - area.scrollTop);
  const frames: FrameRequestCallback[] = [];
  const raf = vi
    .spyOn(window, 'requestAnimationFrame')
    .mockImplementation((fn) => frames.push(fn));
  const cancel = vi.spyOn(window, 'cancelAnimationFrame');
  const onChange = vi.fn();
  try {
    const v = render(
      <Anchor getContainer={() => area} targetOffset={20} items={items} onChange={onChange} />,
    );
    expect(screen.getByText('退款')).toHaveAttribute('aria-current', 'location');
    area.scrollTop = 399;
    fireEvent.scroll(area);
    fireEvent.scroll(area);
    expect(raf).toHaveBeenCalledOnce();
    act(() => frames[0](0));
    expect(screen.getByText('审计')).toHaveAttribute('aria-current', 'location');
    expect(onChange.mock.calls).toEqual([['#a'], ['#b']]);
    fireEvent.scroll(area);
    v.unmount();
    expect(cancel).toHaveBeenCalledWith(2);
  } finally {
    area.remove();
  }
});
it('ignores malformed fragments and hidden sections', () => {
  render(
    <>
      <h2 hidden id="a">
        标题
      </h2>
      <Anchor items={[{ href: '#%xx', title: '无效' }, ...items]} />
    </>,
  );
  expect(screen.getAllByRole('link').every((link) => !link.hasAttribute('aria-current'))).toBe(
    true,
  );
});
