# 84 · 用 GetProps、GetProp 和 GetRef 写一个有类型提示的复核工具

上篇把复核动作交给 Button。接下来我们把输入框和按钮放在同一个工具栏里。点击“重新填写”时焦点要回到输入框，选项从项目共用的门店数据中读取。此时业务组件需要三个类型，分别是完整参数、单个参数和可通过 ref 操作的实例。

## 先写调用方

```tsx
import { useRef, useState } from 'react';
import { Input, Button, Select, Space } from 'aideal-ui';
import type { GetProp, GetRef, GetProps } from 'aideal-ui';
import 'aideal-ui/style.css';

const options: GetProp<typeof Select, 'options'> = [
  { label: '华东仓', value: 1 },
  { label: '华南仓', value: 2 },
];
type ReviewInput = Pick<GetProps<typeof Input>, 'placeholder' | 'allowClear'>;
const defaults: ReviewInput = { placeholder: '请输入凭证编号', allowClear: true };

export default function ReviewTools() {
  const input = useRef<GetRef<typeof Input>>(null);
  const [id, change] = useState('');
  return <Space wrap>
    <Select aria-label="复核仓库" options={options} defaultValue={1} />
    <Input {...defaults} aria-label="凭证编号" value={id} onValueChange={change} ref={input} />
    <Button onClick={() => {change(''); input.current?.focus();}}>重新填写</Button>
  </Space>;
}
```

在编号里输入文字再点按钮，输入框应该清空并重新得到焦点。类型工具通过 import type 引入，打包后没有对应的运行时函数。参考 [Ant Design 的工具类型](https://ant.design/components/_util-cn/) 可以看到这三个入口适合放在业务组件与设计系统的交界处。

## 保留多个调用分支

在 src/types.ts 中，GetProps 先识别 Context，取得上下文值，再分别处理类组件、函数组件与已经声明的参数对象。传进既有参数对象时原样保留，便于业务端在组件类型和显式 Props 类型之间选择。

Button 的链接和普通按钮有两套调用签名，前者把 ref 指向 HTMLAnchorElement，后者指向 HTMLButtonElement。对这类组件只推断最后一组参数会遗漏另一种调用。CallableProps 在同一个条件类型里匹配两组签名，再合并为联合。单签名组件的两份推断会归并为同一种类型。这里覆盖库中使用的双签名模式，更多重载或复杂泛型可以直接选用组件导出的明确参数类型。

## 从联合类型里取一个字段

假设调用方有一个可选的回执格式化函数，也允许用一个布尔值关闭它。如何只拿到回执对象？

```ts
import type { GetProp } from 'aideal-ui';

type Settings = {
  format?: false | ((id: number) => { receipt: string });
};
type Format = GetProp<Settings, 'format'>;
type Receipt = GetProp<Settings, 'format', 'Return'>;
```

第一步让 Field 分发到各个参数分支，保留存在这个字段的成员，并移除字段本身的 null 和 undefined。第二步在 Return 模式下让类型再分发一次，只有可调用成员贡献返回值。上例的 Receipt 就是带 receipt 字符串的对象。若函数返回 Promise，得到的仍是 Promise，需要解包时再用 Awaited。

## 让声明和实际焦点相互验证

GetRef 对类组件返回实例，对提供 ref 属性的函数组件从 React.Ref 中提取目标。输入框的测试同时做两件事。类型检查要求能调用 focus，渲染测试则要求真实输入框成为 document.activeElement。若 ref 转发到了外层容器，第二个断言可以指出行为差异。

```sh
pnpm typecheck
pnpm exec vitest run tests/type-helpers.test.tsx
pnpm build
```

类型测试还保留了属性拼写错误和双滑块误传单值的反例。删除对应的预期错误标记可以直接阅读编译器诊断。当这些错误输入意外获得通过时，未被使用的预期标记也会让检查失败。

接下来把这套工具用于订单表格。筛选条件可以从列类型推导，筛选后的数据还要与排序、分页和跨页选择协作。下一篇继续完成这一组交互。
