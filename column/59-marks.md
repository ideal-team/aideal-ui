# 59 · 水印可以盖在凭证上，二维码为什么要留白？两个 SVG 图层的不同职责

上一章把文字和发货凭证并排放好。运营人员准备打印一份培训样张，页面要明确写着“演示数据”，旁边还要有一个能在手机上打开的入口。如果把二维码一起塞进水印容器，斜着的文字就可能穿过码点和四周留白。它看起来仍像二维码，实际扫描却更难了。

## 先调整结构，再讨论颜色

```tsx
import { useState } from 'react';
import { Watermark, QRCode, Button } from 'aideal-ui';
import 'aideal-ui/style.css';

export default function Sample() {
  const [confirmed, setConfirmed] = useState(false);
  const url = 'https://example.org/orders/42';
  return <section>
    <h2>演示数据 · 订单 42</h2>
    <Watermark content="演示数据" rotate={-24}>
      <article style={{padding:32, minHeight:120}}>
        <h3>仓储核对单</h3>
        <p>商品 A，数量 3，待复核</p>
      </article>
    </Watermark>
    <div style={{marginBlock:16}}>
    <Button type="primary" disabled={confirmed} onClick={() => setConfirmed(true)}>
      {confirmed ? '已核对' : '核对订单'}
    </Button>
    </div>
    <QRCode value={url} label="样例订单入口二维码" size={256} />
    <p><a href={url}>样例地址（请替换为自己的站点）</a></p>
  </section>;
}
```

两个组件是兄弟节点。水印只覆盖凭证，操作按钮与二维码位于水印区域外。短链和示例地址只是数据，组件不会主动访问或上传内容。真实页面中的文字入口和二维码目的地应保持一致。

## 一张网格如何覆盖任意高度

对照 [Ant Design Watermark](https://unpkg.com/antd@5.24.5/es/watermark/index.d.ts) 的 content、rotate、width 与 height，当前实现专注单行文字。SVG pattern 的单位选 userSpaceOnUse，让 180 × 96 表示一块实际的重复区域。文字中心用宽高的一半计算。将旋转应用到 pattern，再让一个覆盖容器的 rect 引用该图案。这样容器拉伸时浏览器负责铺满，React 无须按像素或行列重新生成文字节点。

同一页面的多张凭证可能有不同标记。用 useId 为每个 pattern 创建独立名称，避免第二个 rect 误用第一个人的图案。文字作为 React 文本子节点交给 SVG，样式使用 pointer-events: none，以免拦住下层的演示按钮。整层使用 aria-hidden，因此“演示数据”也单独写进可读标题。水印可以被页面访问者修改或移除，只承担视觉提醒，不承担权限管理。

## 码图由谁生成，状态由谁负责

参考 [Ant Design QRCode 的状态定义](https://unpkg.com/antd@5.24.5/es/qr-code/interface.d.ts)，生成工作交给 [qrcode.react](https://github.com/zpao/qrcode.react)，使用它的 QRCodeSVG。当前依赖是运行时依赖，单独检出本章后需要按更新后的锁文件安装。这里固定黑码白底，四周保留四个模块的空白。模块是矩阵中的一个格子，不能简单替换成四个 CSS 像素。内容越长，同样大小下每个格子越小。我们给业务入口设定 900 个 UTF-8 字节的上限，方便在编码前拒绝异常输入。这个工程上限并不保证所有手机都能在所有印刷尺寸下读出。

active 才渲染码图。loading、scanned、expired 移除旧 SVG 并显示文字。过期时点击刷新只请求上层提供新值，不在组件里擅自延长有效期。此前下载过的图片仍可能存在，实际有效期由接收请求的服务判断。

## 先验结构，再验解码

执行 pnpm test tests/extras-marks.test.tsx。测试比较两个 pattern 的引用，检查带尖括号的文字不会变成 HTML，并确认过期后找不到码图。只知道 path 发生变化还不能证明内容正确。额外的解码实验将两个独立样本渲染为 256 像素的码图，再用另一套解码器 jsQR 读取像素，逐字比较结果。两个样本分别是示例中的网址和 `AiDeal UI 核对单 42`，两次读取都与原文相同。发布前还要在真实印刷尺寸和目标手机上复核。

现在把刚刚加入的 value、status、errorLevel 交给 AI 编程助手。它如何知道本库没有 type="canvas"，也不能把 status 拼成 "disabled"？下一篇从 TypeScript 的公开接口提取 components.json，给组件目录和 AI 工具一份可以验证的参数清单。
