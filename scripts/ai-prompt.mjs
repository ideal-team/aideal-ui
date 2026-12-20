const acceptance = {
  Select: '确认只能提交候选值，编号 0 可被选中。区分单选与多选，验证清空后的值。',
  AutoComplete: '确认输入不在候选项中的文本后仍能保留原值，并验证键盘选择和清空。',
  Table: '用稳定的业务行键，验证排序、筛选和翻页之后仍然选中正确的记录。',
  Button: '区分链接和提交按钮。验证键盘激活，以及禁用或加载时不会重复提交。',
  Modal: '验证打开时的焦点、Escape 关闭和关闭后焦点回到触发器。',
};

export function promptFor(version, item, task) {
  const groups = item.props.flatMap((fields, index) =>
    fields.length
      ? [
          item.props.length > 1 ? '重载 ' + (index + 1) : '组件属性',
          ...fields.map(
            (p) =>
              p.name +
              (p.required ? '' : '?') +
              ': ' +
              p.type +
              (p.description ? '  // ' + p.description : ''),
          ),
        ]
      : [],
  );
  return [
    '用 aideal-ui@' + version + ' 和 React 19 写一个 TypeScript 组件。',
    task ? '需求：' + task : '任务：使用 ' + item.name + ' 实现以下交互。',
    item.name + ' · ' + item.description,
    '应用入口引入一次 import "aideal-ui/style.css"。',
    item.members.length
      ? '关联成员：' + item.members.map((name) => item.name + '.' + name).join('、')
      : '',
    groups.length ? '\n可用属性（? 表示可选，原生属性已节选）' : '',
    item.props.length > 1 ? '同一次调用只能选用一个重载。' : '',
    ...groups,
    item.example ? '\n参考示例\n' + item.example.trim() : '',
    '\n验收要求',
    acceptance[item.name] ?? '对照需求验证主要交互与边界状态，并为关键行为补充测试。',
    '只用当前版本声明支持的属性。运行消费项目的 TypeScript 类型检查和相关测试，说明未验证的部分。',
    '源码：' + item.file,
  ]
    .filter(Boolean)
    .join('\n');
}
