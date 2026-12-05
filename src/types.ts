import type { Component, Context, ReactNode, Ref } from 'react';

// Preserve both signatures of Button and Slider. Ordinary single signatures infer A = B.
type CallableProps<T> = T extends {
  (props: infer A): ReactNode;
  (props: infer B): ReactNode;
}
  ? A | B
  : never;

/** Infer component props or a Context value, or use an existing props object directly. */
export type GetProps<T> =
  T extends Context<infer Value>
    ? Value
    : T extends abstract new (...args: never[]) => Component<infer P, any>
      ? P
      : T extends (...args: never[]) => unknown
        ? CallableProps<T>
        : T extends object
          ? T
          : never;
type Keys<T> = T extends unknown ? keyof T : never;
type Field<T, K> = T extends unknown ? (K extends keyof T ? NonNullable<T[K]> : never) : never;
type Returns<T> = T extends (...args: never[]) => infer Result ? Result : never;

/** Non-nullable single prop. Use 'Return' to select only the callable branches. */
export type GetProp<
  T,
  K extends Keys<GetProps<T>>,
  Mode extends 'Return' | undefined = undefined,
> = Mode extends 'Return' ? Returns<Field<GetProps<T>, K>> : Field<GetProps<T>, K>;
type Instance<T> = T extends Ref<infer R> ? R : never;
/** The instance exposed through a ref. Components with no ref yield never. */
export type GetRef<T> = T extends abstract new (...args: never[]) => infer Value
  ? Value
  : Instance<Exclude<Field<GetProps<T>, 'ref'>, string>>;
