import {useState} from 'react'
import type {SampleReport} from './curriculum'
import type {Language,Translation} from './locales'

export function SampleAnalytics({report,lang,t,mode="sample"}:{mode?:"sample"|"review"|"draft";report:SampleReport;lang:Language;t:Translation}){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [grade,choose]=useState(''),[section,select]=useState(''),[query,search]=useState('')
 const classes=[...new Set(report.map(r=>r.student.grade))]
 const group=report.filter(r=>!grade||r.student.grade===grade)
 const sections=[...new Set(group.map(r=>r.student.section))]
 const rows=group.filter(({student:s})=>(!section||section===s.section)&&s.name.toLowerCase().includes(query.trim().toLowerCase()))
 const values=rows.flatMap(r=>r.percent===null?[]:[r.percent])
 const average=values.length?(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1)+'%':'—'
 const subjects=(['tamil','english','maths','evs','science','social'] as const).filter(k=>group.some(r=>k in r.marks))
 return <section className="panel intake">
  <h2>{mode==='draft'?l('Saved drafts','சேமித்த வரைவுகள்'):mode==='review'?l('Review marks','மதிப்பெண்கள் சரிபார்ப்பு'):l('Sample marks · Admin preview','மாதிரி மதிப்பெண்கள் · நிர்வாகி முன்னோட்டம்')}</h2>
  <p className="sample-note">{mode==='sample'?l('Fictional scores for admins only. These cannot be published.','மாதிரி மதிப்பெண்கள் நிர்வாகிக்கு மட்டும். வெளியிட இயலாது.'):l('Private to admins. Parents only see published results.','நிர்வாகிக்கு மட்டும். வெளியிட்ட பின் பெற்றோர் பார்க்கலாம்.')}</p>
  <div className="filter-row">
   <label>{mode==='sample'?l('Sample class','மாதிரி வகுப்பு'):t.classLabel}<select value={grade} onChange={e=>{choose(e.target.value);select('')}}><option value="">{t.allClasses}</option>{classes.map(g=><option key={g}>{g}</option>)}</select></label>
   <label>{l('Section','பிரிவு')}<select value={section} onChange={e=>select(e.target.value)}><option value="">{l('All sections','அனைத்தும்')}</option>{sections.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>{l('Student name','மாணவர் பெயர்')}<input type="search" value={query} onChange={e=>search(e.target.value)}/></label>
  </div>
  <div className="metric-grid compact">
   <div className="metric featured"><div><p>{t.average}</p><strong>{average}</strong></div></div>
   <div className="metric"><p>{t.students}</p><strong>{rows.length}</strong></div>
   <div className="metric"><p>{l('Classes','வகுப்புகள்')}</p><strong>{new Set(rows.map(r=>r.student.grade)).size}</strong></div>
  </div>
  <div className="table-scroll marks-scroll"><table><thead><tr><th>{l('Student','மாணவர்')}</th><th>{t.classLabel}</th>{subjects.map(k=><th key={k}>{t[k]}</th>)}<th>{t.overall}</th></tr></thead>
   <tbody>{rows.map(r=><tr key={r.student.id}><td>{r.student.name}</td><td>{r.student.grade} {r.student.section}</td>{subjects.map(k=><td key={k}>{r.marks[k]??'—'}</td>)}<td><strong>{r.percent===null?'—':r.percent+'%'}</strong></td></tr>)}</tbody>
  </table></div>
  {!rows.length&&<p>{l('No matching students','மாணவர்கள் இல்லை')}</p>}
 </section>
}
