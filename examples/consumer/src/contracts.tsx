import { Select, Slider, type TableProps } from 'aideal-ui';

// These examples participate only in tsc. If an invalid call starts compiling, TS2578 fails the build.
// @ts-expect-error A scalar cannot represent a multiple selection.
export const badSelection = <Select aria-label="发货仓" options={[]} mode="multiple" value={0} />;
// @ts-expect-error Two bounds are required in range mode.
export const badRange = <Slider range value={[10]} />;
// @ts-expect-error A single-value slider cannot accept a pair.
export const badSingle = <Slider value={[10, 20]} />;
type Row = { id: number; labels: string[] };
// @ts-expect-error An array field cannot serve as a row key.
export const badKey: TableProps<Row>['rowKey'] = 'labels';
