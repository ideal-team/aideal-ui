import { useRef, useState, type ReactNode } from 'react';
import {
  Bubble,
  Button,
  Form,
  Input,
  InputNumber,
  NativeSelect,
  Sender,
  Table,
  Tabs,
  useForm,
  useFormField,
  useTextStream,
  type TableColumn,
  type TableSort,
} from 'aideal-ui';
import './showcase.css';

const products = [
  { name: '渐变海报', price: 128 },
  { name: '几何日历', price: 68 },
  { name: '色彩手册', price: 236 },
  { name: '网格笔记本', price: 42 },
];

type Order = {
  id: number;
  client: string;
  product: number;
  count: number;
  sent: boolean;
};
const initial: Order[] = [
  { id: 1048, client: '青山工作室', product: 0, count: 4, sent: false },
  { id: 1047, client: '弧线设计', product: 1, count: 6, sent: true },
  { id: 1046, client: '十点半书店', product: 2, count: 2, sent: false },
  { id: 1045, client: '木南文化', product: 3, count: 5, sent: true },
  { id: 1044, client: '微光空间', product: 0, count: 1, sent: true },
  { id: 1043, client: '苔绿社', product: 2, count: 5, sent: false },
  { id: 1042, client: '小径杂货', product: 3, count: 8, sent: true },
  { id: 1041, client: '留白咖啡', product: 1, count: 4, sent: true },
];
const total = ({ count, product }: Pick<Order, 'product' | 'count'>) =>
  count * products[product].price;
const sum = (orders: Order[]) => orders.reduce((n, row) => n + total(row), 0);
const money = (value: number) => '¥' + value.toLocaleString('zh-CN');
const status = (order: Order) => (order.sent ? '已发货' : '待发货');

const glyphs = {
  table: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 10h18M10 10v10" />
    </>
  ),
  new: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  star: (
    <>
      <path d="M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4Z" />
      <path d="M19 2v6m-3-3h6" />
    </>
  ),
  reset: <path d="M4 10a8 8 0 1 1 1.7 7M4 4v6h6" />,
  search: (
    <>
      <circle cx="10" cy="10" r="6.5" />
      <path d="m15 15 6 6" />
    </>
  ),
  check: <path d="m5 13 4 4L19 7" />,
};
function Glyph({ name }: { name: keyof typeof glyphs }) {
  return (
    <svg
      aria-hidden="true"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[name]}
    </svg>
  );
}

function Cover({ product }: { product: number }) {
  return (
    <svg className="ad-cover" viewBox="0 0 42 50" aria-hidden="true">
      {
        [
          <g key="poster">
            <rect width="42" height="50" fill="#194fcc" />
            <path fill="#81daff" d="M-4 48 42 2v46Z" />
            <circle cx="13" cy="14" r="8" fill="#fae28b" />
            <path d="M-5 57 43 9v48" fill="#fc8885" />
            <path d="M0 36 34 2M0 42 40 2" stroke="white" strokeWidth="1.1" />
          </g>,
          <g key="calendar">
            <rect width="42" height="50" fill="#ffdeb1" />
            <path d="M0 15h42v20H0Z" fill="#e35b38" />
            <path d="M0 15a21 21 0 0 0 42 0" fill="#f79654" />
            <circle cx="21" cy="24" r="9" fill="#ffefba" />
            <path d="M6 6h10M6 42h30" stroke="#9a4027" strokeWidth="2" />
          </g>,
          <g key="color">
            <rect width="42" height="50" fill="#d1ebe4" />
            <path d="M0 34C12 34 6 18 22 18S29 4 42 4V50H0" fill="#128775" />
            <path d="M0 43c18 0 12-15 25-15s9-10 17-10v32H0" fill="#76c7b2" />
            <circle cx="11" cy="11" r="5" fill="#fff9c4" />
          </g>,
          <g key="grid">
            <rect width="42" height="50" fill="#6350b4" />
            {Array.from({ length: 8 }, (_, i) => (
              <path
                key={i}
                d={`M${i * 7} 0v50M0 ${i * 7}h42`}
                stroke="#c6b4fb"
                strokeWidth=".8"
              />
            ))}
            <rect x="5" y="8" width="30" height="12" fill="#f4eeff" />
            <path stroke="#51457d" strokeWidth="2" d="M9 12h17m-17 4h12" />
          </g>,
        ][product]
      }
    </svg>
  );
}

