const getPrefixCls = (suffixCls?: string, customizePrefixCls?: string) => {
  if (customizePrefixCls) return customizePrefixCls;
  return suffixCls ? `aideal-${suffixCls}` : 'aideal';
};

export { getPrefixCls };
