import * as React from 'react';

type Key<T> = Extract<keyof T, string>;
type Listener = () => void;
export type FormRules<T extends object> = {
  [K in Key<T>]?: (
    value: T[K],
    values: Readonly<T>,
    signal: AbortSignal,
  ) => string | undefined | Promise<string | undefined>;
};
export type FormErrors<T> = Partial<Record<Key<T>, string>>;
export type FormResult<T> =
  | { status: 'valid'; values: Readonly<T> }
  | { status: 'invalid'; errors: Readonly<FormErrors<T>> }
  | { status: 'stale' };

export interface FormStore<T extends object> {
  getFieldsValue: () => Readonly<T>;
  getFieldValue: <K extends Key<T>>(name: K) => T[K];
  getFieldError: (name: Key<T>) => string | undefined;
  setFieldValue: <K extends Key<T>>(name: K, next: T[K]) => void;
  subscribe: (name: Key<T>, listener: Listener) => () => void;
  resetFields: () => void;
  validateFields: (rules: FormRules<T>) => Promise<FormResult<T>>;
  cancelValidation: () => void;
}

/** All keys must be enumerable, own string keys present in initialValues. */
export function createFormStore<T extends object>(initialValues: T): FormStore<T> {
  const initial = Object.freeze({ ...initialValues });
  let values: Readonly<T> = initial;
  let errors = new Map<Key<T>, string>();
  const channels = new Map<Key<T>, Set<Listener>>();
  let active: AbortController | undefined;
  const names = Object.keys(initial) as Key<T>[];
  const requireField = (name: Key<T>) => {
    if (!Object.prototype.hasOwnProperty.call(initial, name))
      throw new Error('Unknown form field ' + name);
  };
  const notify = (keys: Iterable<Key<T>>) => {
    const listeners = new Set<Listener>();
    for (const key of keys) channels.get(key)?.forEach((fn) => listeners.add(fn));
    listeners.forEach((fn) => fn());
  };
  const cancelValidation = () => {
    const pending = active;
    active = undefined;
    pending?.abort();
  };
  const replace = (next: Readonly<T>, changed: Key<T>[]) => {
    values = next;
    const previous = errors;
    errors = new Map();
    cancelValidation();
    notify([...changed, ...previous.keys()]);
  };
  return {
    getFieldsValue: () => values,
    getFieldValue: (name) => {
      requireField(name);
      return values[name];
    },
    getFieldError: (name) => errors.get(name),
    setFieldValue(name, next) {
      requireField(name);
      if (!Object.is(values[name], next))
        replace(Object.freeze({ ...values, [name]: next }), [name]);
    },
    subscribe(name, listener) {
      requireField(name);
      const channel = channels.get(name) ?? new Set<Listener>();
      channels.set(name, channel);
      channel.add(listener);
      return () => {
        channel.delete(listener);
        if (!channel.size && channels.get(name) === channel) channels.delete(name);
      };
    },
    resetFields() {
      replace(
        initial,
        names.filter((key) => !Object.is(initial[key], values[key])),
      );
    },
    cancelValidation,
    async validateFields(rules) {
      cancelValidation();
      const run = new AbortController();
      active = run;
      const snapshot = values;
      try {
        const keys = Object.keys(rules) as Key<T>[];
        keys.forEach(requireField);
        const results = await Promise.all(
          keys.map(async (name) => {
            const rule = rules[name];
            const message = await rule?.(snapshot[name], snapshot, run.signal);
            return [name, message] as const;
          }),
        );
        if (active !== run) return { status: 'stale' };
        const previous = errors;
        errors = new Map();
        for (const [key, message] of results) if (message) errors.set(key, message);
        notify([...previous.keys(), ...errors.keys()]);
        if (active !== run) return { status: 'stale' };
        if (errors.size)
          return {
            status: 'invalid',
            errors: Object.freeze(Object.fromEntries(errors)) as FormErrors<T>,
          };
        return { status: 'valid', values: snapshot };
      } catch (error) {
        if (active !== run) return { status: 'stale' };
        run.abort();
        throw error;
      } finally {
        if (active === run) active = undefined;
      }
    },
  };
}

export function useForm<T extends object>(initialValues: T) {
  return React.useState(() => createFormStore(initialValues))[0];
}

export function useFormField<T extends object, K extends Key<T>>(form: FormStore<T>, name: K) {
  const subscribe = React.useCallback(
    (notify: Listener) => form.subscribe(name, notify),
    [form, name],
  );
  const read = () => form.getFieldValue(name);
  const readError = () => form.getFieldError(name);
  const value = React.useSyncExternalStore(subscribe, read, read);
  const error = React.useSyncExternalStore(subscribe, readError, readError);
  const setValue = React.useCallback(
    (next: T[K]) => form.setFieldValue(name, next),
    [form, name],
  );
  return { value, error, setValue };
}
