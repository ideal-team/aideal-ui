# 55 · ColorPicker 如何让用户输入半个色号，同时保证原生表单只有一个值

上一章的日历可以标注盘点日。产品希望仓库管理员能调整标记颜色。用户删除旧色号再输入新色号，需要经过空串、井号、#A 等中间状态。如果每次按键都往主色变量写，页面会反复退回浏览器默认值。

## 一份正式颜色，一份输入草稿

对照 [Ant Design ColorPicker 的接口](https://unpkg.com/antd@5.24.5/es/color-picker/interface.d.ts)，本章保留 value、defaultValue、onChange、presets、disabled 和 showText。实现范围限定为不透明的六位十六进制 sRGB 色值，预设列表直接使用字符串数组。透明度、渐变和颜色空间转换需要不同的数据模型，当前接口不会悄悄丢弃透明通道。

```tsx
import { useState } from 'react';
import { Calendar, ColorPicker } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Inventory() {
  const [color, setColor] = useState('#1556c0');
  return <form onSubmit={event => {
    event.preventDefault();
    console.log(new FormData(event.currentTarget).get('mark'));
  }}>
    <ColorPicker name="mark" aria-label="盘点日标记" value={color}
      presets={['#1556c0', '#a03915', '#087964']} onChange={setColor} />
    <Calendar today="2025-06-01" cellRender={day =>
      day === '2025-06-15' ? <span style={{borderBottom:'3px solid '+color}}>盘点</span> : null
    } />
    <p>6 月 15 日为盘点日</p>
    <button>打印当前色值</button>
  </form>;
}
```

用颜色画下划线，仍然保留盘点文字和独立说明，避免使用者必须凭颜色判断业务状态。给组件传递非法的正式值会触发 RangeError。未指定默认值时，读取首次挂载时主题中的 primary。若它是 CSS 变量或者其他不受支持的色值，则使用默认蓝色。希望主题每次变化都更新选择器时，请由父级控制 value。

## 三条进入路径

原生 input 的类型为 color，只有它携带 name。预设按钮显式声明 type="button"，按下后走相同的归一化逻辑。重复的大小写预设在归一化后去重，当前值同时通过 aria-pressed 标明。文本框没有 name，只维护临时草稿。Enter 或失焦时校验后提交，Escape 直接放弃。非法的中间文本通过 aria-invalid 反馈，失焦会恢复正式值。预设和原生选择可以即时提交，手工输入则允许暂时不完整。

草稿还记录开始编辑时的正式值。若父级切换了库房和颜色，当前文本框立即停止显示旧草稿，effect 随后清理暂存。这里也说明一个边界，两个库房恰好配置了同一颜色时，组件无法从 value 推断是否换了业务对象，调用方可以选择以库房编号作为 key。

## 反例比截图更可靠

执行 pnpm test tests/extras-color.test.tsx。输入 #2 后检查原生 FormData，应该仍然得到完整旧值。再输入 #CC1122 并按 Enter，回调和提交内容都应为小写。重置表单后非受控实例回到首次读取的颜色。另一条测试让外部值从 A 变成 B 再回 A，若没有主动清理草稿，旧的残缺文本就会复活。

手动检查时还应尝试直接用键盘操作预设按钮、通过系统面板选择颜色、切换高对比度模式。这个例子只对完整字符串进行原子替换。下一章要把收件人插到一段备注的中间，同时保留光标右侧已经写好的内容。
