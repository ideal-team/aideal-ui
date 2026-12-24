import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ConfigProvider } from 'aideal-ui';
import LogViewer from '../../.generated/demos/C24';
import DepartmentField from '../../.generated/demos/C88';
import '../../site/site.css';

function ComponentChecks() {
  const [dark, setDark] = useState(false);
  return (
    <ConfigProvider mode={dark ? 'dark' : 'light'} className="lib-site">
      <button type="button" onClick={() => setDark(!dark)}>
        切换明暗主题
      </button>
      <div className="lib-live">
        <LogViewer />
        <DepartmentField />
      </div>
    </ConfigProvider>
  );
}
createRoot(document.getElementById('root')!).render(<ComponentChecks />);
