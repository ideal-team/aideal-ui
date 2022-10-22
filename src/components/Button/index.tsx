import React, { FC, ButtonHTMLAttributes, AnchorHTMLAttributes, Children } from 'react';
import classNames from 'classnames';
import { getPrefixCls } from '../../utils';
import './button.scss';

export type ButtonType = 'default' | 'primary' | 'danger' | 'link' | 'ghost';

export type ButtonSize = 'small' | 'middle' | 'large';
export interface BaseButtonProps {
  /**
   * 设置按钮额外样式
   */
  className?: string;
  /**
   * 设置按钮类型
   */
  type?: ButtonType;
  /**
   * 设置按钮是否可用
   */
  disabled?: boolean;
  /**
   * 设置按钮大小
   */
  size?: ButtonSize;
  /**
   * children
   */
  children: React.ReactNode;
  /**
   * 设置按钮载入状态,默认为false
   * 因未接入图标库，暂不实现
   */
  // loading?: boolean;
  /**
   * 改变classname前缀
   */
  prefixCls?: string;
  /**
   * 设置点击事件
   */
  onClick?: Function;
  /**
   * 设置 button 原生的 type 值，可选值请参考 HTML 标准
   */
  htmlType?: 'button' | 'submit' | 'reset';
  /**
   * 设置按钮状态，优先级会大于type
   */
  status?: 'warning' | 'success' | 'info' | 'danger';
}

// button本身属性
type NativeButtonProps = BaseButtonProps & Omit<ButtonHTMLAttributes<HTMLElement>, 'type'>;
// link属性
type AnchorButtonProps = BaseButtonProps & Omit<AnchorHTMLAttributes<HTMLElement>, 'type'>;
// 只要有部分button和link属性即可
export type ButtonProps = Partial<NativeButtonProps & AnchorButtonProps>;

const Button: FC<ButtonProps> = (props) => {
  const {
    className,
    type = 'primary',
    disabled,
    // TODO 从全局 config 获取 prefixCls
    prefixCls: customizePrefixCls,
    size = 'middle',
    // loading,
    onClick,
    children,
    htmlType,
    status,
    ...restProps
  } = props;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement, MouseEvent>) => {
    // if (loading || disabled) {
    if (disabled) {
      e.preventDefault();
      return;
    }
    onClick && onClick(e);
  };

  const prefixCls = getPrefixCls('btn', customizePrefixCls);

  const classes = classNames(prefixCls, className, {
    [`${prefixCls}-${type}`]: type,
    [`${prefixCls}-${size}`]: size,
    [`${prefixCls}-${status}`]: status,
    // [`${prefixCls}-loading`]: loading,
    [`${prefixCls}-disabled`]: disabled,
  });

  if (type === 'link') {
    return (
      <a className={classes} onClick={handleClick} {...restProps}>
        {children}
      </a>
    );
  }
  return (
    <button
      className={classes}
      disabled={disabled}
      type={htmlType}
      onClick={handleClick}
      {...restProps}
    >
      {children}
    </button>
  );
};

export default Button;
