import { members } from './component-members.mjs';
const compoundNames = new Map([...members].map(([name, value]) => [name.toLowerCase(), value]));

// Short labels or common use cases missing from the generated descriptions.
// These only enrich existing exports. An alias cannot introduce a new component.
const aliases = {
  Affix: '固钉 吸顶',
  Alert: '警告提示',
  Anchor: '锚点',
  App: '应用容器',
  AutoComplete: '自动完成 自动补全 自由输入 邮箱',
  Badge: '徽标 角标',
  Breadcrumb: '面包屑',
  Button: '按钮',
  Calendar: '日历',
  Card: '卡片',
  Carousel: '轮播 走马灯',
  Cascader: '级联选择',
  Checkbox: '复选框 多选框',
  CheckboxGroup: '复选框组',
  Collapse: '折叠面板',
  ColorPicker: '颜色选择器',
  ConfigProvider: '全局配置',
  DatePicker: '日期选择器',
  Descriptions: '描述列表',
  Divider: '分割线',
  Drawer: '抽屉',
  Dropdown: '下拉菜单',
  Empty: '空状态',
  Flex: '弹性布局',
  FloatButton: '悬浮按钮',
  Form: '表单',
  FormItem: '表单项',
  Grid: '栅格',
  Image: '图片',
  Input: '输入框',
  InputNumber: '数字输入框',
  Layout: '布局',
  List: '列表',
  Menu: '导航菜单',
  Message: '轻提示',
  Modal: '对话框 弹窗',
  Notification: '通知',
  Pagination: '分页',
  Popconfirm: '气泡确认框',
  Popover: '气泡卡片',
  Progress: '进度条',
  Radio: '单选框',
  RadioGroup: '单选框组',
  RangePicker: '日期范围',
  Result: '结果页',
  Segmented: '分段控制器',
  Select: '选择器 下拉框 部门 现有选项',
  Skeleton: '骨架屏',
  Slider: '滑动输入条',
  Space: '间距',
  Spin: '加载中',
  Splitter: '分隔面板',
  Statistic: '统计数值',
  Steps: '步骤条',
  Switch: '开关',
  Table: '表格 排序 筛选',
  Tabs: '标签页',
  Tag: '标签',
  TextArea: '多行输入框',
  Timeline: '时间轴',
  TimePicker: '时间选择器',
  Tooltip: '文字提示',
  Transfer: '穿梭框',
  Tree: '树形控件',
  TreeSelect: '树选择',
  Typography: '排版',
  Upload: '文件上传',
  VirtualList: '虚拟列表',
  VirtualTable: '虚拟表格',
  VirtualTree: '虚拟树',
};

export function searchComponents(items, query) {
  const key = query.normalize('NFKC').trim().toLowerCase();
  if (!key) return [];

  // Overlapping pairs also find "部门" inside a sentence without a tokenizer.
  const compact = key.replace(/[.\s_-]/g, '');
  const requested = new Set();
  for (const [member] of key.matchAll(/\b[a-z][a-z0-9]*\s*\.\s*[a-z][a-z0-9]*\b/g)) {
    const name = compoundNames.get(member.replace(/\s/g, ''));
    if (name) requested.add(name);
  }
  const words = new Set(key.match(/[a-z][a-z0-9]+/g));
  const pairs = new Set(Array.from(key.matchAll(/(?=(\p{Script=Han}{2}))/gu), (m) => m[1]));
  function score(item) {
    const name = item.name.toLowerCase();
    const description = item.description.toLowerCase();
    const labels = Object.hasOwn(aliases, item.name) ? aliases[item.name] : '';
    if (name === key) return 1000;
    if (requested.has(item.name)) return 975;
    if (name === compact) return 950;
    if (labels.split(' ').includes(key)) return 900;
    if (name.startsWith(key)) return 800;
    if (name.includes(key)) return 700;
    if ((name + ' ' + description).includes(key)) return 600;
    if (labels.includes(key)) return 500;
    if (words.has(name)) return 400;

    let points = 0;
    for (const pair of pairs) {
      if (labels.includes(pair)) points += 3;
      else if (description.includes(pair)) points++;
    }
    // Ignore isolated coincidences such as “一个” in a longer request.
    return points >= 2 ? points : 0;
  }

  return items
    .map((item) => ({ item, score: score(item) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((hit) => hit.item);
}
