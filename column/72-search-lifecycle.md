# 72 · 搜索框为何查了两次？修复中文输入和下拉框恢复时的焦点问题

上一章把文章和对应提交一起交给审稿人。现在换到读者的座位，复制第 17 篇的 AutoComplete 和第 51 篇的两个选择器。把搜索日志打出来，再模拟订单保存期间暂时禁止编辑。我们在本地复现了两种故障。一次中文选词可能重复触发搜索，而重新允许编辑时，刚才的下拉框可能把光标从别处抢回去。

## 用一个可以反复操作的订单页审稿

```tsx
import { useState } from 'react';
import { AutoComplete, Select, TreeSelect } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function ReviewSearch() {
  const [locked, lock] = useState(false);
  const [calls, record] = useState<string[]>([]);
  const store = {
    defaultValue: 0, showSearch: true, disabled: locked,
    onSearch: (word: string) => { if (word === 'x') lock(true); }
  };
  return <div style={{display:'grid', gap:12}}>
    <AutoComplete aria-label="收件人" options={[{value:'张三'}]}
      onSearch={q => record(previous => [...previous.slice(-4), q])} />
    <output>最近五次搜索 {JSON.stringify(calls)}</output>
    <button type="button" onClick={() => record([])}>清空记录</button>
    <Select {...store} aria-label="发货点" options={[
      {value:0, label:'东站'}, {value:1, label:'西站'}
    ]} />
    <TreeSelect {...store} aria-label="收货点" treeData={[
      {key:0, title:'东站'}, {key:1, title:'西站'}
    ]} />
    <button type="button" onClick={() => lock(false)}>
      {locked ? '恢复编辑' : '在任一站点搜索框输入 x 以模拟锁定'}
    </button>
  </div>;
}
```

先用中文输入法在收件人框选中“张”，观察记录。这里没有接搜索服务，数组记录的是回调参数，可以把浏览器行为和网络重试分开。再切到英文键盘，展开任一站点，输入小写 x 触发模拟锁定。用 Tab 定位到“恢复编辑”并按空格。焦点应留在原按钮，两个站点依旧选中东站。重新打开搜索框，里面应当为空。

## 搜索一次，编辑照常回写

对照 [Ant Design AutoComplete 的实现](https://github.com/ant-design/ant-design/blob/5.24.5/components/auto-complete/AutoComplete.tsx)，它通过 Select 的组合框模式承接交互。我们复用了 Input，需要自己协调组合输入结束时的两个事件。先把出错顺序写进 tests/search-lifecycle.test.tsx。以下是受控示例中的事件序列。

```ts
fireEvent.compositionStart(input);
fireEvent.input(input, { target: { value: 'z' } });
fireEvent.compositionEnd(input, { target: { value: '张' } });
fireEvent.input(input, { target: { value: '张' } });
expect(screen.getByRole('status')).toHaveTextContent('张');
expect(search).toHaveBeenCalledExactlyOnceWith('张');
```

在修复前，compositionend 先读取 DOM 中的“张”，立即调用 onSearch。紧随其后的 input 让受控值从 z 变成“张”，又调用了一次 onSearch。若在第二条路径开头直接 return，搜索次数对了，父组件显示的文字却可能停留在 z。测试用一个独立的 output 检查父级实际收到的值。

现在 src/controls/AutoComplete.tsx 在组合输入结束时暂存已查询的文字。下一次文字变更先取出并清空这条记录，仍然调用 request 更新文字。只有同值的重复搜索会被跳过。如果紧跟的是“张三”，仍须发出新查询。假如这轮根本没有尾随事件，零延时定时器会让记录过期。失焦、重置、开始下一轮组合输入或卸载也会清理它。

为什么需要过期测试？如果受控父级拒绝了“张”，用户过一会儿再次输入相同内容仍应触发查询。用假定时器先运行待执行的计时任务，再发送同值输入，断言收到两次搜索。长期缓存上次查询词的实现过不了这一关。

## 恢复编辑不等于继续上次搜索

[Ant Design Select](https://github.com/ant-design/ant-design/blob/5.24.5/components/select/index.tsx) 和 [TreeSelect](https://github.com/ant-design/ant-design/blob/5.24.5/components/tree-select/index.tsx) 都会合并组件级和上下文中的禁用配置。我们的回归测试一条直接传 disabled，另一条切换 ConfigProvider。两条路径最后进入 src/advanced/Select.tsx 的 Picker。

原先面板可见性由 `open && !locked` 决定。锁定后面板消失，open 仍然为真。解除锁定的下一次渲染又挂载了输入框，自动聚焦逻辑随之执行。即使用户已经点了“返回订单”，焦点还是会跳回之前搜索的“西”字后面。

修正时分别处理三类状态。

| 状态 | 锁定后保留什么 | 验证方法 |
| --- | --- | --- |
| 已选择的业务键 | 保留编号 0，不能误清空 | 按钮仍显示东站，onChange 未触发 |
| 临时检索和高亮 | 关闭面板，清空查询与活动项 | 恢复后面板仍关闭，手动重开后查询为空 |
| AutoComplete 自由文本 | 保留已写入的文字，收起候选 | 切换 disabled 或 readOnly 后不恢复失效的活动项 |

## 复验，还要知道测试覆盖到哪里

```sh
pnpm test tests/search-lifecycle.test.tsx tests/advanced-select.test.tsx tests/controls-complete.test.tsx
pnpm check
```

把新增用例先放到修复前的代码上，七例中有五例失败。修复后连同已有用例，三个文件共十四例通过。这里用 jsdom 派发指定事件，只能验证给定顺序下的回调与焦点。浏览器可能在定时器之后才派发最终输入，也可能在组合结束之前就已经更新了文字。上线前仍需在目标浏览器和真实输入法上记录事件顺序，远程接口还要处理过期响应。

我们这次逐项操作了三个控件。官网还有大量交互示例，读者从目录切换到另一篇时，是否还能发现当前标题、识别按钮、看清说明？下一篇把无障碍检查扩展到多页示例，再回到真实阅读流程复查。
