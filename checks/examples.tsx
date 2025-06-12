import { Button } from '../src/Button.js';

export const save = <Button disabled>保存</Button>;
export const submit = <Button htmlType="submit">提交订单</Button>;

// 反例只交给类型检查器，运行时不调用这个函数。
// 若未来放宽了接口，原本应失败的代码通过检查时，tsc 会报告 TS2578。
function rejectedExamples() {
  // @ts-expect-error TS2322 提交语义应通过 htmlType 指定
  <Button type="submit">提交订单</Button>;

  // @ts-expect-error TS2322 这个原型没有 busy 属性
  <Button busy={true}>保存</Button>;

  // @ts-expect-error TS2741 缺少必填的文字内容
  <Button />;
}
