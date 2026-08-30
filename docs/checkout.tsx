import { useState } from 'react';
import { Button, ConfigProvider, Space, Switch } from 'aideal-ui';
import 'aideal-ui/style.css';
export default function Checkout() {
  const [busy, set] = useState(false);
  return (
    <ConfigProvider>
      <Space>
        <Switch checked={busy} aria-label="模拟等待" onChange={set} />
        <Button type="primary" loading={busy && { delay: 200 }}>
          保存订单
        </Button>
      </Space>
    </ConfigProvider>
  );
}
