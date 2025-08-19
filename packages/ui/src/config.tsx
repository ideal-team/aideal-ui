import {createContext,useContext,useMemo,type ReactNode} from 'react'
export type Config={disabled:boolean;locale:string;dir:'ltr'|'rtl';theme:'light'|'dark'}
const defaults:Config={disabled:false,locale:'zh-CN',dir:'ltr',theme:'light'}
const Context=createContext<Config>(defaults)
export function useConfig(){return useContext(Context)}
export function mergeConfig(parent:Config,local:Partial<Config>):Config{
  return {disabled:local.disabled??parent.disabled,locale:local.locale??parent.locale,
    dir:local.dir??parent.dir,theme:local.theme??parent.theme}
}
export function ConfigProvider({disabled,locale,dir,theme,children}:Partial<Config>&{children:ReactNode}){
  const parent=useConfig()
  const value=useMemo(()=>mergeConfig(parent,{disabled,locale,dir,theme}),[parent,disabled,locale,dir,theme])
  return <Context.Provider value={value}>
    <div className="ad-scope" lang={value.locale} dir={value.dir} data-theme={value.theme}>{children}</div>
  </Context.Provider>
}
