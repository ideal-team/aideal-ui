import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import 'aideal-ui/style.css';
import { components } from './demos/components';

const host = document.getElementById('sample')!;
const root = createRoot(host);

function Sample({ name }: { name: string }) {
  const Demo = components[name];
  if (!Demo || !Object.hasOwn(components, name)) throw new Error('Unknown sample ' + name);
  // Mark only committed renders. There is no placeholder element in the sample container.
  useEffect(() => {
    host.dataset.mounted = name;
    return () => {
      delete host.dataset.mounted;
    };
  }, [name]);
  return <Demo />;
}

Object.assign(window, {
  sampleHarness: {
    names: Object.keys(components).sort(),
    mount(name: string) {
      root.render(<Sample name={name} />);
    },
    unmount() {
      root.unmount();
    },
  },
});
