import { createRef } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfigProvider, Rate, Slider } from '../src';

const handles = () => screen.getAllByRole<HTMLInputElement>('slider');
const values = () => handles().map((input) => input.valueAsNumber);

test('each thumb has a stable name and a bound that follows its neighbour', async () => {
  const user = userEvent.setup(),
    ref = createRef<HTMLInputElement>();
  const bounds = Object.freeze([10, 2] as const);
  render(
    <Slider
      range
      min={1}
      max={10}
      step={4}
      defaultValue={bounds}
      ref={ref}
      aria-label="筛选"
      ariaLabelForHandle={['最低金额', '最高金额']}
      formatValue={(n) => n + '元'}
    />,
  );
  const [first, second] = handles();
  expect(ref.current).toBe(first);
  expect(first).toHaveAccessibleName('最低金额');
  expect(second).toHaveAccessibleName('最高金额');
  expect(values()).toEqual([1, 9]);
  await user.tab();
  expect(first).toHaveFocus();
  await user.keyboard('{End}{ArrowRight}');
  expect(values()).toEqual([9, 9]);
  expect(second.min).toBe('9');
  await user.keyboard('{ArrowLeft}');
  expect(first).toHaveAttribute('aria-valuetext', '5元');
  await user.tab();
  expect(second).toHaveFocus();
  await user.keyboard('{Home}{ArrowLeft}');
  expect(values()).toEqual([5, 5]);
  expect(first.max).toBe('5');
  expect(first).toBe(handles()[0]);
});

test('key repeats preview fractional steps and finish just once, including zero', () => {
  const onChange = vi.fn(),
    done = vi.fn();
  render(
    <Slider
      range
      min={-1}
      max={1}
      step={0.1}
      defaultValue={[-0.3, 0.3]}
      onChange={onChange}
      onChangeComplete={done}
    />,
  );
  const [low] = handles();
  for (let i = 0; i < 3; i++) fireEvent.keyDown(low, { key: 'ArrowRight' });
  expect(onChange.mock.calls).toEqual([[[-0.2, 0.3]], [[-0.1, 0.3]], [[0, 0.3]]]);
  fireEvent.keyUp(low, { key: 'Shift' });
  expect(done).not.toHaveBeenCalled();
  fireEvent.keyUp(low, { key: 'ArrowRight' });
  fireEvent.blur(low);
  expect(done).toHaveBeenCalledExactlyOnceWith([0, 0.3]);
  fireEvent.keyDown(low, { key: 'PageDown' });
  fireEvent.blur(low);
  expect(done).toHaveBeenLastCalledWith([-0.2, 0.3]);
});

test('controlled rejection preserves displayed values and isolates mutable callback arguments', () => {
  const done = vi.fn();
  const { rerender } = render(
    <Slider
      range
      value={[20, 70]}
      onChange={(pair) => {
        pair[0] = -1;
      }}
      onChangeComplete={done}
    />,
  );
  const [low] = handles();
  fireEvent.input(low, { target: { value: '30' } });
  expect(values()).toEqual([20, 70]);
  fireEvent.blur(low);
  expect(done).toHaveBeenCalledExactlyOnceWith([30, 70]);
  rerender(<Slider range value={[40, 85]} />);
  expect(values()).toEqual([40, 85]);
});

test('native reset restores the captured pair, clears pending work, and honours prevented resets', async () => {
  const done = vi.fn();
  const { container, rerender } = render(
    <form>
      <Slider range name="amount" defaultValue={[2, 8]} onChangeComplete={done} />
    </form>,
  );
  const [low, high] = handles(),
    form = container.querySelector('form')!;
  const data = () => new FormData(form).getAll('amount');
  fireEvent.input(high, { target: { value: '22' } });
  fireEvent.input(low, { target: { value: '15' } });
  expect(data()).toEqual(['15', '22']);
  rerender(
    <form onReset={(e) => e.preventDefault()}>
      <Slider range name="amount" defaultValue={[0, 0]} onChangeComplete={done} />
    </form>,
  );
  await act(async () => form.reset());
  expect(data()).toEqual(['15', '22']);
  rerender(
    <form>
      <Slider range name="amount" defaultValue={[0, 0]} onChangeComplete={done} />
    </form>,
  );
  await act(async () => form.reset());
  fireEvent.blur(low);
  expect(done).not.toHaveBeenCalled();
  expect(data()).toEqual(['2', '8']);
});

test('RTL, vertical, reverse, keyboard veto, and provider disabled resolve independently', () => {
  const { rerender } = render(
    <ConfigProvider direction="rtl" locale="en-US">
      <Slider range defaultValue={[30, 70]} />
    </ConfigProvider>,
  );
  const [low, high] = handles();
  expect(low).toHaveAccessibleName('Minimum');
  fireEvent.keyDown(low, { key: 'ArrowLeft' });
  expect(values()).toEqual([31, 70]);
  rerender(
    <ConfigProvider direction="rtl">
      <Slider range vertical reverse />
    </ConfigProvider>,
  );
  expect(high).toHaveAttribute('aria-orientation', 'vertical');
  fireEvent.keyDown(high, { key: 'ArrowUp' });
  expect(values()).toEqual([31, 69]);
  rerender(
    <ConfigProvider>
      <Slider range keyboard={false} />
    </ConfigProvider>,
  );
  fireEvent.keyDown(high, { key: 'Home' });
  expect(values()).toEqual([31, 69]);
  rerender(
    <ConfigProvider disabled>
      <Slider range />
    </ConfigProvider>,
  );
  expect(low).toBeDisabled();
  expect(high).toBeDisabled();
  fireEvent.keyDown(low, { key: 'Home' });
  expect(values()).toEqual([31, 69]);
});

