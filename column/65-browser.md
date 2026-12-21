# 65 · 一次 Escape 关掉两层弹窗，浏览器怎样补上单测的盲区

上一章把官网做成了一个可以直接打开的 HTML 文件。现在从首页搜索 Modal，点击“查看订单”，再点击“退款”。按一次 Escape。按照对话框那一章的约定，焦点应该落回抽屉的退款按钮。第一次用真实 Chrome 回放时，屏幕上却连抽屉也没有了。

## 用两个可观测值定位问题

先数 document.querySelectorAll('dialog[open]').length，再看 document.activeElement。打开两层时有两个窗口。按键后数字从 2 直接变成 0，焦点回到了“查看订单”。如果数字变成 1 但焦点不对，应先排查恢复焦点的时机。这里两个 open 状态都被清空，应该去看关闭请求经过了哪些处理器。

原来的单测单独创建 Modal，用替身模拟 showModal 和 close，验证了回调是否执行。它没有嵌套窗口。真实页面里，内层 cancel 对应的 React 事件也进入了外层处理器。内外两层都调用了自己的 onCancel。preventDefault 能取消浏览器默认行为，无法替另一个监听器决定该不该响应。

```tsx
onCancel={(event) => {
  if (event.target !== event.currentTarget) return;
  event.preventDefault();
  if (keyboard) onCancel();
}}
```

只处理发给当前 dialog 的取消请求。外层仍可接收自己的 Escape。另一种选择是无条件阻止传播，但它会同时影响祖先上的其他观察逻辑。这里让每一层只对自己的事件负责。修复后再按两次，窗口数量依次为 2、1、0，焦点分别回到退款和查看订单。在 tests/dialog.test.tsx 中再补一个嵌套用例，确保之后不必等待完整官网构建才发现相同错误。

## 把一次手动检查变成可重复的旅程

```sh
pnpm docs:build
pnpm e2e
```

Mac 上默认使用已安装的 Chrome。缺少浏览器时可以执行 pnpm exec playwright-core install chromium，Linux 的持续集成还要安装对应系统依赖。脚本直接加载本地文件，记录未捕获错误和外部请求。可访问名称用于定位控件，避免改了 CSS 类名就必须重写全部流程。

scripts/browser.mjs 检查首页四种视口宽度、换色和禁用；再走排序、搜索、发货、新建、问答和停止。输入新客户名后，问答里必须能看到新增记录且排除已经发货的客户。这比单独等待“成功”提示多验证了一层数据流。最后以 390 像素视口打开每个组件页和章节，验证标题、演示挂载和页面宽度。

## 给证据标清范围

遍历页面不等于穷举每个控件的状态。布局溢出检查针对整页，表格内部有意保留的横向滚动仍然允许。Chromium 的键盘和焦点结果也不能代替 Safari、Firefox、真实读屏软件和移动输入法检查。下一章离开源码目录，从安装包使用者的角度重新验证类型、服务端渲染和样式。
