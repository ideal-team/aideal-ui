# 76 · 给订单选多个配送点，如何让标签、键盘和提交值始终一致？

第 75 篇复查了水印遮挡下的按钮。把核对订单的按钮移出来以后，再看这张单据。一笔订单可能同时由两个仓库发货，地址簿里还有两个同名的东站。第 51 篇的单选只能保存一个编号。把结果改成数组，搜索时又冒出一个问题。输入“西站”之后，之前选择的东站该怎么办？

## 在界面上做一次交叉验证

对照 [Ant Design Select](https://ant.design/components/select/) 的 mode 和 [TreeSelect](https://ant.design/components/tree-select/) 的 multiple。两者在多选时默认开启搜索。这里让仓库使用非受控数组，让站点接受父级回写，同时把两者放进原生表单。

```tsx
import { useState } from 'react';
import { Button, Select, TreeSelect, type TreeKey } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function DeliveryStops() {
  const [stops, choose] = useState<TreeKey[]>([0]);
  const [receipt, save] = useState('');
  return <form style={{display:'grid', gap:12, minWidth:0}} onSubmit={e => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    save(JSON.stringify({
      warehouses: data.getAll('warehouse'),
      stops: data.getAll('stop')
    }));
  }}>
    <Select aria-label="发货仓" mode="multiple" name="warehouse" allowClear
      defaultValue={['A']} options={[
        {value:'A', label:'一号仓'}, {value:'B', label:'二号仓'},
        {value:'C', label:'维修中', disabled:true}
      ]} />
    <TreeSelect aria-label="配送点" multiple name="stop" allowClear
      value={stops} onChange={choose} treeData={[
        {key:'n', title:'北区', children:[{key:0, title:'东站'}]},
        {key:'s', title:'南区', children:[{key:1, title:'东站'}, {key:2, title:'西站'}]}
      ]} />
    <div>业务键 {JSON.stringify(stops)}</div>
    <Button htmlType="submit" type="primary">核对配送</Button>
    <output style={{overflowWrap:'anywhere'}}>{receipt || '尚未提交'}</output>
  </form>;
}
```

展开配送点，输入“西站”，按向下键、回车和 Escape。此时“北区 / 东站”和“南区 / 西站”各有一个标签。点击“核对配送”，检查业务键是 `[0,2]`，回执中 stop 对应的数组却是 `["0","2"]`。再移除第一个标签并重新提交，查看两个地方是否都只剩下西站。

## 先让类型排除四种矛盾

旧代码用 null 清空单选。若把 value 放宽成单值、数组和 null 的联合，调用者每次使用 onChange 都得自己判断模式。更严重的是，调用者可能在多选模式传入 0，也可能在单选模式传入数组。将 mode 或 multiple 作为判别字段，TypeScript 就能根据 JSX 推断出回调里的参数类型。

| 入口 | 受控值 | 清空可移除项后的空值 | 错误示例 |
| --- | --- | --- | --- |
| Select 默认 | 单个键或 null | null | 传数组 |
| Select 的 mode 为 multiple | 只读键数组 | [] | 传单个键 |
| TreeSelect 默认 | 单个键或 null | null | 传数组 |
| TreeSelect 的 multiple 为真 | 只读键数组 | [] | 传 null |

不传 value 时组件读取 defaultValue，之后在内部维护值。传入 value 时，点击候选只向父组件提议新数组。父组件如果拒绝，标签、aria-selected 和隐藏表单字段都应保持原样。输入数组允许冻结，回调收到新数组，调用方不用在原对象上执行 splice。切换模式会重新建立选择器的局部状态，业务需要保留旧值时应在父级显式转换。

## 为什么不能从搜索结果反推标签

打开 src/advanced/Select.tsx。Picker 从完整业务键建立有序集合，筛选只影响候选列表。查不到某个键的标题时先显示键本身，这样远程数据暂时换页时，用户仍看得见自己的选择。树状搜索复用第 51 篇的路径标题和祖先禁用判断，切换到树视图时则把完整选择集交给 VirtualTree。

多选的父节点和子节点彼此独立，选择父节点不会自动选中后代。需要父子联动的复选框请看 Tree。已选项目后来被禁用时，本库保留其标签和已存的业务值。标签没有移除按钮，清除和退格也跳过它。整组被禁用则不参与原生表单提交。选项是否可操作与服务端是否接受历史值仍需分别判断。

原生表单里每个键写入一个同名隐藏字段。get 只能取到第一项，getAll 才能取得完整数组。空选时不产生该字段。数字 0 和字符串 "0" 可以在组件中并存，转成原生表单文字以后无法再区分。接口依赖类型时，应直接使用受控值或 Form 的提交快照。第 11 篇的 Form.Item 绑定方式见 tests/multiple-select.test.tsx。

## 键盘操作要区分三个位置

参考 [WAI-ARIA 的列表框](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)和[树视图](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)。多选容器声明 aria-multiselectable，选项分别维护 aria-selected。移动活动项并不改变已选集合。读屏还可以从状态区获知选中数量。

- 焦点在搜索框内，方向键导航，回车切换当前项，空格仍可输入。查询非空时，退格只编辑文字。空查询的退格移除最后一个可移除项，组合输入和长按重复事件不会连续删除标签。
- 不显示搜索框时，列表支持 Home、End 和空格。目录模式下，从搜索框按向下键进入树，再用左右键展开或收起。多选保持面板打开，Escape 关闭并返回触发器。
- 焦点在清除或标签按钮上，Enter 交给原生按钮。若外层统一拦截所有回车，使用键盘的人就可能选中面板中的另一项。移除后回到稳定的触发器，避免焦点随标签一起消失。

第 72 篇修过的锁定行为也要保留。面板开启时临时禁用，再次允许编辑，旧查询与高亮都不能重现，已选键则应保留。

## 把反例交给编译器和自动化测试

```sh
pnpm test tests/multiple-select.test.tsx tests/advanced-select.test.tsx tests/advanced-tree.test.tsx tests/search-lifecycle.test.tsx
pnpm build
pnpm eval:api
pnpm check
```

测试还模拟了受控拒绝、重置、冻结数组、重复键和禁用祖先。scripts/eval.mjs 加入“多选标签”和“树形多选”两个检索词，分别用正确和错误的参数编译已构建声明。运行时目录可以给 AI 助手提供候选 API，返回代码仍需经过类型检查。这些用例也不能替代真实读屏软件和输入法的验收。

为什么目录还要改？Select 只有一个函数签名，参数却是两套互斥的属性。直接查询联合类型的共有字段会把 value 与回调合并，丢掉 mode 与数组的关系。scripts/catalog.mjs 改为先拆开联合，再逐支提取属性。构建时断言多选分支必须明确选择模式并接收数组。这样官网与 MCP 都能查到两套约束。

现在订单可以分配到多个门店。继续给配送员设置价格区间时，两个端点也能放进数组，但它们一旦交换位置，最小值与最大值的含义就变了。下一篇做 Slider 双滑块，再用 Rate 半星检查指针位置与键盘步长是否一致。
