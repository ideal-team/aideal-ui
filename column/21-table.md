# 21 · Table 实战，为什么第一页永远看不到最大的一笔订单？

上一章确定了分页的有效区间。把表格接上以后，先用四条金额为 50、10、90、10 的订单做实验。每页显示两条，按金额降序排列。若先切片，第一页只有 50 与 10，在页内再怎么排都看不到 90。这个故障从截图上很难发现，因为每一页的金额确实都在递减。

## 先确定转换顺序

沿着 [Ant Design 的 InternalTable](https://github.com/ant-design/ant-design/blob/5.24.5/components/table/InternalTable.tsx) 查找 sortedData 和 pageData，可以看到排序发生在本地分页之前。继续读 [useSorter](https://github.com/ant-design/ant-design/blob/5.24.5/components/table/hooks/useSorter.tsx)，还有多列优先级、子树排序等额外成本。我们先交付扁平数据、单列排序和可选分页，这三项有明确的可观察行为。

1. 为每行计算业务键，提前检查重复或缺失。
2. 依据当前列的比较函数排序，保留原数组。
3. 用 pageRange 计算有效切片，最后才渲染单元格。

```tsx
import { Table, type TableColumn } from 'aideal-ui';
import 'aideal-ui/style.css';

type Order = { id: string; amount: number };
const rows = [
  { id: 'A', amount: 50 }, { id: 'B', amount: 10 },
  { id: 'C', amount: 90 }, { id: 'D', amount: 10 },
];
const columns: TableColumn<Order>[] = [
  { key: 'id', title: '编号', dataIndex: 'id' },
  {
    key: 'amount', title: '金额', align: 'end',
    sorter: (a, b) => a.amount - b.amount,
    render: row => row.amount + ' 元',
  },
];
export default function Orders() {
  return <Table caption="订单" rowKey="id" dataSource={rows}
    columns={columns} pagination={{ defaultPageSize: 2 }} />;
}
```

第一次激活金额表头会看到 B 和 D。再次激活，结果为 C 和 A。翻到第二页，第三次激活取消排序，应看到 C 和 D。这里刻意保留了页码。如果需求是每次排序都回到首页，把 pagination.current 提升到父级，再在 onSortChange 里把它设为 1。

## 不可变数据与排序的开销

src/data/Table.tsx 的 toRows 把输入数组映射成带键的行。排序直接作用在这份新数组上。假如对 dataSource 原地 sort，取消排序后无法恢复原顺序，其他引用同一个数组的图表也会被修改。比较函数仍然收到原始行对象，因此业务代码也必须遵守不可变约定。

比较相等的两个数时返回 0，稳定排序可以保留 B、D 的相对顺序。对涉及金额的业务，比较器应使用已经过业务校验的最小货币单位或精确十进制值。不要先把金额格式化成含币符的展示字符串，再按字典序比较。

计算行键和检查重复需要扫描全部 n 行。额外数组与 Set 的空间都是 O(n)。比较排序的具体开销取决于运行时和数据分布。useMemo 缓存的依赖是输入数组、行键、当前比较器和方向。示例把静态列提到组件外部，普通翻页不需要重新生成比较器。用一万条记录测试时，可以暂时给比较器加计数，比较切换方向与单纯翻页的调用量。React 会根据需要重新计算缓存，正确性不依赖缓存命中。

## 为什么 render 的第一个参数是整条记录？

dataIndex 限制在 keyof T 内。对于复杂数据用 render(record, pageIndex) 获取完整类型，避免把所有字段值混成一个联合类型。这和 Ant Design 的 render(value, record, index) 不同。迁移时把原来访问第二个参数的表达式改为访问第一个参数。pageIndex 从 0 开始，指当前页内的位置。它无法充当跨页的稳定标识。

类型层还约束了 rowKey。如果某个字段可能是数组或 undefined，它就不能直接当作行键。确有复合主键时传函数，生成业务上唯一的字符串。渲染时键包含类型前缀，从而区分数字 1 和字符串 '1'。重复键在服务端渲染阶段就会显式报错，避免用户操作时才出现错行。

## 远端排序不能再排一次本页

后端已经排好序时把 sorter 写成 true。这样表头仍然可操作，组件会发出 onSortChange，但不改变输入顺序。用 sort={null} 表示受控的无排序状态，省略 sort 才启用内部状态。服务器分页请独立放置 Pagination，并省略 Table 的 pagination 或传 false。若还传入本地分页配置，会对已经截断的结果再次切片。

可访问性也有两部分。原生 table 通过 caption 获得名称，可排序列在 th 内部使用 button，因此空格、回车都能触发。当前排序方向由 th 的 aria-sort 表达，箭头只做视觉提示。loading 会锁住内置排序和分页，并通过 aria-busy 表明结果尚未完成。自定义 render 中的业务操作仍由调用方决定是否禁用。

## 用顺序断言检验设计

```sh
pnpm test tests/data-table.test.tsx
pnpm check
```

把 rows.slice 临时移到排序前面，首个用例应当失败。若只断言箭头朝向，这个错误就能通过测试。接下来我们还要回答另一个跟顺序有关的问题。选中 A，排序后它到了另一页，选中状态应该跟着位置还是跟着订单？
