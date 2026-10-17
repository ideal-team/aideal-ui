import type {Batch} from './orders.js'
export type Request=Omit<Batch,'readonly'>&{key:string;reason:string;address?:string;proof?:string;department?:string;note?:string}
export type RecordItem={receipt:string;request:Request}
export function ledger(requireDepartment?:boolean):{submit:(req:Request,dropReply?:boolean)=>RecordItem;history:()=>RecordItem[]}
