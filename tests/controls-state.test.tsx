import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { useControllableState } from '../src';

describe('useControllableState', () => {
  it('keeps one baseline, compares each pending edit and resets silently', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      (baseline: number) => useControllableState({ defaultValue: baseline, onChange }),
      { initialProps: 0, wrapper: StrictMode },
    );
    rerender(9);
    const [, request, reset] = result.current;
    act(() => {
      request(1);
      request(1);
      request(2);
    });
    expect(onChange.mock.calls).toEqual([
      [1, 0],
      [2, 1],
    ]);
    expect(result.current[0]).toBe(2);
    act(reset);
    expect(result.current[0]).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('lets a parent reject the edit, even with null or zero as the controlled value', () => {
    const onChange = vi.fn();
    const { result, rerender } = renderHook(
      (value: number | null) =>
        useControllableState<number | null>({
          value,
          defaultValue: 7,
          onChange,
        }),
      { initialProps: null as number | null },
    );
    act(() => result.current[1](5));
    expect(result.current[0]).toBeNull();
    rerender(0);
    act(() => {
      result.current[1](0);
      result.current[2]();
    });
    expect(result.current[0]).toBe(0);
    expect(onChange.mock.calls).toEqual([[5, null]]);
  });

  it('preserves function values and independent uncontrolled state', () => {
    const first = vi.fn();
    const next = vi.fn();
    const { result, rerender } = renderHook((value?: typeof first) =>
      useControllableState({ defaultValue: first, value }),
    );
    act(() => result.current[1](next));
    rerender(first);
    expect(result.current[0]).toBe(first);
    rerender(undefined);
    expect(result.current[0]).toBe(next);
    expect(first).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });
});
