# 25 · Tree 组件的两条遍历路径，键盘只走可见节点，勾选还要进入折叠分支

虚拟列表把完整记录与可见窗口拆开后，我们遇到一个相似的需求。客服在订单目录中按向下键，焦点应跳过折叠的子节点。此时勾选整个目录，子节点却必须一起勾上。如果用同一个可见数组处理两种操作，折叠状态就会意外改变勾选结果。

## 先做一个能暴露错误的例子

```tsx
import { Tree } from 'aideal-ui';
import 'aideal-ui/style.css';

const directories = [
  { key: 0, title: '订单', children: [
    { key: 1, title: '已支付' },
    { key: 2, title: '待发货' },
    { key: 3, title: '审计归档', disabled: true },
  ] },
  { key: 4, title: '仓库' },
];
export default function Folders() {
  return <Tree treeData={directories} checkable aria-label="导出范围"
    onCheck={(checked, info) => console.log(checked, info.halfCheckedKeys)} />;
}
```

先在折叠状态下点击订单文字。回调得到 0、1、2，节点 3 不参与。点击加号展开目录，取消「已支付」，回调只留下 2，半选集合中出现 0。重新折叠后，半选标识仍然存在。

## 一次建索引，再派生可见顺序

[rc-tree 的键盘处理](https://unpkg.com/rc-tree@5.13.1/es/Tree.js) 使用拍平后的节点序列移动活动项。[勾选传导逻辑](https://unpkg.com/rc-tree@5.13.1/es/utils/conductUtil.js) 还要处理层级关系和禁用状态。我们的 indexTree 按先序遍历构建 Map，键是业务 key，值包含父项引用和稳定于本次遍历的索引。树内的键必须全局唯一，即使当前分支处于折叠状态也会检查。

因为父项总先于子项访问，只要父项可见并且展开，当前节点就应进入 visible。根节点直接可见。这个序列负责 Home、End、上下键和单字符首字搜索。渲染时仍保留 treeitem 与 group 的嵌套层级，交给浏览器识别父子关系。这里没有接入上篇的虚拟窗口。若后续只渲染部分节点，还必须补充层级、同级数量、焦点节点的挂载保障，不能直接把树当成普通列表切片。

## 向下传递，再向上汇总

conduct 先按 Map 插入顺序扫描，若父项已勾选就让可操作的子项继承。再反向扫描，使每个节点都在子项计算完成后才汇总。所有可操作子项都选中，则父项全选；至少一个子项已选或半选，则父项半选。没有可操作子项时保留节点自身的状态。这里把禁用设为子树边界，后代一同锁定。独立勾选需求可以传 checkStrictly，跳过两次传播。

一个很隐蔽的错误发生在取消勾选时。已选集合为 {0, 1, 2}，如果只删除键 1，下一次向下传播时 0 又会把它补回来。实现先移除被取消项和它所有祖先的全选标记，再清理它的可操作后代。剩余分支依据当前结果重新汇总，父项才会正确变成半选。

## 焦点与选中状态分开

参考 [WAI-ARIA Tree View 键盘模式](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)，整棵树提供一个 Tab 停靠点，aria-activedescendant 指向活动节点。向右先展开，再进入首个子项。向左先折叠，叶子节点则返回父项。空格或回车确认，方向键不会改动勾选值。外部更新 expandedKeys 使当前节点消失时，沿父引用回退到可见祖先。

默认是单选模式，selectedKeys 只取第一项。checkable 开启后改用 checkedKeys 表达多选，节点的 aria-checked 还可以表达 mixed。两种交互各有受控和默认值入口。不能从 onCheck 参数推断真实导出权限，最终业务范围仍应在服务端校验。

## 验证边界

```sh
pnpm test tests/data-tree.test.tsx
pnpm check
```

自动化用例覆盖折叠勾选、禁用隔离、受控拒绝、焦点回退与重复键。键盘和读屏器仍需组合实测。这里按中等规模的内存目录设计，每次派生顺序和传导都可能扫描整棵树，递归深度随层级增长。尚未支持异步加载、拖放或极深链表。下一篇从目录中选中具体订单，把详情展示在卡片内，并处理多列信息的布局。
