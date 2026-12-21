import { ConfigProvider } from 'aideal-ui';
import 'aideal-ui/style.css';
import Showcase from '../site/Showcase';
export default function Demo() {
  return (
    <ConfigProvider>
      <Showcase />
    </ConfigProvider>
  );
}
