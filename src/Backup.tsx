import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Download, Upload } from 'lucide-react'
import type { UserState } from './model'
import { backup, restore } from './storage'
import { trip } from './trip'

export function FileLink({text,type,name,children}:{text:string;type:string;name:string;children:ReactNode}) {
  const [url,setUrl]=useState('')
  useEffect(()=>{
    if (!text) { setUrl('');return }
    const href=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}))
    setUrl(href)
    return ()=>URL.revokeObjectURL(href)
  },[text,type])
  return <a className="fileLink" aria-disabled={!text || !url} href={text && url || undefined}
    download={'Disneyland-'+trip.date+'.'+name}><Download size={16}/>{children}</a>
}

export function Backup({state,commit}:{state:UserState;commit:(next:UserState)=>boolean}) {
  const input=useRef<HTMLInputElement>(null)
  const [notice,setNotice]=useState('')
  const [pending,setPending]=useState<UserState>()
  const [reading,setReading]=useState(false)
  async function read(file:File) {
    setNotice('');setPending(undefined);setReading(true)
    try {
      if (file.size>5*1024*1024) throw Error('文件超过 5 MB')
      setPending(restore(await file.text()))
    } catch { setNotice('无法导入，请选择本行程有效的 JSON 备份（5 MB 以内）。当前数据未更改。') }
    finally { setReading(false) }
  }
  return <section className="panel planPanel">
    <b>本机数据备份</b>
    <p className="fine">将随身清单、评分、核销、备注、所有路线、活动时间与收藏存入“文件”。更换浏览器、清缓存或添加到主屏幕前请先备份。</p>
    <div className="actions">
      <FileLink name="json" type="application/json" text={backup(state)}>导出 JSON</FileLink>
      <button disabled={reading} onClick={()=>input.current?.click()}><Upload size={16}/>导入备份</button>
    </div>
    <input type="file" ref={input} hidden aria-label="选择 JSON 备份" accept=".json,application/json" onChange={e=>{
      const file=e.target.files?.[0]; e.target.value=''
      if (file) void read(file)
    }}/>
    {pending && <div className="notice">
      <b>确认覆盖本机记录？</b>
      <p>备份含 {pending.checked.length} 项已勾选清单、{pending.plans.length} 套路线、{pending.redemptions.length} 张已核销、{Object.values(pending.shows).filter(s=>s.watch).length} 场收藏。将替换全部现有数据。</p>
      <div className="actions"><button onClick={()=>setPending(undefined)}>取消</button>
        <button onClick={()=>{
          setNotice(commit(pending)?'已成功恢复备份。':'本机存储不可用，原始记录已保留。')
          setPending(undefined)
        }}>确认恢复</button></div>
    </div>}
    {notice && <p role="status" className="fine">{notice}</p>}
  </section>
}
