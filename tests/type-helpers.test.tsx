import { createContext, createRef, Component } from 'react';
import { expectTypeOf } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  Button,
  Input,
  Slider,
  Select,
  type GetProps,
  type GetProp,
  type GetRef,
  type SelectOption,
} from '../src';

test('Context, declared props, overloaded components and callable returns keep their types', () => {
  const Theme = createContext({ color: 'blue' });
  expectTypeOf<GetProps<typeof Theme>>().toEqualTypeOf<{ color: string }>();
  expectTypeOf<GetProp<typeof Theme, 'color'>>().toEqualTypeOf<string>();
  expectTypeOf<GetProp<typeof Select, 'options'>>().toEqualTypeOf<readonly SelectOption[]>();
  type Props = { value?: string | null; compute?: boolean | ((n: number) => Promise<number>) };
  expectTypeOf<GetProp<Props, 'value'>>().toEqualTypeOf<string>();
  expectTypeOf<GetProp<Props, 'compute', 'Return'>>().toEqualTypeOf<Promise<number>>();
  expectTypeOf<GetProp<Props, 'value', 'Return'>>().toBeNever();
  expectTypeOf<GetProps<'button'>>().toBeNever();
  type LinkOrButton = GetProps<typeof Button>;
  const submit: LinkOrButton = { htmlType: 'submit' };
  const anchor: LinkOrButton = { href: '#ok' };
  expect(submit.htmlType).toBe('submit');
  expect(anchor.href).toBe('#ok');
  const dual: GetProps<typeof Slider> = { range: true, value: [1, 5] };
  expect(dual.range).toBe(true);
  // @ts-expect-error A typo must not silently become any
  type Invalid = GetProp<typeof Input, 'vlaue'>;
  // @ts-expect-error A scalar cannot be passed to a pair of thumbs
  const impossible: GetProps<typeof Slider> = { range: true, value: 1 };
});
test('refs target the real control, including a class instance', () => {
  class Label extends Component<{ value: string }> {
    render() {
      return this.props.value;
    }
  }
  expectTypeOf<GetRef<typeof Label>>().toEqualTypeOf<Label>();
  expectTypeOf<GetProps<typeof Label>>().toEqualTypeOf<{ value: string }>();
  expectTypeOf<GetRef<typeof Select>>().toBeNever();
  expectTypeOf<GetRef<typeof Button>>().toEqualTypeOf<HTMLButtonElement | HTMLAnchorElement>();
  const input = createRef<GetRef<typeof Input>>();
  render(<Input ref={input} aria-label="收件人" />);
  input.current?.focus();
  expect(screen.getByRole('textbox')).toHaveFocus();
});
