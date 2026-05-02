# 33 · 展开侧栏会改变当前页吗？把 Menu 和 Collapse 的状态分开

上篇用 Breadcrumb 标记“订单 / 申请退款”的当前位置。现在增加一个左侧导航，用户看着退款表单，折叠“订单”，展开“消息”寻找客服入口。此时地址栏没有变化，表单里写好的退款理由也应该保留。如果把“最后一次点过的项”当成当前页面，侧栏和面包屑就会互相矛盾。

再看表单。“退款详情”和“客服备注”也可以收起。左边的目录和右边的面板都需要记住展开了什么，但折叠一张表单还有额外代价。销毁输入框时，浏览器替你保管的值也会一起消失。

## 做一次不离开当前页的实验

```tsx
import { Menu, Collapse } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function OrderEditor() {
  return <>
    <Menu label="工作台" defaultOpenKeys={['orders']} selectedKeys={['refund']}
      items={[
        { key:'orders', label:'订单', children:[
          { key:'refund', label:'申请退款', href:'#refund' },
          { key:'history', label:'历史订单', href:'/history' },
        ] },
        { key:'inbox', label:'消息', children:[
          { key:'support', label:'客服入口', href:'#support' },
        ] },
      ]} />
    <section id="refund">
      <h2>申请退款</h2>
      <Collapse accordion defaultActiveKey="reason" items={[
        { key:'reason', label:'退款详情', children:<input aria-label="退款理由" /> },
        { key:'notes', label:'客服备注', children:<div id="support">核对付款流水</div> },
      ]} />
    </section>
  </>;
}
```

输入“包装破损”，打开客服备注，再打开退款详情。输入仍在。给 Collapse 加上 destroyOnHidden，重复这个过程。此时输入框重新挂载，内容为空。示例里 selectedKeys 由页面固定提供，适合演示当前页和展开路径分离。路由切换后应由上层同步更新该值。若链接指向收起的面板，应用还需先展开目标面板，再定位其中的元素。

## 一个展开集合，两种操作规则

读 [Ant Design Menu](https://github.com/ant-design/ant-design/blob/6.0.0/components/menu/menu.tsx) 可以看到它将菜单项和交互交给底层菜单实现，另有 mode、内联折叠与主题等处理。这里先实现内联站点导航，用全树唯一的字符串 key 表示业务身份。selectedKeys 只消费第一个值，返回当前页面。openKeys 表示打开的分支，收起父目录时保留子目录的记录，下次回来还能恢复路径。

`src/navigation/Menu.tsx` 里的 useExpanded 借用前面的受控状态 Hook。渲染时用 Set 判断每个键是否展开，变更时生成新数组交给上层。普通模式下点击已展开的 A 就移除 A，点击新的 B 就追加 B。手风琴模式打开 B 时直接提交 [B]，再点 B 返回空数组。受控方若不接受这个请求，界面仍按传入的值显示。默认值只在首次挂载生效。

菜单叶子复用上篇从 Breadcrumb 提取出的 navigationHref。合法链接保留浏览器的打开方式，离线操作则用按钮。目录按钮只更新展开状态，Escape 从内层开始收起。子层处理后标记事件为已处理，外层检查 defaultPrevented，避免按一次键收起整条路径。这里使用 nav、列表和原生按钮，按 Tab 访问各项；桌面菜单式方向键模型尚未实现。

## 先决定折叠内容的生命周期

参考 [Ant Design Collapse](https://github.com/ant-design/ant-design/blob/6.0.0/components/collapse/Collapse.tsx) 的 destroyOnHidden。面板标题用真实 heading 包裹按钮，层级可按页面结构指定。按钮用 aria-controls 指向始终存在的面板容器，关闭时设置 hidden，销毁选项只影响容器内部。这样读屏关系与内容生命周期互不干扰。

隐藏没有移除表单字段。仍然挂载的 required 控件可能拦截原生提交，命名字段也可能进入 FormData。对隐藏后应当失效的一组控件，可在应用中按展开状态禁用 fieldset。需要保留并校验时，发现错误先打开对应面板，再聚焦字段。隐藏敏感信息时，还要考虑浏览器中是否应该保留原内容。

## 让测试穿过两层目录

```sh
pnpm exec vitest run tests/nav-menu.test.tsx tests/nav-steps.test.tsx
pnpm check
```

第一条测试进入二级目录，选择一项，按两次 Escape，逐次检查焦点，再重新进入确认页面标记。试着删除 defaultPrevented 分支，看看第二级按钮是否还能得到焦点。其余用例覆盖拒绝切换、表单误提交、销毁重建以及提取链接函数之后的回归。

表单越来越长，目录可以帮助切换页面，但如何在同一页从退款详情跳到审计记录，并在滚动后知道正在看哪一段？下一篇把当前项交给滚动位置来决定。
