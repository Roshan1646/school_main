import {useState} from 'react'
import type {Activity} from './workspace-data'
import type {PageProps} from './WorkspacePages'
import './simple.css'

type Props=Pick<PageProps,'db'|'lang'>&{child?:string;setDb?:PageProps['setDb']}
export function SchoolActivities({db,lang,child,setDb}:Props){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [draft,edit]=useState<Activity|null>(null)
 const student=db.students.find(s=>s.id===child)
 const all=db.activities??[]
 const list=all.filter(a=>setDb||student&&(a.grade==='all'||a.grade===student.grade&&(!a.section||a.section===student.section.toUpperCase())))
  .sort((a,b)=>b.date.localeCompare(a.date))
 const [more,expand]=useState(false)
 const patch=(values:Partial<Activity>)=>edit(d=>d&&({...d,...values}))
 const valid=draft&&draft.title.trim()&&draft.date&&(!draft.section||db.students.some(s=>s.grade===draft.grade&&s.section.toUpperCase()===draft.section))
 const audience=(a:Activity)=>a.grade==='all'?l('Whole school','பள்ளி முழுவதும்'):l('Class ','வகுப்பு ')+a.grade+' '+a.section
 if(!setDb&&!list.length)return null
 return <section className="panel school-news">
  <div className="news-head"><h2>{l('School activities','பள்ளி நிகழ்வுகள்')}</h2>
   {setDb&&!draft&&<button className="primary-button" onClick={()=>edit({id:crypto.randomUUID(),title:'',date:'',details:'',grade:'all',section:''})}>{l('Add activity','நிகழ்வு சேர்க்க')}</button>}
  </div>
  {setDb&&draft&&<form onSubmit={e=>{
    e.preventDefault()
    if(!valid)return
    const item={...draft,title:draft.title.trim(),details:draft.details.trim()}
    setDb(d=>({...d,activities:[item,...(d.activities??[]).filter(a=>a.id!==item.id)]}))
    edit(null)
  }}>
   <label>{l('Activity title','நிகழ்வின் தலைப்பு')}<input required maxLength={120} value={draft.title} onChange={e=>patch({title:e.target.value})}/></label>
   <label>{l('Activity date','நிகழ்வு தேதி')}<input type="date" required value={draft.date} onChange={e=>patch({date:e.target.value})}/></label>
   <label>{l('Audience','யாருக்கு')}<select value={draft.grade} onChange={e=>patch({grade:e.target.value,section:''})}><option value="all">{l('Whole school','பள்ளி முழுவதும்')}</option>{db.school.grades.map(g=><option key={g} value={g}>{g}</option>)}</select></label>
   {draft.grade!=='all'&&<label>{l('Section (optional)','பிரிவு (விருப்பம்)')}<select value={draft.section} onChange={e=>patch({section:e.target.value})}>
    <option value="">{l('All sections','அனைத்துப் பிரிவுகள்')}</option>
    {[...new Set(db.students.filter(s=>s.grade===draft.grade).map(s=>s.section.toUpperCase()))].sort().map(v=><option key={v}>{v}</option>)}
   </select></label>}
   <label className="news-wide">{l('Details','விவரங்கள்')}<textarea rows={3} maxLength={1200} value={draft.details} onChange={e=>patch({details:e.target.value})}/></label>
   <div className="news-head news-wide"><span>{audience(draft)}</span><button type="button" className="secondary-button" onClick={()=>edit(null)}>{l('Cancel','ரத்து')}</button>
   <button className="primary-button" disabled={!valid}>{l('Publish activity','நிகழ்வை வெளியிடு')}</button></div>
  </form>}
  {!draft&&!list.length&&<p>{l('Post a meeting, holiday or event for families.','கூட்டம், விடுமுறை அல்லது நிகழ்வை இங்கே அறிவிக்கலாம்.')}</p>}
  {!draft&&(more?list:list.slice(0,3)).map(a=><article key={a.id}>
   <time dateTime={a.date}>{new Date(a.date+'T12:00:00').toLocaleDateString(lang==='ta'?'ta-IN':'en-IN',{day:'numeric',month:'short',year:'numeric'})}</time>
   <div><small>{audience(a)}</small><h3>{a.title}</h3><p>{a.details}</p></div>
   {setDb&&<div className="news-controls"><button className="secondary-button" onClick={()=>edit(a)}>{l('Edit activity','திருத்து')}</button>
   <button className="secondary-button" onClick={()=>{if(window.confirm(l('Remove this activity?','நிகழ்வை நீக்கவா?')))setDb(d=>({...d,activities:d.activities?.filter(v=>v.id!==a.id)}))}}>{l('Remove activity','நிகழ்வை நீக்கு')}</button></div>}
  </article>)}
  {!draft&&list.length>3&&<button className="secondary-button" onClick={()=>expand(!more)}>{more?l('Show less','குறைக்க'):l('Show all activities','அனைத்தையும் காட்டு')}</button>}
 </section>
}