function Snapshot({ orders, reset }: { orders: Order[]; reset: () => void }) {
  const sent = orders.filter((o) => o.sent);
  const pending = orders.filter((o) => !o.sent);
  const percentage = (sent.length / orders.length) * 100;
  return (
    <aside className="ad-stats" aria-label="销售概览">
      <div className="ad-stats-header">
        <strong>销售概览</strong>
        <button type="button" onClick={reset}>
          <Glyph name="reset" />
          重置示例
        </button>
      </div>
      <div className="ad-revenue">
        <span>订单总额</span>
        <strong>{money(sum(orders))}</strong>
      </div>
      <div className="ad-chart">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="50" stroke="#ffa959" strokeWidth="13" fill="none" />
          <circle
            cx="60"
            cy="60"
            r="50"
            stroke="#2457df"
            strokeWidth="13"
            fill="none"
            pathLength={100}
            transform="rotate(-90 60 60)"
            strokeDasharray={`${percentage} 100`}
          />
        </svg>
        <div>
          <strong>{orders.length}</strong>全部订单
        </div>
      </div>
      <div className="ad-legend">
        <span data-sent="yes">已发货</span>
        <strong>{sent.length} 单</strong>
        <span data-sent="no">待发货</span>
        <strong>{pending.length} 单</strong>
      </div>
      <div className="ad-stat-note">示例仅保存在当前页面</div>
    </aside>
  );
}

function NewOrder({ add }: { add: (row: Omit<Order, 'sent' | 'id'>) => void }) {
  const form = useForm({ client: '', product: 0, count: 1 as number | null });
  const { value: product } = useFormField(form, 'product');
  const { value: count } = useFormField(form, 'count');
  const input = useRef<HTMLInputElement>(null);
  return (
    <Form
      className="ad-create"
      form={form}
      rules={{
        client: (v) => (v.trim() ? undefined : '请填写客户名称'),
        count: (v) =>
          v != null && Number.isInteger(v) && v >= 1 && v <= 99
            ? undefined
            : '请输入 1 到 99 之间的整数',
      }}
      onFinishFailed={(errors) => {
        if (errors.client) input.current?.focus();
      }}
      onFinish={(values) => {
        if (values.count === null) return;
        form.resetFields();
        add({ client: values.client.trim(), product: values.product, count: values.count });
      }}
    >
      <Form.Item form={form} name="client" label="客户名称" required>
        {({ control, value, setValue }) => (
          <Input
            {...control}
            ref={input}
            allowClear
            maxLength={24}
            autoComplete="off"
            placeholder="例如，山海书店"
            value={value}
            onValueChange={setValue}
          />
        )}
      </Form.Item>
      <div className="ad-fields">
        <Form.Item form={form} name="product" label="商品">
          {({ control, value, setValue }) => (
            <NativeSelect
              {...control}
              value={value}
              onChange={(n) => {
                if (n !== null) setValue(n);
              }}
              options={products.map((p, i) => ({ label: p.name, value: i }))}
            />
          )}
        </Form.Item>
        <Form.Item form={form} name="count" label="数量" required>
          {({ control, value, setValue }) => (
            <InputNumber
              {...control}
              min={1}
              max={99}
              precision={0}
              value={value}
              onChange={setValue}
            />
          )}
        </Form.Item>
      </div>
      <div className="ad-preview" aria-live="polite">
        <Cover product={product} />
        <div>
          {products[product].name}
          <small>
            {money(products[product].price)} × {count ?? 0}
          </small>
        </div>
        <strong>{money(total({ product, count: count ?? 0 }))}</strong>
      </div>
      <div className="ad-submit">
        <Button htmlType="reset">清空</Button>
        <Button htmlType="submit" type="primary">
          创建订单
        </Button>
      </div>
    </Form>
  );
}

