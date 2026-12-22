import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Button,
  ConfigProvider,
  Form,
  Input,
  Modal,
  Rate,
  Select,
  Slider,
  Table,
  useFormField,
  type SelectOption,
  type TableColumn,
  type TreeKey,
} from 'aideal-ui';
import 'aideal-ui/style.css';
import './app.css';

interface Draft {
  customer: string;
  stores: TreeKey[];
  budget: [number, number];
  rating: number;
}
interface Order extends Draft {
  id: number;
}

const warehouses: readonly SelectOption[] = [
  { value: 0, label: '东莞一仓' },
  { value: 'sz', label: '深圳二仓' },
  { value: 'gz', label: '广州仓', disabled: true },
];

function names(keys: readonly TreeKey[]) {
  return keys
    .map((key) => warehouses.find((w) => w.value === key)?.label ?? String(key))
    .join('、');
}

function amount([min, max]: Draft['budget']) {
  return min + ' 至 ' + max + ' 元';
}

const columns: readonly TableColumn<Order>[] = [
  { key: 'id', title: '单号', render: (row) => '#' + row.id },
  { key: 'customer', title: '客户', dataIndex: 'customer' },
  { key: 'stores', title: '发货仓', render: (row) => names(row.stores) },
  { key: 'budget', title: '运费预算', render: (row) => amount(row.budget) },
  {
    key: 'rating',
    title: '评分',
    align: 'end',
    sorter: (a, b) => a.rating - b.rating,
    render: (row) => row.rating + ' 星',
  },
];

function Orders() {
  const [dark, setDark] = useState(false);
  const [rows, setRows] = useState<Order[]>([
    { id: 1001, customer: '远山文具', stores: ['sz'], budget: [50, 250], rating: 5 },
  ]);
  const [pending, preview] = useState<Readonly<Draft> | null>(null);
  const [receipt, setReceipt] = useState('');
  const form = Form.useForm<Draft>({ customer: '', stores: [], budget: [100, 400], rating: 3 });

  const budget = useFormField(form, 'budget');
  const rating = useFormField(form, 'rating');

  function commit() {
    if (!pending) return;
    const id = 1001 + rows.length;
    setRows([...rows, { id, ...pending }]);
    preview(null);
    setReceipt('已创建订单 #' + id);
    form.resetFields();
  }

  return (
    <ConfigProvider mode={dark ? 'dark' : 'light'} className="desk">
      <main>
        <header className="toolbar">
          <div>
            <span className="kicker">配送调度台</span>
            <h1>订单登记</h1>
          </div>
          <Button aria-pressed={dark} onClick={() => setDark(!dark)}>
            切换主题
          </Button>
        </header>
        <Form
          aria-label="新增配送订单"
          className="order-editor"
          form={form}
          rules={{
            customer: (v) => (v.trim() ? undefined : '请填写客户名称'),
            stores: (keys) => (keys.length ? undefined : '请选择发货仓'),
          }}
          onFinish={(values) => preview(values)}
        >
          <Form.Item form={form} name="customer" label="客户名称" required>
            {({ control, value, setValue }) => (
              <Input
                {...control}
                value={value}
                onValueChange={setValue}
                placeholder="输入客户名称"
              />
            )}
          </Form.Item>
          <Form.Item form={form} name="stores" label="发货仓" required>
            {({ control, value, setValue }) => (
              <Select
                {...control}
                mode="multiple"
                aria-label="发货仓"
                allowClear
                options={warehouses}
                value={value}
                onChange={setValue}
              />
            )}
          </Form.Item>
          <div className="budget">
            <strong>运费预算</strong>
            <Slider
              range
              name="budget"
              min={0}
              max={500}
              step={50}
              aria-label="运费预算"
              ariaLabelForHandle={['预算下限', '预算上限']}
              value={budget.value}
              onChange={budget.setValue}
            />
            <output>{amount(budget.value)}</output>
          </div>
          <Rate
            name="rating"
            legend="服务评分"
            allowHalf
            allowClear={false}
            value={rating.value}
            onChange={rating.setValue}
          />
          <div className="actions">
            <Button htmlType="submit" type="primary">
              提交核对
            </Button>
            <Button htmlType="reset">重置草稿</Button>
            <output aria-live="polite">{receipt}</output>
          </div>
        </Form>
        <Table<Order> rowKey="id" caption="今日订单" dataSource={rows} columns={columns} />
        <Modal
          open={pending !== null}
          title="核对配送"
          okText="确认入单"
          cancelText="返回修改"
          onCancel={() => preview(null)}
          onOk={commit}
        >
          {pending && (
            <dl>
              <dt>客户</dt>
              <dd>{pending.customer}</dd>
              <dt>发货仓</dt>
              <dd>{names(pending.stores)}</dd>
              <dt>运费预算</dt>
              <dd>{amount(pending.budget)}</dd>
              <dt>服务评分</dt>
              <dd>{pending.rating} 星</dd>
            </dl>
          )}
        </Modal>
      </main>
    </ConfigProvider>
  );
}

const root = document.querySelector('#root');
if (!root) throw new Error('Missing app root');
createRoot(root).render(
  <StrictMode>
    <Orders />
  </StrictMode>,
);
