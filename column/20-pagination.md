# 20 · Pagination 实战，删掉最后一条订单以后应该显示哪一页？

前面已经处理了组件如何接收用户输入。订单页多了一个约束。用户先翻到第 4 页，每页 10 条，共有 31 条。删除最后一条后，分页器停在第 4 页，列表却变成空白。只在翻页按钮里做越界保护，并不能解决后台刷新触发的变化。

这次我们要让分页器和列表**从同一个计算结果取值**。完成后再用这个能力接入可排序表格。

## 先写一个会出错的示例

```ts
const rows = Array.from({ length: 30 }, (_, i) => i + 1);
const requested = 4;
console.log(rows.slice((requested - 1) * 10, requested * 10)); // []
```

不少实现会在 useEffect 里检测越界并回写页码。这样首轮渲染仍然会展示空列表，受控模式下还可能触发一次额外网络请求。这里把「用户请求的页码」和「当前有效页码」分开。后者由纯函数 pageRange 计算，列表和分页器都使用它。

| 输入 | 有效页码 | 数组切片 | 用户看到的范围 |
| --- | --- | --- | --- |
| 31 条，请求第 4 页 | 4 | [30, 31) | 31–31 |
| 30 条，请求第 4 页 | 3 | [20, 30) | 21–30 |
| 0 条，请求第 4 页 | 1 | [0, 0) | 0–0 |

pages 至少为 1，以便空列表也能渲染稳定的导航结构。current 和 pageSize 必须为正的安全整数，total 允许 0。后端的 null、负数、浮点页长应该在接口适配层处理。把无效页长默默改成 10 会使前端和接口偏移量不一致，因此 pageRange 对非法数值抛出 RangeError。

## 可运行的删除实验

```tsx
import { useState } from 'react';
import { Pagination, pageRange } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Orders() {
  const [rows, setRows] = useState(() => Array.from({ length: 31 }, (_, i) => i + 1));
  const [query, setQuery] = useState({ page: 4, size: 10 });
  const { page, start, end } = pageRange(rows.length, query.page, query.size);
  return <>
    <ol start={start + 1}>
      {rows.slice(start, end).map(id => <li key={id}>订单 {id}</li>)}
    </ol>
    <button type="button" disabled={!rows.length}
      onClick={() => setRows(old => old.slice(0, -1))}>删除最后一条</button>
    <Pagination current={page} pageSize={query.size} total={rows.length}
      showSizeChanger showQuickJumper
      showTotal={(total, [first, last]) => `${first}–${last} / ${total}`}
      onChange={(page, size) => setQuery({ page, size })} />
  </>;
}
```

按一次删除，列表会展示第 21 到 30 条，上一页仍然可用。这里保留了请求第 4 页的意图。假如后来数据恢复到 31 条，用户又会回到第 4 页。如果产品要求永久留在第 3 页，就在删除成功时把 pageRange 的 page 一并写入业务状态。

服务端分页需要区别处理。total 来自接口，当前这批 records 已经被服务端切片，不能再按全局偏移量切一次。发生越界时，请求层应使用有效页码重新拉取对应数据，并取消或忽略旧请求。分页器没有网络层，无法代替应用判断响应是否过期。

## 为什么调整每页条数要传两个数字？

在 [Ant Design 5.24.5 的分页入口](https://github.com/ant-design/ant-design/blob/5.24.5/components/pagination/Pagination.tsx) 可以看到样式和本地化与页码计算分离。再看 [rc-pagination 5.1.0](https://unpkg.com/rc-pagination@5.1.0/es/Pagination.js) 的 changePageSize，可以发现改变每页条数可能同时影响页码。

沿用 current、pageSize 和 onChange(page, pageSize) 这组约定。假设当前在 80 条记录的第 8 页，每页从 10 改为 50，最多只剩 2 页。src/data/Pagination.tsx 中的 request 先计算出有效页码，再调用 onShowSizeChange(8, 50) 和 onChange(2, 50)。前者用于记录原页码，后者可以一次提交完整查询条件。两个事件都发请求会导致重复加载。当前实现按原页码向下收敛，没有实现跟踪第一条记录位置的锚定策略。

每个维度都可单独受控。省略 current 时由 defaultCurrent 初始化，省略 pageSize 时由 defaultPageSize 初始化。传了受控参数，就需要在 onChange 里显式更新它。为了避免转换模式时旧内部值重新出现，同一实例应保持控制方式不变。

## 一亿页只需要几个按钮

windowItems 先选出当前页附近连续 5 页，靠近两端时移动整个窗口。首尾各补 1 页。与窗口只差 1 个数字就直接补上，差得更远才放一个可跳转的省略按钮。最坏情况下有 5 + 2 + 2 个页码区域按钮，加上前后翻页一共 11 个。该上界与 total 无关，页长选项则与 pageSizeOptions 的数量有关。

当前页有 aria-current="page"，省略按钮的可访问名称明确给出目的页。所有按钮都显式指定 type="button"。快速跳转使用独立输入框，在组合输入期间忽略回车，完成后拦截默认提交，只接受正整数。嵌在搜索表单里时可以直接验证这个细节。多处分页器可通过 aria-label 区分，locale 可替换页码、按钮和跳转文案。

## 回归检查

```sh
pnpm test tests/data-pagination.test.tsx
pnpm check
```

先看受控调整页长的断言。父级尚未更新，页面仍应高亮 8，回调已经给出了 2。然后运行大数据用例，把最大页数改到一亿仍只有 11 个按钮。如果重构时有人使用 Array.from 生成所有页码再做切片，最终 DOM 数量可能没变，内存消耗却会暴涨。代码审查时还要检查循环上下界。

下一篇把这一批订单送到 Table。若先切片再排序，就会出现首页金额小于第二页最高金额的现象。我们需要给数据转换过程规定顺序。
