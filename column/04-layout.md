# 04 · 从两个按钮扩展到响应式结算页，间距到底归谁管

上一章的保存按钮要和取消按钮共存。给取消按钮加 margin-right 看似简单，直到权限判断把保存按钮移除，行末留下空白；切成 RTL，间距还跑到了另一侧。先把问题拆成三类。操作之间的距离属于父容器，内容分组属于布局，视觉装饰不应成为一段重复朗读的内容。

## 从一行操作到两栏布局

```tsx
import { Button, Container, Layout, Row, Col, Divider, Space } from 'aideal-ui';

export default function Order() {
  return <Container width={960}>
    <Layout>
      <Layout.Header>核对收货信息</Layout.Header>
      <Layout.Content as="div">
        <Row gutter={[8,16]}>
          <Col span={24} md={16}>收货地址</Col>
          <Col span={24} md={8}>总计 260 元</Col>
        </Row>
        <Divider />
        <Space wrap>
          <Button>取消</Button>
          <Button type="primary">确认订单</Button>
        </Space>
      </Layout.Content>
    </Layout>
  </Container>;
}
```

读 [Flex](https://ant.design/components/flex/) 和 [Space](https://ant.design/components/space/) 时可关注子节点结构。本章把 Flex 做成原生 flex 容器，Space 复用它并给出行内布局、居中和可选装饰。操作按钮之间使用 gap，自然不会在首尾增加额外边距。Children.toArray 先展开数组并跳过空节点。若再用 filter(Boolean)，数字 0 代表的待处理数就消失了。分隔符放在第二项及其后的片段开头，原有元素保持 key。这里的 split 只接收装饰内容，不应塞入可聚焦按钮。换行时装饰可单独占一行，可能换行的工具条建议只用 gap。

## 24 栏如何计算

对照 [Grid](https://ant.design/components/grid/) 的跨度模型，Row 用 CSS Grid 创建 24 条轨道。给定内部宽度 W、列间距 g，每轨宽度是 (W − 23g) / 24。跨度 n 的元素还会吃掉其中 n − 1 个间隙。两栏各占 12 轨时，每栏宽度恰好是 (W − g) / 2。这里有个实际限制，若容器宽度小于 23g，轨道缩到零也放不下间距。窄屏请缩小 gutter，或直接切到竖向 Flex。我们没有实现负边距式栅格的 offset、order 和隐藏语义。

断点通过 CSS 读取自定义属性，首屏不依赖 window 宽度。md 从 768 像素生效，lg 从 992 生效。缺失的大断点继承最近的小断点。长订单号还需要 min-width:0 和 overflow-wrap，否则即使列宽算对了，内容也可能把页面撑出横向滚动条。

## 检验语义和顺序

参考 [Layout](https://ant.design/components/layout/) 和 [Divider](https://ant.design/components/divider/)，Content 默认映射到 main，页面只应有一个可见主区。当前官网在第 73 篇增加了 as 属性，嵌入已有主区时使用 div。检出本章最初的提交时请省略 as，单独渲染这个页面。纵向分隔使用逻辑边框，独立 Divider 暴露 separator 和方向。跑 pnpm test tests/layout.test.tsx 可以捕获 0 丢失、空节点分隔和跨度继承。再用浏览器把视口从 767 调到 768，确认 DOM 顺序没变，键盘仍按书写顺序访问按钮。jsdom 不做真实排版，不能根据快照推断换行效果。

接下来在 Flex 中加入一个需要服务端审批的选项。此时布局已经确定，交互后谁能改变勾选状态才是新的问题。
