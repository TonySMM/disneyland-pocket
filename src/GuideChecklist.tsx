import { checklist,checkIds } from './checklist'
import type { UserState } from './model'

export function GuideChecklist({state,change}:{state:UserState;change:(s:UserState)=>void}) {
  const done=new Set(state.checked)
  return <section className="tasks">
    <div className="row"><h2>行前与现场清单</h2><strong aria-live="polite">{done.size} / {checkIds.size} 已完成</strong></div>
    {checklist.map(({title,items})=><section key={title} className="panel">
      <div className="row"><b>{title}</b><small>{items.filter(([id])=>done.has(id)).length} / {items.length}</small></div>
      {items.map(([id,text])=><label key={id}>
        <input type="checkbox" checked={done.has(id)} data-check={id} onChange={e=>change({
          ...state,checked:e.target.checked?[...state.checked,id]:state.checked.filter(k=>k!==id),
        })}/>
        <span>{text}</span>
      </label>)}
    </section>)}
  </section>
}
