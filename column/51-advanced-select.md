# 51 · 从“东站”到“乙区 / 东站”，Select 和 TreeSelect 应该提交什么

上一篇的 VirtualTree 允许在目录里选中一个节点。现在把它放进订单表单，用户先输入“东站”，却看见两家同名门店。若直接让输入文字成为表单值，配送员仍然不知道应该去哪里。我们要区分检索文本、键盘活动项与真正提交的业务键。

## 把歧义露给用户看

```tsx
import { useState } from 'react';
import { Select, TreeSelect, Space, type TreeKey } from 'aideal-ui';
import 'aideal-ui/style.css';

const stores = [
  {key:'a', title:'甲区', children:[{key:0, title:'东站'}]},
  {key:'b', title:'乙区', children:[{key:1, title:'东站'}]}
];
export default function StorePicker() {
  const [key, choose] = useState<TreeKey|null>(null);
  return <Space wrap>
    <Select aria-label="配送方式" showSearch options={[
      {value:'normal', label:'普通配送'}, {value:'express', label:'加急配送'}
    ]} />
    <TreeSelect aria-label="门店" treeData={stores} showSearch allowClear
      value={key} onChange={choose} />
    <output>门店编号 {key ?? '未选择'}</output>
  </Space>;
}
```

打开门店面板，输入“东站”，应该看见两条带完整路径的结果。此时提交值仍为空。按向下键高亮甲区，再按回车，门店编号显示 0。清除后改走目录模式，按向下键把焦点交给树，用右方向键展开并进入子项，再按回车。两种交互最终都提交相同的业务键。

## 哪部分复用，哪部分保留独立语义

对照 [Select](https://github.com/ant-design/ant-design/blob/5.24.5/components/select/index.tsx) 与 [TreeSelect](https://github.com/ant-design/ant-design/blob/5.24.5/components/tree-select/index.tsx) 的选项结构和配置继承。这里共用按钮、清除操作、弹层和受控选择逻辑。普通模式用列表，目录模式复用上一章的 VirtualTree。输入非空搜索词后，将树投影成路径列表。逐项沿父引用向上收集标题，再反转拼接。若父节点被禁用，搜索结果也不能越过它。节点 key 必须在整棵树里唯一。

当前选择器只做单选。输入框是临时检索工具，关闭时销毁；业务键由 useControllableState 持有，不因筛选而改变。onSearch 适合获取候选或记录查询，onChange 才代表选择意图。与 AutoComplete 不同，自由输入不会变成合法选项。与 NativeSelect 不同，没有隐式表单字段，需要把 onChange 接入业务表单。按 Escape 返回按钮，Tab 离开整个控件才关闭面板，不能在按钮刚失去焦点时就关闭，否则搜索框无法获取焦点。

## 性能边界和回归验证

构造所有路径的成本与各节点深度之和成正比。目录使用窗口化，检索后的结果仍会完整渲染。面对极深目录或命中上万项的场景，应当限制候选数量、延迟构造路径或交给服务端检索。面板采用局部定位，使用前先检查祖先裁剪。

```sh
pnpm test tests/advanced-select.test.tsx
pnpm check
```

测试验证禁用祖先、按键选择、空值受控拒绝和焦点返回。把两家店的业务 key 都改为 0，会在建索引时失败。但如果业务主键只在所属区域内唯一呢？下一章用 Cascader 保存完整路径，让两家分属不同地区的零号店可以共存。
