import type {Batch} from './orders.js'
export type Request=Omit<Batch,'readonly'>&{key:string;reason:string;address?:string;proof?:string}
export type RecordItem={receipt:string;request:Request}
export function ledger():{submit:(req:Request,dropReply?:boolean)=>RecordItem;history:()=>RecordItem[]}
