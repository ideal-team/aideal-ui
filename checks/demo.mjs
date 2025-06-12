import { writeFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../.build/src/Button.js';

// 仅左栏故意改写默认值，不修改实验源码。两栏都通过同一个 Button 生成原生标签。
function WrongButton({ htmlType = 'submit', ...rest }) {
  return h(Button, { htmlType, ...rest });
}

function panel(wrong) {
  const Component = wrong ? WrongButton : Button;
  const label = wrong ? '错误版 · 默认 submit' : '正确版 · 默认 button';
  const buttons = renderToStaticMarkup(h('div', { className: 'actions' },
    h(Component, null, '预览订单'),
    h(Component, { htmlType: 'submit' }, '提交订单'),
    h(Component, { disabled: true }, '暂不可用')
  ));
  return `<form class="${wrong ? 'wrong' : 'right'}" aria-label="${label}">
    <h2>${label}</h2>
    <div class="order"><span>订单 #1024</span><strong>¥ 128.00</strong></div>
    ${buttons}
    <div class="count" role="status" aria-live="polite" aria-atomic="true">
      <div><span>提交次数</span><strong class="total">0</strong></div>
      <p class="note">等待操作</p>
    </div>
    <details><summary>查看预览按钮的原生 HTML</summary><code>${renderToStaticMarkup(h('span', null,
      renderToStaticMarkup(h(Component, null, '预览订单'))))}</code></details>
  </form>`;
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'">
<title>预览为什么提交了订单？ · AiDeal UI</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f3f5f9;color:#172640;font:16px/1.65 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif}
main{max-width:1024px;margin:auto;padding:clamp(28px,6vw,84px) clamp(16px,4vw,38px)}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #d4deea;padding-bottom:18px}
header span{font-size:13px;font-weight:750;letter-spacing:.07em;color:#31508a}
h1{font-size:clamp(25px,4vw,40px);line-height:1.3;margin:32px 0 12px}
p{margin:0;color:#435472}
section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;margin:28px 0 22px}
form{border:1px solid #d9e1eb;background:#fff;border-radius:18px;padding:clamp(16px,2.55vw,30px);box-shadow:0 8px 22px #22335208;min-width:0}
.wrong{--tone:#a63319;--wash:#fff2ed}
.right{--tone:#056556;--wash:#e9f8f3}
h2{display:flex;align-items:center;gap:10px;font-size:18px;margin:0;color:var(--tone)}
h2:before{content:'';background:var(--tone);width:9px;height:9px;border-radius:50%}
.order,.count div{display:flex;align-items:center;justify-content:space-between;gap:8px}
.order{margin:24px 0 14px;padding-top:18px;border-top:1px dashed #d4deea;font-size:15px}
.order strong,.total{font-variant-numeric:tabular-nums}
.actions{display:flex;flex-wrap:wrap;gap:8px}
button{cursor:pointer;border:1px solid #adbed8;font:inherit;font-size:14px;font-weight:600;color:#224584;padding:8px 13px;min-height:44px;border-radius:9px;background:#fff}
button:focus-visible,summary:focus-visible{outline:3px solid #c07700;outline-offset:3px}
button:enabled:hover{border-color:#3453a2;box-shadow:0 2px 6px #16388523}
.actions button:first-child{background:#254eb6;color:#fff;border-color:#254eb6}
.actions button:first-child:hover{background:#143c9a}
button:disabled{color:#626e80;background:#f1f3f6;border-color:#e3e8ef;cursor:not-allowed}
.count{background:var(--wash);color:var(--tone);border-radius:12px;padding:11px 16px 16px;margin:22px 0 15px}
.count span{font-size:15px;font-weight:650}
.total{font-size:36px;line-height:1.3}
.note{font-size:14px;color:var(--tone);margin-top:6px}
details,footer{font-size:14px;color:#465875}
summary{cursor:pointer;padding:5px 0}
code{display:block;padding:12px;background:#f3f5f9;overflow-wrap:anywhere;border-radius:8px}
@media(max-width:770px){section{grid-template-columns:1fr;gap:14px}form{padding:18px}.order{margin-top:14px;padding-top:12px}.count{margin-top:14px}.actions button{padding-inline:9px}}
</style>
</head>
<body>
<main>
  <header><span>AiDeal UI　/　实验 01</span><button type="button" id="reset">重置计数</button></header>
  <h1>为什么点了预览，订单却提交了？</h1>
  <p>先在两张订单中各点一次“预览订单”，观察计数。再各点一次“提交订单”，对比结果。</p>
  <section aria-label="订单表单对照实验">${panel(true)}${panel(false)}</section>
  <footer>仅在本页统计浏览器触发的表单提交事件。数据不会发送或保存。页面使用 React 生成的静态 HTML，未验证 React 事件绑定或服务端接收结果。</footer>
  <noscript>请启用 JavaScript 后重新打开此文件，以便记录提交次数。</noscript>
</main>
<script>
for (const form of document.forms) {
  let count = 0;
  const preview = form.querySelector('.actions button');
  const total = form.querySelector('.total');
  const note = form.querySelector('.note');
  preview.addEventListener('click', () => {
    note.textContent = '已预览。普通按钮不会提交表单。';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    total.textContent = String(++count);
    note.textContent = event.submitter === preview
      ? '预览误提交。默认类型是 submit，触发了表单提交。'
      : '明确提交。提交按钮触发了表单提交。';
  });
  document.getElementById('reset').addEventListener('click', () => {
    count = 0;
    total.textContent = '0';
    note.textContent = '等待操作';
  });
}
</script>
</body>
</html>
`;
writeFileSync('demo.html', html);
console.log('[演示] 已生成 demo.html，直接用浏览器打开即可。');