function answer(query: string, orders: Order[]) {
  const selected =
    query.includes('待发') || query.includes('未发')
      ? orders.filter((o) => !o.sent)
      : query.includes('已发')
        ? orders.filter((o) => o.sent)
        : orders;
  const named = selected.filter(
    (o) =>
      query.includes(o.client) ||
      query.includes(String(o.id)) ||
      query.includes(products[o.product].name),
  );
  const rows = named.length ? named : selected;
  if (!rows.length) return '当前没有符合条件的订单。';
  const biggest = rows.reduce((a, b) => (total(a) >= total(b) ? a : b));
  const describe = (o: Order) =>
    `#${o.id} · ${o.client}，${products[o.product].name} × ${o.count}，${money(total(o))}，${status(o)}`;
  if (/最高|最大|最多/.test(query)) return '金额最高的订单是 ' + describe(biggest) + '。';
  if (/总额|合计|总计|金额|销售额|多少/.test(query))
    return `共 ${rows.length} 笔订单，合计 ${money(sum(rows))}。`;
  if (named.length || /订单|待发|已发|未发/.test(query))
    return (
      rows.slice(0, 5).map(describe).join('\n') + (rows.length > 5 ? '\n仅显示前 5 笔。' : '')
    );
  return '可以按订单号、客户全名或商品名查询，也可以问我待发货的订单和销售总额。';
}

function Assistant({ orders }: { orders: Order[] }) {
  const [draft, setDraft] = useState('');
  const [question, setQuestion] = useState('');
  const task = useTextStream(async (text, signal, append) => {
    const response = answer(text, orders);
    for (const piece of response.match(/[\s\S]{1,6}/gu) ?? []) {
      if (signal.aborted) return;
      await new Promise<void>((resolve) => {
        const timer = setTimeout(done, 85);
        function done() {
          clearTimeout(timer);
          signal.removeEventListener('abort', done);
          resolve();
        }
        signal.addEventListener('abort', done, { once: true });
      });
      if (signal.aborted) return;
      append(piece);
    }
  });
  const busy = task.status === 'running';
  const ask = (text: string) => {
    setDraft('');
    setQuestion(text.trim());
    void task.start(text.trim());
  };
  return (
    <div className="ad-chat">
      <div className="ad-messages">
        {question && <Bubble content={question} placement="end" />}
        <Bubble
          avatar={
            <span className="ad-spark">
              <Glyph name="star" />
            </span>
          }
          variant="borderless"
          header={<strong>订单助手</strong>}
          loading={busy}
          content={
            question ? (
              <span aria-live={busy ? 'off' : 'polite'}>
                {task.text}
                {task.status === 'cancelled'
                  ? '（已停止）'
                  : task.status === 'error'
                    ? '查询失败，请重试。'
                    : ''}
              </span>
            ) : (
              '我能帮你在当前示例里查订单、算总额。试着选一个问题，或直接输入客户名称。'
            )
          }
        />
      </div>
      <div className="ad-questions">
        {['还有哪些订单待发货？', '哪笔金额最高？', '订单总额是多少？'].map((q) => (
          <Button key={q} onClick={() => ask(q)} disabled={busy} size="small" shape="round">
            {q}
          </Button>
        ))}
      </div>
      <Sender
        rows={1}
        maxLength={150}
        placeholder="按客户名称或订单号查询"
        value={draft}
        onChange={setDraft}
        aria-label="输入订单问题"
        onSubmit={ask}
        onCancel={task.cancel}
        loading={busy}
        footer={<small>本地规则演示，不连接模型</small>}
      />
    </div>
  );
}

