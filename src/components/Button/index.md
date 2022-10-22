---
nav:
  title: Components
  path: /components
group:
  title: 通用
  path: /components/base
  order: 0
---

# Button

## 基础用法

按钮分为 主要按钮、次要按钮、虚线按钮、线形按钮和文本按钮五种

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <Button type="primary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
        primary
      </Button>
      <Button type="secondary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
        secondary
      </Button>
      <Button type="dashed" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
        dashed
      </Button>
      <Button type="outline" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
        outline
      </Button>
      <Button type="text" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
        text
      </Button>
    </div>
  );
};
```

## 按钮尺寸

按钮分为：小、中、大，三种尺寸，默认为中

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <Button size="small">按钮</Button>
      <span style={{ display: 'inline-block', width: '20px' }} />
      <Button size="middle">按钮</Button>
      <span style={{ display: 'inline-block', width: '20px' }} />
      <Button size="large">按钮</Button>
    </div>
  );
};
```

## 按钮状态

按钮状态分为 警告，危险，成功 三种，可以与按钮类型同时生效，优先级高于按钮类型。

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button status="warning" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          warning
        </Button>
        <Button type="secondary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          secondary
        </Button>
        <Button type="dashed" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          dashed
        </Button>
        <Button type="outline" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          outline
        </Button>
      </p>
      <p>
        <Button type="primary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          primary
        </Button>
        <Button type="secondary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          secondary
        </Button>
        <Button type="dashed" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          dashed
        </Button>
        <Button type="outline" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          outline
        </Button>
      </p>
      <p>
        <Button type="primary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          primary
        </Button>
        <Button type="secondary" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          secondary
        </Button>
        <Button type="dashed" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          dashed
        </Button>
        <Button type="outline" style={{ 'margin-right': '20px', 'margin-bottom': '20px' }}>
          outline
        </Button>
      </p>
    </div>
  );
};
```

## 禁用按钮

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button size="small">按钮</Button>
      </p>
      <p>
        <Button size="middle">按钮</Button>
      </p>
      <p>
        <Button size="large">按钮</Button>
      </p>
    </div>
  );
};
```

## 按钮状态 1

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button type="primary">按钮</Button>
      </p>

      <p>
        <Button size="middle">按钮</Button>
      </p>
      <p>
        <Button size="large">按钮</Button>
      </p>
    </div>
  );
};
```

## 禁用按钮 2

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button size="small">按钮</Button>
      </p>
      <p>
        <Button size="middle">按钮</Button>
      </p>
      <p>
        <Button size="large">按钮</Button>
      </p>
    </div>
  );
};
```

## 按钮状态 3

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button type="primary">按钮</Button>
      </p>

      <p>
        <Button size="middle">按钮</Button>
      </p>
      <p>
        <Button size="large">按钮</Button>
      </p>
    </div>
  );
};
```

## 禁用按钮 4

```tsx
import React from 'react';
import { Button } from 'aideal-ui';
export default () => {
  return (
    <div>
      <p>
        <Button size="small">按钮</Button>
      </p>
      <p>
        <Button size="middle">按钮</Button>
      </p>
      <p>
        <Button size="large">按钮</Button>
      </p>
    </div>
  );
};
```
