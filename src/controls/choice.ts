import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export type ChoiceValue = string | number;
export type ChoiceOption<T extends ChoiceValue = ChoiceValue> =
  | T
  | {
      value: T;
      label: ReactNode;
      disabled?: boolean;
      id?: string;
      title?: string;
      required?: boolean;
    };

export type ChoiceGroupProps<T extends ChoiceValue> = Omit<
  ComponentPropsWithoutRef<'fieldset'>,
  'children' | 'onChange' | 'defaultValue'
> & {
  options: readonly ChoiceOption<T>[];
  legend?: ReactNode;
  vertical?: boolean;
  size?: 'small' | 'middle' | 'large';
};

export function choice<T extends ChoiceValue>(item: ChoiceOption<T>) {
  return typeof item === 'object' ? item : { value: item, label: item };
}
