import { FormList } from './FormList';
import * as React from 'react';
import { cx } from '../cx';
import { useConfig } from '../theme';
import { useClientLayoutEffect } from './field';
import {
  useForm,
  useFormField,
  type FormRules,
  type FormStore,
  type FormErrors,
} from './formStore';

const Parent = React.createContext<object | null>(null);
export type FormProps<T extends object> = Omit<
  React.ComponentPropsWithoutRef<'form'>,
  'onSubmit' | 'onSubmitCapture' | 'action' | 'onError'
> & {
  form: FormStore<T>;
  rules?: FormRules<T>;
  onFinish: (values: Readonly<T>) => void | Promise<void>;
  onFinishFailed?: (errors: Readonly<FormErrors<T>>) => void;
  onError?: (cause: unknown) => void;
};

function FormRoot<T extends object>({
  form,
  rules = {},
  onFinish,
  onFinishFailed,
  onError,
  onReset,
  className,
  children,
  ...attrs
}: FormProps<T>) {
  const { locale } = useConfig();
  const token = React.useRef<object | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const element = React.useRef<HTMLFormElement>(null);
  useClientLayoutEffect(() => {
    setBusy(false);
    setFailed(false);
    return () => {
      token.current = null;
      form.cancelValidation();
    };
  }, [form]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    const cancelled = event.defaultPrevented;
    event.preventDefault();
    if (cancelled || token.current) return;
    const attempt = {};
    token.current = attempt;
    setBusy(true);
    setFailed(false);
    try {
      const result = await form.validateFields(rules);
      if (token.current !== attempt || result.status === 'stale') return;
      if (result.status === 'invalid') {
        onFinishFailed?.(result.errors);
        return;
      }
      await onFinish(result.values);
    } catch (error) {
      if (token.current === attempt) {
        setFailed(true);
        onError?.(error);
      }
    } finally {
      if (token.current === attempt) {
        token.current = null;
        setBusy(false);
      }
    }
  };

  return (
    <form
      noValidate
      {...attrs}
      className={cx('ai-form', className)}
      aria-busy={busy}
      ref={element}
      onSubmit={submit}
      onReset={(event) => {
        onReset?.(event);
        const target = event.currentTarget;
        queueMicrotask(() => {
          if (event.nativeEvent.defaultPrevented || element.current !== target) return;
          form.resetFields();
          setFailed(false);
        });
      }}
    >
      <Parent.Provider value={form}>{children}</Parent.Provider>
      {failed && (
        <div className="ai-form-error" role="alert">
          {locale === 'zh-CN'
            ? '提交遇到问题，请确认结果后再试。'
            : 'Submission failed. Check the result before retrying.'}
        </div>
      )}
    </form>
  );
}

type FieldBinding<V> = {
  value: V;
  setValue: (next: V) => void;
  error?: string;
  control: {
    id: string;
    name: string;
    'aria-describedby'?: string;
    'aria-invalid'?: boolean;
    'aria-required'?: boolean;
  };
};
export interface FormItemProps<T extends object, K extends Extract<keyof T, string>> {
  form: FormStore<T>;
  name: K;
  id?: string;
  label: React.ReactNode;
  hint?: React.ReactNode;
  required?: boolean;
  className?: string;
  children: (binding: FieldBinding<T[K]>) => React.ReactNode;
}

export function FormItem<T extends object, K extends Extract<keyof T, string>>({
  form,
  name,
  id,
  label,
  hint,
  required,
  className,
  children,
}: FormItemProps<T, K>) {
  const parent = React.useContext(Parent);
  const generated = React.useId();
  const field = useFormField(form, name);
  if (parent && parent !== form) throw new Error('Form.Item must use the same store as Form');
  const input = id ?? generated;
  const description = cx(hint != null && input + '-hint', field.error && input + '-error');
  const control = {
    id: input,
    name,
    'aria-describedby': description || undefined,
    'aria-invalid': field.error ? true : undefined,
    'aria-required': required,
  };
  return (
    <div className={cx('ai-form-item', className)}>
      <label htmlFor={input}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children({ ...field, control })}
      {hint != null && (
        <div className="ai-form-hint" id={input + '-hint'}>
          {hint}
        </div>
      )}
      {field.error && (
        <div role="alert" className="ai-form-error" id={input + '-error'}>
          {field.error}
        </div>
      )}
    </div>
  );
}
export const Form = Object.assign(FormRoot, { Item: FormItem, List: FormList, useForm });
