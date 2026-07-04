# 50 · VirtualTree 只有四行可见，如何让键盘跳到第两千个节点

上一节的虚拟表格会额外挂载一个已聚焦的操作按钮。组件目录同样有焦点需求，又多了一层变化。按 End 后光标停在最后一个叶子上，若父组件突然收起整个目录，这个叶子就不在可见序列里了。我们需要给键盘一个明确的返回位置。

## 先做一次跨窗口操作

```tsx
import { useState } from 'react';
import { VirtualTree } from 'aideal-ui';
import 'aideal-ui/style.css';

const treeData = [{key:'all', title:'组件目录',
  children:Array.from({length:2000}, (_,key)=>({key, title:'文档 '+key}))}];
export default function Catalog() {
  const [current, setCurrent] = useState('未选中');
  return <>
    <VirtualTree aria-label="文档导航" treeData={treeData} defaultExpandAll
      itemHeight={32} height={128} overscan={0}
      onSelect={(keys,node)=>setCurrent(keys.length?node.title:'未选中')} />
    <p>最近选择 {current}</p>
  </>;
}
```

Tab 进入目录，按 End，焦点轮廓应移动到“文档 1999”。再按 Enter 提交选择，按左方向键回到父级，再按一次收起。最近选择仍然是原来的文档。当前键盘位置和被选中的业务值是两件不同的事情。

## 两个索引各做一次工作

参考 [Ant Design Tree 的虚拟化开关与行高](https://github.com/ant-design/ant-design/blob/5.24.5/components/tree/Tree.tsx)，继续使用前文的 TreeNode、expandedKeys 和 selectedKeys。打开 src/advanced/VirtualTree.tsx。第一轮用显式栈做前序遍历，同级节点倒序推栈，取出时自然恢复原顺序。每个条目记录父引用、祖先禁用状态、深度、同级序号和同级总数。若同一个业务键出现两次，活动位置就会有歧义，直接拒绝。

第二轮按展开集合过滤。一个条目只有父级本身可见且展开才有资格进入序列。这样无需为每一行都重新遍历祖先。用 location 记录业务键到可见下标的映射。活动键不在表里时，沿父引用回退到最近可见祖先。如果记录已经被移除，则落到首行。节点身份用业务键，不能用会随折叠变化的行号。复用前文的 virtualRange，单纯滚动只需创建窗口内的元素。重新展开仍然要扫描索引，频繁修改的大型树需要另外评估这部分成本。

## 不能只留下一个 ID

树容器一直持有 DOM 焦点，aria-activedescendant 指向活动节点。若滚轮使它滚出窗口，继续渲染该节点，保证引用有效。按键导航时计算目标行首尾，只在越过视口时调整 scrollTop。手指滚动时不应该强行滚回活动节点，所以调整位置的 effect 不依赖每次滚动得到的 top。

每个条目同时带 aria-level、aria-posinset 和 aria-setsize。上面最后一个叶子的同级序号应是 2000，树根不计入这一层，窗口只展示四行也不会改变这个数字。本版用于单选目录，保留方向键、Home、End、Enter 和空格。多选联动继续使用前文的 Tree。固定行高要求标题单行显示，不适合放置复杂交互面板。

```sh
pnpm test tests/advanced-tree.test.tsx
pnpm check
```

试着删除窗口外活动行的补绘逻辑，滚动用例会发现对应 ID 不再存在。再从外层收起分支，确认活动 ID 已经回退。下一节将列表和树放进选择器，看看输入搜索词与提交一个选项为什么要分别管理。