test('the first drag separates coincident thumbs, ignores other pointers and commits once', () => {
  const done = vi.fn(),
    changed = vi.fn();
  const { container } = render(
    <Slider range defaultValue={[50, 50]} onChange={changed} onChangeComplete={done} />,
  );
  const group = screen.getByRole('group');
  const rail = container.querySelector('.ai-slider-rail')!;
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 4));
  function send(node: Element, type: string, x: number, id = 1) {
    const event = new MouseEvent(type, {
      clientX: x,
      button: 0,
      bubbles: true,
      cancelable: true,
    });
    Object.defineProperty(event, 'pointerId', { value: id });
    fireEvent(node, event);
  }
  const [low, high] = handles();
  send(high, 'pointerdown', 50);
  send(group, 'pointermove', 10, 2);
  expect(changed).not.toHaveBeenCalled();
  send(group, 'pointermove', 25);
  send(group, 'pointermove', 25);
  expect(changed).toHaveBeenCalledExactlyOnceWith([25, 50]);
  expect(low).toHaveFocus();
  send(group, 'pointermove', 90);
  expect(values()).toEqual([50, 50]);
  send(group, 'pointerup', 90);
  send(group, 'lostpointercapture', 90);
  fireEvent.blur(low);
  expect(done).toHaveBeenCalledExactlyOnceWith([50, 50]);
  send(low, 'pointerdown', 50);
  send(group, 'pointermove', 200);
  expect(values()).toEqual([50, 100]);
  send(group, 'pointercancel', 200);
  fireEvent.blur(high);
  expect(done).toHaveBeenCalledTimes(1);
  send(group, 'pointerdown', 20);
  send(group, 'lostpointercapture', 20);
  expect(done).toHaveBeenLastCalledWith([20, 100]);
});

test('SSR validates scales and clamps reconfiguration without a phantom completion', () => {
  for (const step of [0, -1, Number.NaN, Number.MIN_VALUE]) {
    expect(() => renderToStaticMarkup(<Slider range step={step} />)).toThrow(RangeError);
  }
  const done = vi.fn();
  const { rerender } = render(<Slider range defaultValue={[-10, 180]} onChangeComplete={done} />);
  expect(values()).toEqual([0, 100]);
  fireEvent.keyDown(handles()[0], { key: 'ArrowRight' });
  rerender(<Slider range min={10} max={28} step={5} onChangeComplete={done} />);
  fireEvent.blur(handles()[0]);
  expect(values()).toEqual([10, 25]);
  expect(done).not.toHaveBeenCalled();
});

test('each half-star has its own label and tooltip, hover never changes FormData', async () => {
  const user = userEvent.setup(),
    hover = vi.fn(),
    change = vi.fn();
  const { container } = render(
    <form>
      <Rate
        allowHalf
        name="delivery"
        count={3}
        legend="配送"
        tooltips={['慢', '一般', '及时']}
        onHoverChange={hover}
        onChange={change}
        defaultValue={2.5}
        required
      />
      <button type="reset">重置</button>
    </form>,
  );
  const form = container.querySelector('form')!;
  const score = () => new FormData(form).get('delivery');
  const half = screen.getByRole('radio', { name: '1.5 星 · 一般' });
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  await user.hover(half);
  expect(hover).toHaveBeenLastCalledWith(1.5);
  expect(score()).toBe('2.5');
  expect(change).not.toHaveBeenCalled();
  await user.click(half);
  expect(score()).toBe('1.5');
  expect(change).toHaveBeenLastCalledWith(1.5);
  await user.keyboard('{ArrowRight}');
  expect(score()).toBe('2');
  expect(hover).toHaveBeenLastCalledWith(0);
  await user.click(screen.getByText('清除评分'));
  expect(score()).toBeNull();
  expect(form.checkValidity()).toBe(false);
  await user.click(screen.getByText('重置'));
  expect(score()).toBe('2.5');
});

test('an unapproved half score stays unselected, invalid fractions and disabled state cannot leak', async () => {
  const user = userEvent.setup(),
    change = vi.fn();
  const { rerender } = render(
    <Rate allowHalf value={1.5} onChange={change} allowClear={false} />,
  );
  await user.click(screen.getByLabelText('0.5 星'));
  expect(change).toHaveBeenCalledExactlyOnceWith(0.5);
  expect(screen.getByLabelText('1.5 星')).toBeChecked();
  expect(screen.queryByText('清除评分')).not.toBeInTheDocument();
  rerender(<Rate disabled allowHalf value={1.25} onChange={change} />);
  expect(screen.queryByRole('radio', { checked: true })).not.toBeInTheDocument();
  await user.click(screen.getByLabelText('2.5 星'));
  expect(change).toHaveBeenCalledTimes(1);
});
