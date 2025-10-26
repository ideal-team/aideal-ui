import type {ButtonProps} from './Button.js'
type InvalidPair = {children:string,href:string,htmlType:'submit'}
type Reject<T extends false> = T
type PairMustFail = Reject<InvalidPair extends ButtonProps ? true : false>
export type ButtonModeCheck = PairMustFail
