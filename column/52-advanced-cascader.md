# 52 · Cascader 切换上级之后，为什么要丢掉仍然合法的门店编号

上一节 TreeSelect 依靠全局唯一键，能够定位两家同名的东站。现在后端采用分区编号，甲区和乙区都有一家 0 号店。订单地址必须同时提交区域和门店。如果用户把甲区改成乙区，旧的 0 在新列表里仍然存在，我们应该替用户选中乙区的 0 号店吗？

## 做一次会通过普通校验的误操作

```tsx
import { useState } from 'react';
import { Cascader, type ChoiceValue } from 'aideal-ui';
import 'aideal-ui/style.css';

const districts = [
  { value:'a', label:'甲区', children:[{value:0, label:'东站'}] },
  { value:'b', label:'乙区', children:[{value:0, label:'东站'}] },
  { value:0, label:'总部直送' }
];
export default function Address() {
  const [path, edit] = useState<ChoiceValue[]>(['a',0]);
  return <>
    <Cascader legend="配送地址" labels={['区域','门店']} required
      options={districts} value={path} onChange={edit}
      onComplete={keys => console.log('完整地址', keys)} />
    <output>{JSON.stringify(path)}</output>
  </>;
}
```

切换至乙区时输出应为 ["b"]，门店显示“请选择”。再主动选择东站，才能得到 ["b",0]。改为总部直送时，只剩一级选择器，输出 [0]。不能用固定长度判断地址是否完整，也不能用末项的真假判断，因为 0 是有效编号。

## 以路径为单位处理编辑

参考 [Ant Design Cascader](https://github.com/ant-design/ant-design/blob/5.24.5/components/cascader/index.tsx) 的 options 与层级结构。为了复用浏览器移动端选择面板，我们把它实现为一组原生下拉框，每一级使用前文的 NativeSelect。这里采用单路径同步数据，未提供多选、远程加载和自定义浮层。

打开 src/advanced/Cascader.tsx，看 change 里的 slice。编辑第 i 层时只保留 [0,i) 的祖先。若新项非空则追加它，后代一律舍弃。末项没有子节点时触发 onComplete。onChange 接收每一步，包括暂时不完整的前缀，父层若只在 onComplete 时写回，就看不到下一层。清空发送更短的前缀，不会把上一次选择误报为完成。

各层只在同级里查找当前键。NativeSelect 把值的类型和字符串组合成内部编码，所以数字和字符串同名时也能分开。提交接口应使用 onChange 返回的原始数组。用斜杠拼出单个字符串会丢失类型，还会和含有斜杠的真实编号发生冲突。当前组件没有隐藏表单字段，required 用于阻止在空选项上继续，保存之前仍应按业务规则验证整条路径。若后台暂时缺少已选项，界面只展示仍然匹配的前缀，不主动改写父层数据。

## 检查旧门店会不会复活

```sh
pnpm test tests/advanced-cascader.test.tsx
pnpm check
```

测试故意让不同区域的门店共用编号，检查切换后第二层的有效性、整条路径和回调次数，再检查清空、重置与父组件拒绝变化。试着把路径截断换成只替换一个下标，就能复现两边都通过成员校验却选错门店的问题。

订单有了配送地址，接下来还要选择送达日期、时间和区间。把一条路径压成字符串会丢信息，随意把本地日期转换成时间戳也会出现意外。下一篇进入 DatePicker、TimePicker 和 RangePicker。
