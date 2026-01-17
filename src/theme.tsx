import React, { createContext, useContext, useMemo } from 'react';
export const palettes = {
  light: {
    primary: '#1556c0',
    onPrimary: '#ffffff',
    text: '#172234',
    muted: '#526174',
    surface: '#ffffff',
    border: '#8694a8',
    danger: '#b42332',
    radius: '7px',
  },
  dark: {
    primary: '#93c5fd',
    onPrimary: '#12233b',
    text: '#f2f5fa',
    muted: '#b6c5d7',
    surface: '#151c28',
    border: '#67778e',
    danger: '#ff9ca8',
    radius: '7px',
  },
} as const;
export type Tokens = Record<keyof typeof palettes.light, string>;
export interface Config {
  mode: keyof typeof palettes;
  direction: 'ltr' | 'rtl';
  locale: 'zh-CN' | 'en-US';
  size: 'small' | 'middle' | 'large';
  disabled: boolean;
  tokens: Tokens;
}
const defaults: Config = {
  mode: 'light',
  direction: 'ltr',
  locale: 'zh-CN',
  size: 'middle',
  disabled: false,
  tokens: palettes.light,
};
const Context = createContext(defaults);
export const useConfig = () => useContext(Context);
export type ConfigProviderProps = React.PropsWithChildren<
  Partial<Omit<Config, 'tokens'>> & { tokens?: Partial<Tokens>; className?: string }
>;
export function tokenStyle(tokens: Tokens): React.CSSProperties {
  return Object.fromEntries(
    Object.entries(tokens).map(([k, v]) => [
      '--ai-' + k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()),
      v,
    ]),
  );
}
export function ConfigProvider({
  children,
  className,
  mode,
  direction,
  locale,
  size,
  disabled,
  tokens,
}: ConfigProviderProps) {
  const parent = useConfig();
  const value = useMemo<Config>(
    () => ({
      mode: mode ?? parent.mode,
      direction: direction ?? parent.direction,
      locale: locale ?? parent.locale,
      size: size ?? parent.size,
      disabled: disabled ?? parent.disabled,
      tokens: { ...(mode && mode !== parent.mode ? palettes[mode] : parent.tokens), ...tokens },
    }),
    [mode, parent, direction, locale, size, disabled, tokens],
  );
  return (
    <Context.Provider value={value}>
      <div
        dir={value.direction}
        lang={value.locale}
        data-ai-mode={value.mode}
        className={className}
        style={tokenStyle(value.tokens)}
      >
        {children}
      </div>
    </Context.Provider>
  );
}
