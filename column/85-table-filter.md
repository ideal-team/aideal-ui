# 85 · 用 Table 列筛选复核配送订单，让排序、分页和跨页勾选一起工作

上一篇从组件参数里提取了输入框和门店选项的类型。现在复核工具栏下面有一张订单表。运营人员先选配送站点，再查已发货订单，按金额从低到高依次复核。期间还要记住最开始勾选的一笔订单。

这次把需求拆成两个问题。每一列有哪些可用条件，当前条件决定了哪些行可以进入本页。第一个问题交给 TableColumn 和 GetProp，第二个问题放进第 21 篇的排序和分页过程。

## 做一张可以交叉筛选的复核表

```tsx
import { useState } from 'react';
import { Table } from 'aideal-ui';
import type { GetProp, TableColumn, TableProps, TableKey } from 'aideal-ui';
import 'aideal-ui/style.css';

type Order = { id: string; area: number; sent: boolean; amount: number };
const orders: Order[] = [
  { id: 'A', area: 0, sent: false, amount: 50 },
  { id: 'B', area: 1, sent: false, amount: 10 },
  { id: 'C', area: 0, sent: true, amount: 90 },
  { id: 'D', area: 0, sent: true, amount: 5 },
  { id: 'E', area: 1, sent: true, amount: 30 },
];
const stations: GetProp<TableColumn<Order>, 'filters'> = [
  { text: '东站', value: 0 }, { text: '西站', value: 1 },
];
type OnFilterChange = GetProp<TableProps<Order>, 'onFilterChange'>;
type Conditions = Parameters<OnFilterChange>[0];

export default function ReviewOrders() {
  const [conditions, apply] = useState<Conditions>({});
  const [keys, choose] = useState<TableKey[]>([]);
  const columns: TableColumn<Order>[] = [
    { key: 'id', title: '单号', dataIndex: 'id' },
    {
      key: 'area', title: '站点', filters: stations, defaultFilteredValue: [0],
      onFilter: (value, row) => row.area === value,
      render: row => row.area === 0 ? '东站' : '西站',
    },
    {
      key: 'sent', title: '发货', filterMultiple: false,
      filters: [{ text: '待发货', value: false }, { text: '已发货', value: true }],
      filteredValue: conditions.sent ?? null,
      onFilter: (value, row) => row.sent === value,
      render: row => row.sent ? '已发货' : '待发货',
    },
    {
      key: 'amount', title: '金额', dataIndex: 'amount', align: 'end',
      sorter: (a, b) => a.amount - b.amount,
    },
  ];
  return <>
    <Table caption="配送订单复核" rowKey="id" dataSource={orders} columns={columns}
      onFilterChange={next => apply(next)}
      pagination={{defaultPageSize: 2, showTotal: n => '共 ' + n + ' 笔'}}
      rowSelection={{selectedRowKeys: keys, onChange: next => choose(next)}} />
    <output>已选 {keys.join('、') || '无'}</output>
  </>;
}
```

先在第一行勾选 A。打开站点筛选，保留东站并勾选西站，点击“确定”。再打开“发货”，选择“已发货”并确认。点击金额表头一次，最后使用“全选本页”。每一步都有可核对的结果。

| 操作完成后 | 匹配数 | 第一页 | 已选业务键 |
| --- | ---: | --- | --- |
| 默认东站，勾选 A | 3 | A、C | A |
| 东站和西站 | 5 | A、B | A |
| 同时要求已发货 | 3 | C、D | A |
| 金额升序 | 3 | D、E | A |
| 全选本页 | 3 | D、E | A、D、E |

打开“发货”再点“清除”。两个站点仍然生效，金额排序保留，翻到第二页会看到 E 和 A 都已勾选。

## 从列声明推导业务类型

对照 [Ant Design Table 的列参数](https://ant.design/components/table/)和[筛选状态实现](https://unpkg.com/antd@6.7.0/es/table/hooks/useFilter/index.js)，filters 用 text 展示名称，value 保存业务值。filterMultiple 默认允许同一列选多个值，设为 false 时使用一组原生单选框。

示例里的 stations 直接从 `TableColumn<Order>` 提取 filters。GetProp 移除了可选字段上的 undefined，所以这份变量能直接交给需要选项数组的业务函数。再从 TableProps 取出 onFilterChange，用 Parameters 取第一个参数，就得到以列键索引的条件对象。第二个参数是本次修改的列键，可以用于记录交互日志。

东站的编号是 0，待发货的状态是 false。两个值都能进入筛选条件。显示文字、DOM 属性和真实业务值各有用途，筛选时使用真正的 value。即使一个接口返回数字 0，另一个接口返回字符串 "0"，Set 也能保留它们各自的身份。

## 从面板草稿到已采用的条件

打开 src/data/tableFilter.tsx。面板弹出时复制当前列的选择，勾选操作先更新这份草稿。点击确定提交草稿，清除则直接提交这一列的空条件。按 Escape 或点击外部会取消草稿。用键盘打开时，焦点优先落到已选的可用选项。空格切换复选框，方向键移动单选项，Enter 确认并把焦点还给对应的筛选按钮。

站点列采用 defaultFilteredValue，第一次挂载时记录东站，后续由组件维护。发货列采用 filteredValue，明确传入 null 代表由父级控制且当前不限状态。每次修改会向 onFilterChange 提交所有筛选列的新快照。清除发货列时，会得到 `{ area: [0, 1], sent: null }`，第二个参数是 sent。

父级可以先校验权限，再决定是否写回发货条件。Table 依据实际收到的条件计算页码。采用新条件时，内部页码回到第一页。若父级继续保留原条件，页码与数据保持原样。显式传入 pagination.current 时，业务方可以把页码和查询条件放在同一次更新中处理。

## 四个步骤计算当前页

先对完整数据执行 rowKey，检查每笔订单的身份。随后，同列的多个值用 some 组合，只要任意一个值通过 onFilter，这一列就匹配。不同列用 every 组合，所有启用的本地条件都要通过。接着只对匹配的记录运行比较函数，最后把匹配数交给 pageRange 计算切片。

以上表为例，已发货记录是 C、D、E。升序比较的输入金额为 90、5、30，结果为 5、30、90。取前两笔得到 D 和 E。分页器的总数为 3，第二页只剩 C。这个顺序也适用于服务端渲染。

第 22 篇的勾选集合继续保存业务键。表头只切换本页符合条件且允许勾选的行。rowSelection.onChange 的第一个参数含全部保留键，第二个参数按当前顺序给出匹配结果中可取得的已选记录。例子最后一次全选时，前者含 A、D、E，后者能读到 D 和 E。批量复核时按第一份键列表查询所有待操作对象，可以让用户核对完整范围。

## 在业务项目里运行与验收

```sh
pnpm exec vitest run tests/data-table-filter.test.tsx tests/data-table.test.tsx tests/data-selection.test.tsx
pnpm build
pnpm demos
pnpm consumer
```

测试会检查比较器收到的每条记录是否满足当前筛选，还会覆盖清除单列、受控条件、分页回到首页、禁用项、键盘取消与全选本页。需要后端筛选时，给列保留 filters 和 filteredValue，省略本地 onFilter。用 onFilterChange 组织请求，将后端返回的当前页交给 Table，分页器独立使用服务端总数。这样同一组列选项也能用于远端查询。

最后把构建生成的组件包安装进独立的 React 项目，引入 aideal-ui/style.css 和上面的示例。照表完成五步操作，再用键盘清除发货条件。确认筛选结果、分页总数和勾选业务键一致，就能将这张表接入实际的订单复核流程。