export default function Showcase() {
  const [orders, save] = useState(initial);
  const [tab, setTab] = useState('orders');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('全部状态');
  const [sort, setSort] = useState<TableSort | null>(null);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState('');
  const [session, setSession] = useState(0);
  const [resetKey, setResetKey] = useState(0);
  const shell = useRef<HTMLDivElement>(null);
  const matched = orders.filter(
    (o) =>
      (filter === '全部状态' || filter === status(o)) &&
      [o.client, products[o.product].name, '#' + o.id].some((x) =>
        x.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  function goOrders() {
    setTab('orders');
    setPage(1);
    setSort(null);
    setFilter('全部状态');
    setQuery('');
    requestAnimationFrame(() =>
      shell.current
        ?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]')
        ?.focus({ preventScroll: true }),
    );
  }
  const columns: TableColumn<Order>[] = [
    {
      key: 'product',
      title: '商品',
      render: (o) => (
        <div className="ad-product">
          <Cover product={o.product} />
          <div>
            {products[o.product].name}
            <small>
              #{o.id} · {o.count} 件
            </small>
            <small className="ad-client-mobile">{o.client}</small>
          </div>
        </div>
      ),
    },
    { key: 'client', title: '客户', dataIndex: 'client' },
    {
      key: 'money',
      title: '金额',
      align: 'end',
      sorter: (a, b) => total(a) - total(b),
      render: (o) => <strong>{money(total(o))}</strong>,
    },
    {
      key: 'state',
      title: '状态',
      align: 'center',
      render: (o) => (
        <span className="ad-state" data-sent={o.sent ? 'yes' : 'no'}>
          {status(o)}
        </span>
      ),
    },
    {
      key: 'send',
      title: '操作',
      align: 'end',
      render: (o) =>
        o.sent ? (
          <span className="ad-done" role="img" aria-label="已完成">
            <Glyph name="check" />
          </span>
        ) : (
          <Button
            size="small"
            type="link"
            aria-label={`发货 #${o.id}`}
            onClick={() => {
              save((rows) => rows.map((row) => (row.id === o.id ? { ...row, sent: true } : row)));
              setSession((v) => v + 1);
              setNotice(`订单 #${o.id} 已发货`);
            }}
          >
            发货
          </Button>
        ),
    },
  ];
  const heading = (name: keyof typeof glyphs, title: string): ReactNode => (
    <span className="ad-tab">
      <Glyph name={name} />
      {title}
    </span>
  );
  return (
    <div className="ad-demo" ref={shell}>
      <div className="ad-workbench">
        <Tabs
          label="订单工作台"
          activeKey={tab}
          onChange={(next) => {
            setNotice('');
            setTab(next);
          }}
          items={[
            {
              key: 'orders',
              label: heading('table', '订单列表'),
              children: (
                <>
                  <div className="ad-tools">
                    <Input
                      type="search"
                      placeholder="搜索订单号、商品或客户"
                      aria-label="搜索订单"
                      allowClear
                      prefix={<Glyph name="search" />}
                      value={query}
                      onValueChange={(q) => {
                        setQuery(q);
                        setPage(1);
                        setNotice('');
                      }}
                    />
                    <NativeSelect
                      aria-label="订单状态"
                      value={filter}
                      onChange={(s) => {
                        if (s) setFilter(s);
                        setPage(1);
                        setNotice('');
                      }}
                      options={['全部状态', '已发货', '待发货'].map((value) => ({
                        value,
                        label: value,
                      }))}
                    />
                  </div>
                  <Table<Order>
                    caption="示例订单"
                    columns={columns}
                    rowKey="id"
                    dataSource={matched}
                    sort={sort}
                    onSortChange={(next) => {
                      setSort(next);
                      setPage(1);
                    }}
                    emptyText="没有匹配的订单"
                    pagination={{
                      pageSize: 4,
                      current: page,
                      showSizeChanger: false,
                      onChange: setPage,
                      hideOnSinglePage: true,
                    }}
                  />
                  <div className="ad-notice" role="status">
                    {notice || `共 ${matched.length} 笔订单`}
                  </div>
                </>
              ),
            },
            {
              key: 'create',
              label: heading('new', '新建订单'),
              children: (
                <NewOrder
                  key={resetKey}
                  add={(row) => {
                    const id = orders[0].id + 1;
                    save([{ ...row, id, sent: false }, ...orders]);
                    setSession((v) => v + 1);
                    setNotice(`已创建订单 #${id}`);
                    goOrders();
                  }}
                />
              ),
            },
            {
              key: 'assistant',
              label: heading('star', '智能问答'),
              children: <Assistant key={session} orders={orders} />,
            },
          ]}
        />
      </div>
      <Snapshot
        orders={orders}
        reset={() => {
          save(initial);
          setResetKey((v) => v + 1);
          setSession((v) => v + 1);
          setNotice('示例已重置');
          goOrders();
        }}
      />
    </div>
  );
}
