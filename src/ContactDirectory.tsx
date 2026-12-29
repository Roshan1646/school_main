import {useState,useEffect,useRef} from 'react'
import type {PageProps} from './WorkspacePages'
import type {Contact} from './workspace-data'
import './contacts.css'

type Props=Pick<PageProps,'db'|'setDb'|'lang'|'createFamily'>
const valid=(phone:string)=>/^[6-9][0-9]{9}$/.test(phone)
const pageSize=12

export function ContactDirectory({db,setDb,lang,createFamily}:Props){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [query,search]=useState(''),[grade,choose]=useState(''),[status,filter]=useState('all')
 const [page,go]=useState(0)
 const [editing,edit]=useState(''),[phone,change]=useState('')
 const [review,open]=useState(''),[ids,select]=useState<string[]>([])
 const [name,rename]=useState(''),[verified,verify]=useState(false)
 const [busy,wait]=useState(false),[error,fail]=useState(false)
 const [receipt,show]=useState<{login:string,password:string}>()
 const panel=useRef<HTMLElement>(null)
 useEffect(()=>{
  if(editing||review||receipt)panel.current?.scrollIntoView?.({block:'start'})
 },[editing,review,receipt])
 const contacts=new Map(db.contacts?.map(c=>[c.studentId,c]))
 const rows=db.students.filter(s=>/^[1-8]$/.test(s.grade)).map(s=>{
  const c:Contact=contacts.get(s.id)??{studentId:s.id,phone:''}
  const mismatch=!!(c.phone&&c.ending&&!c.phone.endsWith(c.ending))
  const links=db.guardians.filter(g=>g.children.includes(s.id))
  return {s,c,mismatch,links}
 }).sort((a,b)=>Number(a.s.grade)-Number(b.s.grade)||a.s.section.localeCompare(b.s.section)||a.s.name.localeCompare(b.s.name))
 const count=new Map<string,number>()
 for(const {c} of rows)if(c.phone)count.set(c.phone,(count.get(c.phone)??0)+1)
 const shared=(c:Contact)=>(count.get(c.phone)??0)>1
 const visible=rows.filter(({s,c,mismatch,links})=>{
  const values=[s.name,s.emis,s.admission,s.grade+' '+s.section,c.phone,c.father,c.mother,c.guardian]
  if(grade&&s.grade!==grade||!values.join(' ').toLowerCase().includes(query.trim().toLowerCase()))return false
  switch(status){
   case 'missing':return !c.phone
   case 'different':return mismatch
   case 'shared':return shared(c)
   case 'unlinked':return !links.length
   default:return true
  }
 })
 const last=Math.max(0,Math.ceil(visible.length/pageSize)-1), index=Math.min(page,last)
 const current=rows.find(row=>row.s.id===editing)
 const candidates=rows.filter(row=>row.c.phone===review)
 const reset=()=>{edit('');open('');select([]);rename('');verify(false);fail(false)}
 const clear=()=>{reset();go(0)}
 const canIssue=!!(verified&&name.trim()&&createFamily&&valid(review)&&ids.length&&!busy&&
   ids.every(id=>candidates.some(row=>row.s.id===id))&&!db.guardians.some(g=>g.login===review))
 function save(){
  if(!current||phone===current.c.phone||(phone&&!valid(phone)))return
  const old=current.c.phone
  const revoke=current.links.some(g=>g.login===old&&!!old)
  if(revoke&&!window.confirm(l('Remove this child from the old phone login and save the correction? Verify the new holder separately.','பழைய எண்ணின் அணுகலை நீக்கி மாற்றத்தைச் சேமிக்கவா? புதிய எண்ணைத் தனியாகச் சரிபார்க்கவும்.')))return
  setDb(d=>({...d,contacts:[...(d.contacts??[]).filter(c=>c.studentId!==editing),{...current.c,phone}],
   guardians:revoke?d.guardians.map(g=>g.login===old?{...g,children:g.children.filter(id=>id!==editing)}:g):d.guardians}))
  reset()
 }
 async function issue(){
  if(!canIssue||!createFamily)return
  wait(true);fail(false)
  try{show(await createFamily(name.trim(),ids,review));reset()}
  catch{fail(true);verify(false)}
  finally{wait(false)}
 }
 const cancel=<button className="secondary-button" disabled={busy} onClick={reset}>{l('Cancel','ரத்து')}</button>
 return <section ref={panel} className="panel directory">
  <h2>{l('Family contacts','குடும்பத் தொடர்புகள்')} · 1–8</h2>
  {receipt?<div className="family-receipt" role="status">
   <p>{l('Give these details privately to the verified guardian. The password is shown once.','சரிபார்த்த பெற்றோரிடம் மட்டும் வழங்கவும். கடவுச்சொல் ஒருமுறை மட்டுமே காட்டப்படும்.')}</p>
   <p>{l('Mobile login','கைபேசி எண்')} <code>{receipt.login}</code></p>
   <p>{l('Password','கடவுச்சொல்')} <code>{receipt.password}</code></p>
   <button className="primary-button" onClick={()=>show(undefined)}>{l('Hide credentials','விவரங்களை மறை')}</button>
  </div>:review?<div className="contact-review">
   <h3>{l('Review access','அணுகல் சரிபார்ப்பு')} · {review}</h3>
   <p>{l('Select only the children this guardian may view. A shared number does not confirm a relationship.','அனுமதி உள்ள குழந்தைகளை மட்டும் தேர்வு செய்யவும். ஒரே எண் உறவை உறுதிப்படுத்தாது.')}</p>
   {candidates.map(({s,c,mismatch})=><label key={s.id} className="check-row">
    <input type="checkbox" disabled={busy} checked={ids.includes(s.id)} onChange={e=>{verify(false);select(e.target.checked?[...ids,s.id]:ids.filter(id=>id!==s.id))}}/>
    <span>{s.name} · {s.grade} {s.section} · {s.emis||s.admission} {mismatch&&l(' · Recheck number',' · எண்ணைச் சரிபார்')}
     <small>{[c.father,c.mother,c.guardian].filter(Boolean).join(' / ')}</small></span>
   </label>)}
   <label>{l('Verified guardian name','சரிபார்த்த பாதுகாவலர் பெயர்')}<input disabled={busy} maxLength={160} value={name} onChange={e=>{rename(e.target.value);verify(false)}}/></label>
   <label className="check-row"><input type="checkbox" disabled={busy} checked={verified} onChange={e=>verify(e.target.checked)}/>
    {l('I verified the phone holder and permission for every selected child.','எண் உரிமையாளரையும் ஒவ்வொரு குழந்தைக்கான அனுமதியையும் சரிபார்த்தேன்.')}</label>
   {error&&<p role="alert">{l('Could not confirm creation. Sign in again and check existing accounts before retrying.','மீண்டும் உள்நுழைந்து கணக்குகளைச் சரிபார்க்கவும்.')}</p>}
   <div className="contact-actions">{cancel}<button disabled={!canIssue} className="primary-button" onClick={()=>void issue()}>{l('Create phone login','கணக்கை உருவாக்கு')}</button></div>
  </div>:current?<div className="contact-review">
   <h3>{current.s.name} · {current.s.grade} {current.s.section} · {current.s.emis||current.s.admission}</h3>
   <label>{l('Mobile number','கைபேசி எண்')}<input type="tel" inputMode="numeric" autoFocus value={phone} onChange={e=>change(e.target.value.trim())}/></label>
   <p>{l('Use 10 digits or clear the field to remove the number. This changes only this student and grants no access.','10 இலக்கங்கள் அல்லது காலியாக விடவும். இந்த மாணவரின் எண் மட்டுமே மாறும். அணுகல் வழங்கப்படாது.')}</p>
   {phone&&!valid(phone)&&<p role="alert">{l('Enter 10 digits starting with 6, 7, 8 or 9.','6, 7, 8 அல்லது 9 இல் தொடங்கும் 10 இலக்கங்களை உள்ளிடவும்.')}</p>}
   {phone!==current.c.phone&&count.has(phone)&&<p>{l('Another student uses this number. Review access separately.','மற்றொரு மாணவருக்கும் இதே எண் உள்ளது. அணுகலைத் தனியாகச் சரிபார்க்கவும்.')}</p>}
   {current.links.length>0&&<p>{l('Changing this number removes this child from its old phone login. Review any other links below.','எண்ணை மாற்றினால் பழைய எண்ணின் இந்த மாணவருக்கான அணுகல் நீங்கும். மற்ற இணைப்புகளைச் சரிபார்க்கவும்.')}</p>}
   <div className="contact-actions">{cancel}<button className="primary-button" onClick={save} disabled={phone===current.c.phone||!!phone&&!valid(phone)}>{l('Save phone','எண்ணைச் சேமி')}</button></div>
  </div>:<>
   <div className="contact-stats">
    {[[rows.length,l('Students','மாணவர்கள்')],[count.size,l('Distinct numbers','தனி எண்கள்')],[rows.filter(r=>!r.c.phone).length,l('Missing','எண் இல்லை')],[rows.filter(r=>r.mismatch).length,l('Recheck','மறுபரிசீலனை')]].map(([n,title])=><div key={title}><strong>{n}</strong>{title}</div>)}
   </div>
   <div className="contact-filters">
    <label>{l('Search contacts','தொடர்புகளைத் தேடு')}<input placeholder={l('Name, EMIS, phone or section','பெயர், EMIS, எண் அல்லது பிரிவு')} value={query} onChange={e=>{clear();search(e.target.value)}}/></label>
    <label>{l('Class','வகுப்பு')}<select value={grade} onChange={e=>{clear();choose(e.target.value)}}><option value="">{l('All classes','அனைத்து வகுப்புகள்')}</option>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
    <label>{l('Contact status','தொடர்பு நிலை')}<select value={status} onChange={e=>{clear();filter(e.target.value)}}>
     <option value="all">{l('All contacts','அனைத்தும்')}</option><option value="missing">{l('Missing phone','எண் இல்லை')}</option><option value="different">{l('Different ending','இறுதி இலக்கங்கள் வேறு')}</option><option value="shared">{l('Shared phone','பகிரப்பட்ட எண்')}</option><option value="unlinked">{l('No login linked','இணைப்பு இல்லை')}</option>
    </select></label>
   </div>
   <p>{visible.length} {l('students found. Check the holder before granting access.','மாணவர்கள். அணுகலுக்கு முன் உரிமையாளரைச் சரிபார்க்கவும்.')}</p>
   {visible.slice(index*pageSize,(index+1)*pageSize).map(({s,c,mismatch,links})=>{
    const existing=c.phone&&db.guardians.find(g=>g.login===c.phone)
    return <article key={s.id} className="contact-item">
     <div><b>{s.name}</b><small>{s.grade} {s.section} · {s.emis||s.admission}</small>
      {links.length>0&&<small>{l('Linked','இணைப்பு')} · {links.map(g=>g.name).join(', ')}</small>}</div>
     <div>{[[l('Father','தந்தை'),c.father],[l('Mother','தாய்'),c.mother],[l('Guardian','பாதுகாவலர்'),c.guardian]].map(([role,value])=>value&&<small key={role}>{role} · <span>{value}</span></small>)}</div>
     <div><b>{c.phone||l('Missing phone','எண் இல்லை')}</b>
      {mismatch&&<small className="contact-flag">{l('Earlier ending','முந்தைய இலக்கங்கள்')} · {c.ending}</small>}
      {shared(c)&&<small>{l('Shared','பகிர்வு')} · {count.get(c.phone)}</small>}</div>
     <div className="contact-actions">
      <button className="secondary-button" onClick={()=>{edit(s.id);change(c.phone)}}>{l('Edit phone','எண்ணை மாற்று')}</button>
      {existing?<small>{l('Manage links below','கீழே இணைப்புகளை நிர்வகி')} · {existing.name}</small>:createFamily&&valid(c.phone)&&<button className="secondary-button" onClick={()=>{open(c.phone);select([s.id])}}>{l('Review access','அணுகல் சரிபார்ப்பு')}</button>}
     </div>
    </article>
   })}
   {last>0&&<div className="contact-actions"><button className="secondary-button" disabled={!index} onClick={()=>go(index-1)}>{l('Previous','முந்தைய')}</button> {index+1} / {last+1} <button className="secondary-button" disabled={index===last} onClick={()=>go(index+1)}>{l('Next','அடுத்து')}</button></div>}
  </>}
 </section>
}
