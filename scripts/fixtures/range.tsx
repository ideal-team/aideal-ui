import { Rate, Slider } from 'aideal-ui';
import { createRef } from 'react';

const ref = createRef<HTMLInputElement>();
const frozen = [2, 8] as const;
<Slider ref={ref} defaultValue={3} onChange={(n) => n.toFixed(2)} />;
<Slider
  range
  ref={ref}
  defaultValue={frozen}
  ariaLabelForHandle={['起价', '最高价']}
  onChange={([min, max]) => (max - min).toFixed(2)}
  onChangeComplete={([lo]) => lo.toFixed(1)}
/>;
<Rate allowHalf value={2.5} onChange={(score) => score.toFixed(1)} />;
// @ts-expect-error A tuple requires range mode.
<Slider value={[2, 8]} />;
// @ts-expect-error A range cannot accept a scalar.
<Slider range value={3} />;
// @ts-expect-error This API supports exactly two thumbs.
<Slider range defaultValue={[1, 2, 3]} />;
// @ts-expect-error The completion callback receives both bounds.
<Slider range onChangeComplete={(n: number) => n.toFixed(1)} />;
// @ts-expect-error Both thumbs need accessible names.
<Slider range ariaLabelForHandle={['起价']} />;
// @ts-expect-error Half steps use a boolean flag.
<Rate allowHalf="yes" />;
