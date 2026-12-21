# 16 · NativeSelect 如何同时处理数字 1 和字符串 "1"

上一篇中五星提交给浏览器后变成了字符串 "5"。只有一类评分时这很自然。现在订单可以发往线下门店或网店，门店主键是数字 1，网店主键恰好是字符串 "1"。两者都写入原生 option.value，浏览器会得到完全相同的两个值。只检查页面上的文字，很可能到提交订单时才发现选错了店。

## 一个可验证的编码约定

```tsx
import { NativeSelect } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Store() {
  return <form onSubmit={event => {
    event.preventDefault();
    console.log(new FormData(event.currentTarget).get('store'));
  }}>
    <label htmlFor="store">收货门店</label>
    <NativeSelect<string | number> id="store" name="store" allowClear required
      options={[
        {value:1, label:'线下门店', formValue:'shop:1'},
        {value:'1', label:'网上商城', formValue:'web:1'}
      ]}
      onChange={v => console.log(typeof v, v)} />
    <button>检查提交值</button>
    <button type="reset">复原</button>
  </form>;
}
```

选中第一项，onChange 收到 number 和 1，表单提交 shop:1。换成第二项，onChange 的类型应变为 string，表单提交 web:1。移除两个 formValue 后，组件会在渲染阶段拒绝歧义配置。数字和字符串混用时，显式写出联合泛型也避免了编辑器仅根据首项推断类型。

## 两张表各管一个方向

参考 [Ant Design Select](https://github.com/ant-design/ant-design/blob/5.24.5/components/select/index.tsx) 的 RawValue 和 options。对于少量固定选项，这次用原生 select，保留系统选择面板、表单校验和失焦行为。搜索、多选标签、分组和虚拟列表属于另外的交互方案。

在 src/controls/NativeSelect.tsx 中，codes 以业务主键为键，取得写入 DOM 的字符串。lookup 以这个字符串为键，恢复选项并核对禁用状态。建表时逐项检查两边唯一性。每次选项变化都需要线性构建，之后每次查询只走一次 Map。绝不能把数组下标当提交值，后台刷新导致列表重排后，服务器很难知道用户看到的是哪一版顺序。

null 表示未选择，undefined 保留给非受控模式，DOM 的空字符串专门给占位选项。没有提供 formValue 时，取 String(value)，因此空字符串业务键应配一个非空编码。若父层保留一个尚未到达的选项，界面暂时显示占位，直到对应选项重新进入列表。组件没有擅自帮调用方选择第一项或触发清空。

## 表单重置为什么还要管 DOM

浏览器重置可以改变 select 的显示值而不触发 change。我们扩展前文的 useFieldRef，让它也接受 HTMLSelectElement。在重置未被取消时，恢复初始值或最新受控值，再用当前编码表同步 DOM。这样可以覆盖父组件完全没有重新渲染的情况。

```sh
pnpm test tests/controls-native-select.test.tsx
pnpm check
```

测试检查编码冲突、禁用选项、受控值丢失后重新出现和表单重置。试着删除 lookup 唯一性判断，再跑冲突用例。接下来业务允许收件人填写一个尚不存在的门店别名。选项成了建议，输入内容即使不匹配也应该被保留。
