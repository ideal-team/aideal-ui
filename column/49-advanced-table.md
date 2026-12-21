# 49 · 一万条检索记录只挂载几行？给 VirtualTable 保留真实的表格结构

上篇的本地助手可以检索组件，先后两次查询也不会相互覆盖。如果要审查一万个历史匹配结果，逐条放进对话气泡就很难比较。我们回到前面做过的 Table 与 VirtualList，把每条记录变成一行。要求表头始终可见，滚动不丢焦点，而且读屏软件能知道正在阅读原列表里的第几行。

## 直接检查 DOM 数量

```tsx
import { VirtualTable } from 'aideal-ui';
import 'aideal-ui/style.css';

const rows = Array.from({ length: 10000 }, (_, id) => ({
  id, component: ['Button','Sender','Table'][id % 3], hits: id % 17
}));
export default function HistoryTable() {
  return <VirtualTable caption="检索历史" dataSource={rows} rowKey="id"
    height={200} rowHeight={40} overscan={2} minWidth={400} columns={[
      {key:'id', title:'序号', dataIndex:'id', width:100},
      {key:'component', title:'组件', dataIndex:'component'},
      {key:'hits', title:'匹配数', dataIndex:'hits', align:'end'}
    ]} />;
}
```

首屏 200 像素可以容纳 5 行，再多画下面 2 行。开发者工具里检查 tbody 中带 aria-rowindex 的行，应为 7 行。滚动到第 100 条记录附近，上下各加两行。如果起始位置刚好压住半行，范围还能多出一行。表头单独占 40 像素，height 指表体高度。

## 只复用计算，不复用节点

读 [Ant Design InternalTable](https://github.com/ant-design/ant-design/blob/5.24.5/components/table/InternalTable.tsx)，注意 virtual 分支与行高传递。我们的 VirtualList 返回 role=list 的 div，不能直接放进 tbody。于是抽出来复用之前的 virtualRange，渲染仍然走 table、thead、tbody 和 tr。表头使用 sticky，横向滚动和表体共享同一容器。列宽交给 colgroup 和固定布局，避免不同窗口里的长名称把其他列挤来挤去。

窗口外的内容用 aria-hidden 的占位行补高。前面有 100 行没画，每行 40 像素，顶部占位高度就是 4000。第一条实际数据的 aria-rowindex 等于数组下标加 2，因为序号从 1 开始，还有一行表头。aria-rowcount 包含表头。单元格内部限制为固定高度，溢出的文字截断。需要多行全文、行合并、跨行编辑或者打印时，优先使用普通 Table。此处按传入数据顺序展示，排序由调用方在窗口计算前完成。

## 一个不连续的窗口

如果第 0 行有个按钮获得了焦点，用户随后用滚轮移动到第 30 行，立即卸载第 0 行会使按钮失焦。我们把获得焦点的业务键记下来，按当前数据重新定位，再把它放到窗口之外单独渲染。这样原来连续的顶部占位就分成两段。测试中行高 30 像素，第 0 行之后到第 30 行之前只需 29 × 30 = 870 像素。忘记扣掉这一行会令滚动位置跳动。

该策略保留已聚焦元素，并没有为所有未挂载行实现跨窗口 Tab 导航。对连续键盘操作或全文查找有要求的页面可以传 virtual={false}，或使用分页表格。数据键索引在数据或 rowKey 变更时重新构建，消耗与总行数成正比。虚拟化主要减少挂载的节点数量，并不减少所有内存开销。

```sh
pnpm test tests/advanced-table.test.tsx
pnpm check
```

测试检查全局行号、滚动后替换为两行、焦点保留和关闭窗口化。真实浏览器还应检查缩放、sticky 与水平滚动。下一节把行换成树节点，折叠一个分支会改变所有后继行的序号，还可能直接隐藏当前活动项。
