# 18 · 搜索后只移动看得见的门店，Transfer 的三个集合如何协作

上一节通过搜索缩小建议列表。给配送员分配门店时，也会做搜索，但每次操作可能改写多条数据。先勾选“西站”，搜索“东”，全选，再点“移至已分配”。西站是否跟着移动？如果用户看到按钮上写着移动 1 家，结果却改了 2 家，问题通常出在计数和提交采用了不同的集合。

## 先把分配范围讲清楚

```tsx
import { useState } from 'react';
import { Transfer, type ChoiceValue } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Deliveries() {
  const [targets, setTargets] = useState<ChoiceValue[]>([]);
  return <Transfer showSearch targetKeys={targets}
    dataSource={[
      {key:0, title:'东门'}, {key:'0', title:'西站'},
      {key:2, title:'东站', disabled:true}
    ]}
    onChange={(next,direction,moved) => {
      console.log(direction, moved);
      setTargets(next);
    }} />;
}
```

按开头的顺序操作。东站停用，所以本次只移动数字 0 对应的东门。清除搜索词，西站的勾选仍在。它的键是字符串 "0"，上篇原生表单需要显式编码，本节直接使用 Set 和 Map，可以保留两者的身份。

## 目标集合、勾选集合与可见集合

对照 [Ant Design Transfer](https://github.com/ant-design/ant-design/blob/5.24.5/components/transfer/index.tsx) 的 targetKeys、selectedKeys 和移动回调。目标集合决定一条记录属于哪一边，勾选集合记录操作意图，搜索词决定每一边的可见范围。三者不能相互代替。打开 src/controls/Transfer.tsx，看 panels 的构造过程。先按目标集合分区，再按标题过滤，最后排除 disabled 项并与勾选集合求交集。移动按钮用这个交集计数，点击后也直接提交同一份键。

全选的分母是当前可见且可操作的数量，分子是其中已勾选的数量。分母为零时需要显式关闭全选。否则空数组上的 every 返回 true，用户可能同时看见“暂无数据”和一个打钩的全选框。取消全选也只影响可见项。

右侧顺序沿用 targetKeys 的顺序，新项按左侧当前顺序追加。如果禁用或筛选后数据源暂时缺了一条已分配记录，组件会保留未知目标键，避免一次局部操作顺带取消其他分配。后台确认删除时，由父层清理失效键。onChange 只给出建议的目标列表、方向与本次移动的键。业务拒绝时如需恢复勾选，应同时控制 selectedKeys 和 targetKeys。

## 用错位数据测试

```sh
pnpm test tests/controls-transfer.test.tsx
pnpm check
```

测试加入一个当前看不见的目标 99，再交错操作数字 0 和字符串 "0"。若提交时从屏幕上重新收集目标，99 会消失。若用普通字符串对象保存键，两个 0 会碰撞。测试还覆盖反向移动、受控拒绝与表单重置。当前面板会渲染全部可见记录，建议大规模数据先缩小查询范围，再结合后面的虚拟列表。

下一节把记录换成文件。取消分配只涉及本地集合，取消上传还要面对一个已经发出、可能稍后才返回结果的异步任务。
