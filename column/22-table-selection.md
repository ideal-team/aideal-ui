# 22 · 表格勾选不能只保存行号，跨页全选、半选和禁用行的实现

上篇给 Table 加上了先排序后切片的能力。现在打开第一页，勾选 A，把金额从小到大排。第一行已经是 B。假如组件保存的是 selectedIndexes = [0]，再点击批量退款，提交对象就错了。

这一篇只改表格的选择列。保留原有业务列、排序和分页的调用方式。核心要求是**表格怎么重排，选中的业务对象都不能跟着变**。

## 定义全选的边界

我们看了 [Ant Design 5.24.5 的 useSelection](https://github.com/ant-design/ant-design/blob/5.24.5/components/table/hooks/useSelection.tsx)，其中有按当前页筛选可操作记录、计算表头勾选状态、缓存已选记录等逻辑。AiDeal UI 采用按页切换、跨页保留键的约定。缓存行对象可能长时间保留旧的业务字段，因此这里仅保留键。需要让用户确认批量操作的最新明细时，应用可以再按键查询。

设 S 是全部已选键的集合，P 是当前页内**可操作**的键集合。表头只有以下几种情况。

| 当前条件 | 表头 | 点击后的集合 |
| --- | --- | --- |
| P 为空 | 禁用 | 保持 S |
| S 和 P 没有交集 | 未选 | S 与 P 的并集 |
| 只选了 P 的一部分 | 半选 | S 与 P 的并集 |
| P 已经全部选中 | 全选 | 从 S 中去掉 P |

如果直接写 selectable.every(key => selected.has(key))，空数组也会得到 true。src/data/useRowSelection.tsx 额外检查 count > 0，避免空表格或整页禁用时错误地显示已全选。禁用行不会参与页级切换，已选且禁用的项会被保留。

## 动手复现一次批量操作

```tsx
import { useState } from 'react';
import { Table, type TableKey } from 'aideal-ui';
import 'aideal-ui/style.css';

const orders = [
  { id: 'A', locked: false }, { id: 'B', locked: true },
  { id: 'C', locked: false }, { id: 'D', locked: false },
];
export default function Batch() {
  const [keys, setKeys] = useState<TableKey[]>([]);
  return <>
    <Table caption="可退款订单" rowKey="id" dataSource={orders}
      columns={[{ key: 'id', title: '单号', dataIndex: 'id' }]}
      pagination={{ defaultPageSize: 3 }}
      rowSelection={{
        selectedRowKeys: keys,
        onChange: next => setKeys(next),
        getCheckboxProps: row => ({
          disabled: row.locked,
          'aria-label': '选择订单 ' + row.id,
        }),
      }} />
    <output>已选 {keys.join('、') || '无'}</output>
    <button type="button" onClick={() => setKeys([])}>清空所有页</button>
  </>;
}
```

先点 A，表头应呈半选。点表头得到 A、C，B 始终不能勾选。翻到第二页勾选 D，回到第一页再按一次表头，输出应该只剩 D。这个交互明确区分了「清空本页」与「清空所有页」。

单选用 rowSelection.type = 'radio'。同一张表的单选按钮通过 useId 共享 name，避免页面上两个表格互相取消选择。单选每次用新集合替换旧集合，表头没有全选按钮。不要同时把多个初始键传给单选模式，组件只采用第一个。

## 半选为什么需要访问 DOM？

原生 checkbox 的 indeterminate 是 DOM 属性。给 JSX 传字符串 "mixed" 不能设置它。回调 ref 在节点提交到 DOM 时写入 mixed。这里还有一个细节。浏览器收到点击后会先清掉 indeterminate，再触发应用的处理逻辑。如果父级做权限检查并拒绝变更，受控组件可能根本没有下一次渲染。表头的 onChange 因此先把原来的半选状态恢复，随后以新一轮已提交的数据为准。测试特意模拟了父级不更新的情况。

## 服务端翻页不等于删除数据

假设 selectedRowKeys 有 A、D 两项，第二页的 dataSource 只有 D。组件无法判断 A 是被删除了，还是留在第一页。我们的 onChange(keys, availableRows) 保留跨页的全部键，第二个参数只包含本次 dataSource 内找到的记录，且遵循当前表格排序。两个数组不能按下标配对。切换租户、替换整个查询条件或删除订单时，业务方应主动清理受控选择。实际执行批量操作前还要由服务端重新校验对象状态和权限。

这也暴露了成本。设选中 k 条，每页 p 条，每次渲染重建集合并统计表头，需要处理 k + p 个条目。调用 onChange 时还会扫描当前数据源以获得可用记录。上百万条「选中全部搜索结果」不适合逐个传键。那类需求可以由后端保存查询快照，再传排除集合，需要独立的接口契约。

## 验证交互，而非样式类

```sh
pnpm test tests/data-selection.test.tsx tests/data-table.test.tsx
pnpm check
```

分别覆盖受控拒绝、全页禁用、跨页反选、排序后保留原键和单选替换。也要在浏览器里用 Tab 和空格走一遍，确认焦点落在预期控件上。下一篇把场景换成连续滚动的订单日志，重点解决显示成千上万条记录时的 DOM 成本。
