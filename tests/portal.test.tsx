import React from 'react';
import { renderToString } from 'react-dom/server';
import { render, fireEvent, screen, renderHook } from '@testing-library/react';
import { ConfigProvider, Portal, useClickOutside, useEvent, useResizeObserver } from '../src';
test('portal is empty during SSR; theme and click boundaries cross DOM roots', () => {
  expect(renderToString(<Portal>text</Portal>)).toBe('');
  const cb = vi.fn();
  function Demo() {
    const trigger = React.useRef<HTMLButtonElement>(null);
    const popup = React.useRef<HTMLDivElement>(null);
    useClickOutside([trigger, popup], cb);
    return (
      <>
        <button ref={trigger}>open</button>
        <Portal>
          <div ref={popup}>in</div>
        </Portal>
      </>
    );
  }
  const v = render(
    <ConfigProvider mode="dark">
      <Demo />
    </ConfigProvider>,
  );
  expect(v.container).not.toContainElement(screen.getByText('in'));
  expect(screen.getByText('in').parentElement).toHaveAttribute('data-ai-mode', 'dark');
  fireEvent.pointerDown(screen.getByText('in'));
  fireEvent.pointerDown(screen.getByText('open'));
  expect(cb).not.toHaveBeenCalled();
  fireEvent.pointerDown(document.body);
  v.unmount();
  fireEvent.pointerDown(document.body);
  expect(cb).toHaveBeenCalledOnce();
});
test('useEvent retains identity and latest committed values', () => {
  const h = renderHook((n: number) => useEvent((x: number) => n + x), { initialProps: 1 });
  const first = h.result.current;
  h.rerender(2);
  expect(first).toBe(h.result.current);
  expect(first(7)).toBe(9);
});
test('callback ref observes a replacement element', () => {
  const observe = vi.fn(),
    disconnect = vi.fn();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = observe;
      disconnect = disconnect;
    },
  );
  function Target({ id }: { id: string }) {
    const ref = useResizeObserver<HTMLDivElement>(() => {});
    return <div ref={ref} key={id} />;
  }
  try {
    const v = render(<Target id="a" />);
    v.rerender(<Target id="b" />);
    expect(observe).toHaveBeenCalledTimes(2);
    expect(disconnect).toHaveBeenCalledOnce();
  } finally {
    vi.unstubAllGlobals();
  }
});
