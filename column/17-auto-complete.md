# 17 · AutoComplete 如何在不夺走输入焦点的情况下选中候选项

上一节用 NativeSelect 把选择限定在已有门店里。现在要在搜索框输入门店别名，用户可以接受补全，也可以直接提交一个列表里不存在的名字。选项请求慢了一点，列表顺序突然变化，按回车时能不能保证选到眼前这家店？

## 先把文字、活动项和最终选择分开

```tsx
import { AutoComplete } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Alias() {
  return <form onSubmit={e => {
    e.preventDefault();
    console.log(new FormData(e.currentTarget).get('store'));
  }}>
    <label htmlFor="alias">门店别名</label>
    <AutoComplete name="store" id="alias" options={[
      {value:'东门', disabled:true}, {value:'东站'}, {value:'东城'}
    ]} onSelect={v => console.log('使用建议', v)} />
    <button>搜索</button>
  </form>;
}
```

输入“东”，按一次向下键。高亮越过停用的东门，停在东站，此时框中仍是单个“东”。第一次回车接受建议并关闭列表，第二次才执行搜索。再输入“南站”，没有匹配项时也可以直接提交。条件是父级表单允许自由文本。

## 三种事件背后的约定

对照 [Ant Design AutoComplete](https://github.com/ant-design/ant-design/blob/5.24.5/components/auto-complete/AutoComplete.tsx) 的 options 入口与组合输入设计，我们复用之前的 Input。onChange 表示文字编辑提议，onSearch 用于获取建议，onSelect 只报告从候选中选取的动作。若把 onSearch 当成唯一回写入口，在中文输入期间暂停请求时，受控值也会停止更新。

组合输入开始时关闭候选，编辑仍然照常回写。组合结束后再启动搜索。不同输入法触发最后一次输入事件的先后次序可能不同，需要节流或去重的远程调用应按查询词和请求序号处理。若服务端已经做了拼音、同音字或别名匹配，传 filterOption={false}，避免前端再次过滤。

## 不移动真实焦点

参考 [WAI-ARIA 的 Combobox 模式](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)。输入框保留焦点，用 aria-controls 关联列表，用 aria-activedescendant 指向当前候选项。每次渲染都根据活动项的唯一 value 重新查找下标，所选项消失后移除关联。若把下标直接存在状态里，旧列表第二项消失后，同一位置就可能变成另一家店。方向键循环跳过禁用项，最多检查一轮，避免全禁用时进入死循环。

鼠标按下时阻止默认移焦，否则输入框先 blur，选项会在 click 之前卸载。只有存在有效活动项时才拦截回车。Escape 清理候选而保留文本。当前列表渲染在局部容器内，祖先有 overflow 裁剪或需要上万条结果时，仍需定位层和窗口化方案。建议候选值保持唯一。

```sh
pnpm test tests/controls-complete.test.tsx
pnpm check
```

测试覆盖输入法、候选刷新、键盘、鼠标和重置。再用浏览器检查长列表中按方向键能否滚动到新项。接下来要把选中的多家门店分配给配送员。搜索会暂时隐藏一些门店，移动操作究竟应处理哪些勾选项？
