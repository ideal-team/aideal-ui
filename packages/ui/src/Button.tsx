import {useConfig} from './config.js'
import type { MouseEventHandler } from 'react';

export type ButtonProps = {
  children: string;
  htmlType?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

export function Button({ children, htmlType = 'button', disabled, onClick }: ButtonProps) {
  // 只有明确写出 htmlType="submit" 时，这个按钮才负责提交表单。
  const config = useConfig()
  return (
    <button type={htmlType} className="ad-button" disabled={disabled ?? config.disabled} onClick={onClick}>
      {children}
    </button>
  );
}
