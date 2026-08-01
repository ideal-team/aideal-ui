# 57 · Image 的备用图也坏了怎么办？让 Carousel 给用户留出阅读时间

上一篇把处理人放进备注，这一篇把订单凭证放到旁边。客服刚准备点开图片，轮播自动翻到了下一张。返回上一张后原图加载失败，备用图也无法访问。若错误处理器每次都给 src 重新赋值，一张无法访问的图片就可能让页面不断重试。

## 按资源记录尝试次数

参考 [Ant Design Image](https://unpkg.com/antd@5.24.5/es/image/index.js) 的预览配置。这里默认只显示缩略图，显式提供 preview 且 alt 非空时才出现预览按钮。弹窗复用前文的 Modal，关闭后销毁大图节点。当前版本不包含预览组、缩放或旋转操作。

加载状态沿用 Avatar 的思路，src、srcSet、fallback 共同决定内部图片实例的 key。首次失败切换到备用地址，清除 srcSet，避免浏览器继续选中原来的高分屏资源。再次失败就退到文字。替换成另一张图片时恢复初始状态。备用图片可能只是统一占位图，所以不再提供预览。需要额外注意，凭证读取失败时应用仍应给出重试或联系客服入口，不能把占位文字等同于已核验。

## 凭证轮播示例

```tsx
import { Carousel, Image } from 'aideal-ui';
import 'aideal-ui/style.css';

function ticket(no: number) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="160">'
    + '<rect width="300" height="160" fill="#e5efff"/>'
    + '<text x="24" y="90" font-size="28" fill="#173461">ORDER ' + no + '</text></svg>';
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
export default function Proof() {
  return <Carousel label="发货凭证" autoplay autoplaySpeed={6000}>
    <Image src={ticket(1)} alt="订单 1" preview width={300} />
    <Image src={ticket(2)} alt="订单 2" preview width={300} />
  </Carousel>;
}
```

图是固定模板和数字拼出的本地演示数据。真实凭证应由受控存储提供。示例用 data URL，部署站点若限制图片来源，请改用站内静态资源。

[Ant Design Carousel](https://unpkg.com/antd@5.24.5/es/carousel/index.js) 采用 slick 实现轮播并提供跳转方法。我们的组件保留 prev、next、goTo、dots 和 autoplay，先实现一屏一张。用 hidden 隐藏非当前页，让键盘用户不会 Tab 到另一张图的控件。保留挂载能保持各页状态，代价是隐藏页仍可能下载图片，适用于少量凭证。大量图片请先做分页或按需装载。

## 把自动播放当成随时能取消的任务

每次只安排一次 setTimeout。当前页、间隔或播放条件变化时清理旧任务。鼠标移入暂停，离开后可以继续；键盘焦点进入则持续暂停，直到使用者主动播放。标签页隐藏时停止计时，减少动态效果开启时关闭自动播放。自动翻页时也关闭内容区的主动播报，手动切换时改为 polite。

执行 pnpm test tests/extras-media.test.tsx。测试连续派发两次图片错误，检查备用地址和文字回退。轮播用假时钟推进两个周期，中间把焦点放入控件，第二个周期不应翻页。卸载后计时器数量归零。实际验收还要切换浏览器标签页、调整系统动效偏好、检查关闭预览后能否继续用键盘操作。

接下来客服希望同时比对文字和图片。给左右两栏增加拖动手柄后，需要把容器尺寸、指针位置和键盘步长放到同一个坐标系里。
