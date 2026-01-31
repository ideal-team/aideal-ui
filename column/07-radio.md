# 07 · 两组 Radio 为什么互相取消？从浏览器分组规则设计单选 API

上篇复选框组用同一个 name 提交多个值。如果把 input 的 type 直接改成 radio，保留同样的名字，再复制一行作为“下午班次”，你会看到一个意外。选中下午 B 后，上午 A 的圆点也消失了。React 树上隔着两层组件，浏览器仍可能把它们看成同一组。

## 先画出浏览器看到的边界

[HTML 的 radio 分组规则](https://html.spec.whatwg.org/multipage/input.html#radio-button-group) 考虑树、所属表单和相同的非空 name 等条件。两个 fieldset 并不能隔离相同表单下的同名选项。忘记设置 name 又会丢掉原生互斥关系。对照 [Ant Design 5.24.5 Radio.Group](https://github.com/ant-design/ant-design/blob/5.24.5/components/radio/group.tsx)，它为组准备了一个默认名字。

AiDeal UI 在 `src/controls/Radio.tsx` 中使用 React.useId。每次渲染都调用 Hook，最终优先选用有效的业务名。服务端与客户端初始树要保持一致，多 React 根节点的应用应分配不同的 identifierPrefix。自动名字用于页面内分组，服务端收表单时需要的是稳定字段名。

```tsx
import { Radio } from 'aideal-ui';
import 'aideal-ui/style.css';

const shifts = [{ value: 0, label: 'A 班' }, { value: 1, label: 'B 班' }];
export default function Schedule() {
  return (
    <form onSubmit={event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      console.log(data.get('am'), data.get('pm'));
    }}>
      <Radio.Group name="am" legend="上午" options={shifts} defaultValue={0} />
      <Radio.Group name="pm" legend="下午" options={shifts} required
        optionType="button" onChange={id => console.log(typeof id, id)} />
      <button>保存</button>
      <button type="reset">恢复</button>
    </form>
  );
}
```

可以故意把 pm 改成 am 重现开头的问题，再改回来。观察浏览器的必填提示，然后选择下午 A 班，提交结果中两项都是字符串 '0'。回调收到的却是数字 0。我们在事件闭包中读取选项原值，不用 event.target.value 反推类型。保留原生事件的场合请使用单个 Radio 的 onChange。和 Ant Design 组级的事件回调不同，本库组级 onChange 只传选项值。

## 一组中只有一个真值来源

Radio.Group 调用上两篇的 useControllableState，保存一个选项值或 null。渲染时用严格相等得到每一个 checked。新选项触发 change 后才请求切换。再次点击已选项不会取消选择，若业务希望支持清空，可让外层受控值变成 null。不能把数字 0 当成“尚未选择”，也不能让数组下标充当会随排序漂移的业务 ID。

单独渲染两个未受控 Radio 时，情况不同。浏览器只给新选中的节点发 change。若旧选项自己还存着 true，下一次 React 渲染可能让旧圆点重现。因此独立非受控模式直接交给原生 defaultChecked，复用上篇的表单重置辅助函数为受控实例恢复外部值。请不要在同一个原生组里混用不同的状态所有者。

## 按钮外观还要保留单选行为

[Ant Design 的 Radio 源码](https://github.com/ant-design/ant-design/blob/5.24.5/components/radio/radio.tsx) 将外形和输入行为分开。这里的 button 外观保留真实的圆点，给 label 增加边框，用 :has(input:checked) 强调选中项。不支持该选择器时仍有可见的原生状态。键盘用户应该可以用 Tab 进入已选项，再用方向键切换。fieldset 提供语义容器，显式 radiogroup 角色配合 legend 的 ID 提供读屏名称。省略 legend 时请传 aria-label 或 aria-labelledby。

```sh
pnpm test tests/controls-radio.test.tsx
pnpm check
```

测试覆盖自动命名隔离、方向键、数字 0、受控拒绝、必填校验以及独立原生选项重新渲染。测试环境会模拟浏览器按键行为，上线前还要在目标浏览器里手工试一次 Tab、方向键和高对比度模式。

“选择一个班次”和“打开实时通知”都可以显示两个互斥状态。后者的操作会立即生效，还可能等待远端确认。下一篇为这个交互单独设计 Switch。
