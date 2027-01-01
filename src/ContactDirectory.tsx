import {changePhone,revokeChild,starterFor} from './family-access'
import {useState,useEffect,useRef} from 'react'
import type {PageProps,LoginReceipt} from './WorkspacePages'
import type {Contact} from './workspace-data'
import './contacts.css'
import {FamilyLink,PrintSlips} from './FamilySlips'

type Props=Pick<PageProps,'db'|'setDb'|'lang'|'createFamily'|'printCodes'|'revealCode'>
const valid=(phone:string)=>/^[6-9][0-9]{9}$/.test(phone)
const pageSize=12

export function ContactDirectory({db,setDb,lang,createFamily,printCodes,revealCode}:Props){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [query,search]=useState(''),[grade,choose]=useState(''),[status,filter]=useState('all')
 const [page,go]=useState(0)
 const [editing,edit]=useState(''),[phone,change]=useState('')
 const [review,open]=useState(''),[ids,select]=useState<string[]>([])
 const [name,rename]=useState(''),[verified,verify]=useState(false)
 const [busy,wait]=useState(false),[error,fail]=useState(false)
 const [receipt,show]=useState<LoginReceipt>()
 const panel=useRef<HTMLElement>(null)
 useEffect(()=>{
  if(editing||review||receipt)panel.current?.scrollIntoView?.({block:'start'})
 },[editing,review,receipt])
 const labels=new Map<string,string>()
 const contacts=new Map(db.contacts?.map(c=>[c.studentId,c]))
 const rows=db.students.filter(s=>/^[1-8]$/.test(s.grade)).map(s=>{
  const c:Contact=contacts.get(s.id)??{studentId:s.id,phone:''}
  const mismatch=!!(c.phone&&c.ending&&!c.phone.endsWith(c.ending))
  const links=db.guardians.filter(g=>g.children.includes(s.id))
  const invitation=db.invitations?.find(i=>i.login===c.phone&&i.children.includes(s.id))
  return {s,c,mismatch,links,invitation}
 }).sort((a,b)=>Number(a.s.grade)-Number(b.s.grade)||a.s.section.localeCompare(b.s.section)||a.s.name.localeCompare(b.s.name))
 const count=new Map<string,number>()
 for(const c of db.contacts??[])if(c.phone)count.set(c.phone,(count.get(c.phone)??0)+1)
 const shared=(c:Contact)=>(count.get(c.phone)??0)>1
 const ready=({c,links,invitation}:typeof rows[number])=>!c.revoked&&!c.hold&&!invitation&&valid(c.phone)&&count.get(c.phone)===1&&
   c.ending===c.phone.slice(-4)&&!links.length&&!db.guardians.some(g=>g.login===c.phone)
 const needsReview=(row:typeof rows[number])=>!row.c.revoked&&!row.invitation&&!row.links.length&&!ready(row)
 const visible=rows.filter(row=>{
  const {s,c,mismatch,links}=row
  const values=[s.name,s.emis,s.admission,s.grade+' '+s.section,c.phone,c.father,c.mother,c.guardian]
  if(grade&&s.grade!==grade||!values.join(' ').toLowerCase().includes(query.trim().toLowerCase()))return false
  switch(status){
   case 'revoked':return !!c.revoked&&!links.length&&!row.invitation
   case 'pending':return !!row.invitation
   case 'ready':return ready(row)
   case 'exceptions':return needsReview(row)
   case 'linked':return links.length>0
   case 'missing':return !c.phone
   case 'different':return mismatch
   case 'shared':return shared(c)
   case 'unlinked':return !links.length&&!row.invitation
   default:return true
  }
 })
 for(const {s,invitation:i} of visible)if(i)labels.set(i.id,[labels.get(i.id),s.grade+' '+s.section+' · '+s.name+' · '+(s.emis||s.admission||'').slice(-4)].filter(Boolean).join(' / '))
 const last=Math.max(0,Math.ceil(visible.length/pageSize)-1), index=Math.min(page,last)
 const current=rows.find(row=>row.s.id===editing)
 const candidates=rows.filter(row=>row.c.phone===review)
 const reset=()=>{edit('');open('');select([]);rename('');verify(false);fail(false)}
 const clear=()=>{reset();go(0)}
 const canIssue=!!(verified&&name.trim()&&createFamily&&valid(review)&&ids.length&&!busy&&
   ids.every(id=>candidates.some(row=>row.s.id===id))&&!db.guardians.some(g=>g.login===review))
 function save(){
  if(!current||phone===current.c.phone||(phone&&!valid(phone)))return
  if((current.links.length||current.invitation)&&!window.confirm(l('Remove this child from the old login and save the new number?','பழைய அணுகலை நீக்கி புதிய எண்ணைச் சேமிக்கவா?')))return
  setDb(d=>changePhone(d,editing,phone))
  reset()
 }
 function revokeStudent(id:string,name:string){
  if(window.confirm(name+' — '+l('Revoke access for this student? Other children keep their access.','இந்த மாணவருக்கான அணுகலை ரத்து செய்யவா? மற்ற குழந்தைகளுக்கு மாற்றமில்லை.'))){
   setDb(d=>revokeChild(d,id))
  }
 }
 async function reveal(ticket:string,login:string){
  if(!revealCode||busy)return
  wait(true);fail(false)
  try{show({login,password:starterFor(login),code:await revealCode(ticket)})}
  catch{fail(true)}
  finally{wait(false)}
 }
 async function direct(row:typeof rows[number]){
  if(!createFamily||busy||!ready(row))return
  const {s,c}=row
  wait(true);fail(false)
  try{
   const label=l('Parent of '+s.name,s.name+' பெற்றோர்').slice(0,160)
   show(await createFamily(label,[s.id],c.phone,'direct'))
   reset()
  }catch{fail(true)}
  finally{wait(false)}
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
   {receipt.code?<p>{l('Private family link. First sign-in within 7 days. Keep it safe for later sign-ins.','தனி இணைப்பு. 7 நாட்களுக்குள் உள்நுழையவும். பாதுகாப்பாக வைத்திருக்கவும்.')}</p>:<p>{l('Give these details privately to the verified guardian. The password is shown once.','சரிபார்த்த பெற்றோரிடம் மட்டும் வழங்கவும். கடவுச்சொல் ஒருமுறை மட்டுமே காட்டப்படும்.')}</p>}
   <p>{l('Mobile login','கைபேசி எண்')} <code>{receipt.login}</code></p>
   <p>{receipt.code?l('Starter password','தொடக்கக் கடவுச்சொல்'):l('Password','கடவுச்சொல்')} <code>{receipt.password}</code></p>
   {receipt.code&&<FamilyLink code={receipt.code} ta={lang==='ta'}/>}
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
   <p>{l('Save only a verified guardian number. A new unique number gets a new private slip. Clear the field to remove access.','சரிபார்த்த எண்ணை மட்டும் சேமிக்கவும். புதிய தனி எண்ணுக்கு புதிய சீட்டு கிடைக்கும். அணுகலை நீக்க எண்ணை அழிக்கவும்.')}</p>
   {valid(phone)&&phone!==current.c.phone&&!count.has(phone)&&!db.guardians.some(g=>g.login===phone)&&<p>{l('New password','புதிய கடவுச்சொல்')} <code>{starterFor(phone)}</code></p>}
   {phone&&!valid(phone)&&<p role="alert">{l('Enter 10 digits starting with 6, 7, 8 or 9.','6, 7, 8 அல்லது 9 இல் தொடங்கும் 10 இலக்கங்களை உள்ளிடவும்.')}</p>}
   {phone!==current.c.phone&&count.has(phone)&&<p>{l('Another student uses this number. Review access separately.','மற்றொரு மாணவருக்கும் இதே எண் உள்ளது. அணுகலைத் தனியாகச் சரிபார்க்கவும்.')}</p>}
   {current.links.length>0&&<p>{l('Changing this number removes this child from its old phone login. Review any other links below.','எண்ணை மாற்றினால் பழைய எண்ணின் இந்த மாணவருக்கான அணுகல் நீங்கும். மற்ற இணைப்புகளைச் சரிபார்க்கவும்.')}</p>}
   <div className="contact-actions">{cancel}<button className="primary-button" onClick={save} disabled={phone===current.c.phone||!!phone&&!valid(phone)}>{l('Save phone','எண்ணைச் சேமி')}</button></div>
  </div>:<>
   <div className="contact-stats">
    {[[rows.length,l('Students','மாணவர்கள்')],[rows.filter(r=>r.invitation).length,l('Login slips','உள்நுழைவுச் சீட்டுகள்')],[rows.filter(needsReview).length,l('Needs review','சரிபார்க்க வேண்டும்')],[rows.filter(r=>r.links.length).length,l('Linked','இணைக்கப்பட்டது')]].map(([n,title])=><div key={title}><strong>{n}</strong>{title}</div>)}
   </div>
   <div className="contact-filters">
    <label>{l('Search contacts','தொடர்புகளைத் தேடு')}<input placeholder={l('Name, EMIS, phone or section','பெயர், EMIS, எண் அல்லது பிரிவு')} value={query} onChange={e=>{clear();search(e.target.value)}}/></label>
    <label>{l('Class','வகுப்பு')}<select value={grade} onChange={e=>{clear();choose(e.target.value)}}><option value="">{l('All classes','அனைத்து வகுப்புகள்')}</option>{[1,2,3,4,5,6,7,8].map(n=><option key={n}>{n}</option>)}</select></label>
    <label>{l('Contact status','தொடர்பு நிலை')}<select value={status} onChange={e=>{clear();filter(e.target.value)}}>
     <option value="all">{l('All contacts','அனைத்தும்')}</option>
     <option value="pending">{l('Login slips','உள்நுழைவுச் சீட்டுகள்')}</option>
     <option value="revoked">{l('Revoked','ரத்து செய்யப்பட்டது')}</option>
     <option value="ready">{l('Ready to create','உருவாக்கத் தயார்')}</option>
     <option value="exceptions">{l('Needs review','சரிபார்க்க வேண்டும்')}</option>
     <option value="linked">{l('Linked','இணைக்கப்பட்டது')}</option>
     <option value="missing">{l('Missing phone','எண் இல்லை')}</option><option value="different">{l('Different ending','இறுதி இலக்கங்கள் வேறு')}</option><option value="shared">{l('Shared phone','பகிரப்பட்ட எண்')}</option><option value="unlinked">{l('No login linked','இணைப்பு இல்லை')}</option>
    </select></label>
   </div>
   <p>{visible.length} {l('students found. Give each slip privately to the approved guardian.','மாணவர்கள். உரிய பெற்றோருக்கு மட்டும் சீட்டை வழங்கவும்.')}</p>
   {printCodes&&labels.size>0&&<PrintSlips labels={labels} printCodes={printCodes} ta={lang==='ta'}/>}
   {error&&<p role="alert">{l('Could not confirm creation. Sign in again and check existing links.','மீண்டும் உள்நுழைந்து இணைப்புகளைச் சரிபார்க்கவும்.')}</p>}
   {visible.slice(index*pageSize,(index+1)*pageSize).map(row=>{
    const {s,c,mismatch,links}=row
    const existing=db.guardians.find(g=>c.phone&&g.login===c.phone)
    const pending=db.invitations?.find(g=>c.phone&&g.login===c.phone)
    const family=[...db.guardians,...db.invitations??[]].filter(g=>c.phone&&g.login===c.phone).length===1?(existing||pending):undefined
    function confirmSame(){
     if(!family||links.length||row.invitation)return
     const prompt=l('I verified this guardian may also see this child.','இந்தக் குழந்தையையும் பார்க்க பெற்றோருக்கு அனுமதி உள்ளதைச் சரிபார்த்தேன்.')
     const note=pending?l('Replace the old slip and give the new one to the family.','பழைய சீட்டுக்குப் பதில் புதிய சீட்டைக் கொடுக்கவும்.'):''
     if(!window.confirm([family.name,c.phone,...family.children.map(id=>db.students.find(st=>st.id===id)?.name),s.name,prompt,note].join('\n')))return
     const id=crypto.randomUUID()
     setDb(d=>({...d,guardians:d.guardians.map(g=>g.id===existing?.id?{...g,children:[...g.children,s.id]}:g),
       invitations:d.invitations?.map(i=>i.id===pending?.id?{...i,id,children:[...i.children,s.id]}:i),
       contacts:d.contacts?.map(x=>x.studentId===s.id?{...x,revoked:false,hold:false}:x)}))
    }
    return <article key={s.id} className="contact-item">
     <div><b>{s.name}</b><small>{s.grade} {s.section} · {s.emis||s.admission}</small>
      {links.length>0&&<small>{l('Linked','இணைப்பு')} · {links.map(g=>g.name).join(', ')}</small>}</div>
     <div>{[[l('Father','தந்தை'),c.father],[l('Mother','தாய்'),c.mother],[l('Guardian','பாதுகாவலர்'),c.guardian]].map(([role,value])=>value&&<small key={role}>{role} · <span>{value}</span></small>)}</div>
     <div><b>{c.phone||l('Missing phone','எண் இல்லை')}</b>
      {needsReview(row)&&valid(c.phone)&&<small className="contact-flag">{l('Mapped · access on hold','இணைக்கப்பட்டது · அணுகல் நிலுவை')}</small>}
      {mismatch&&<small className="contact-flag">{l('Earlier ending','முந்தைய இலக்கங்கள்')} · {c.ending}</small>}
      {shared(c)&&<small>{l('Shared','பகிர்வு')} · {count.get(c.phone)}</small>}</div>
     <div className="contact-actions">
      <button className="secondary-button" onClick={()=>{edit(s.id);change(c.phone)}}>{l('Edit phone','எண்ணை மாற்று')}</button>
      {(links.length>0||row.invitation)&&<button className="secondary-button" disabled={busy} onClick={()=>revokeStudent(s.id,s.name)}>{l('Revoke access','அணுகலை ரத்து செய்')}</button>}
      {c.revoked&&!links.length&&!row.invitation&&<small>{l('Revoked','ரத்து செய்யப்பட்டது')}</small>}
      {row.invitation?<button className="secondary-button" disabled={busy||!revealCode} onClick={()=>void reveal(row.invitation!.id,c.phone)}>{l('Login slip','உள்நுழைவுச் சீட்டு')}</button>:family&&!links.length&&family.children.length>0?<button className="secondary-button" onClick={confirmSame}>{l('Confirm same guardian','ஒரே பாதுகாவலர் என உறுதிசெய்')}</button>:!family&&!links.length&&(existing||pending)?<small>{l('Separate logins. Manage verified accounts below.','தனி கணக்குகள். கீழே சரிபார்த்த கணக்குகளை நிர்வகிக்கவும்.')}</small>:ready(row)&&createFamily?<button className="primary-button" disabled={busy} onClick={()=>void direct(row)}>{l('Create login','கணக்கை உருவாக்கு')}</button>:existing?<small>{l('Manage links below','கீழே இணைப்புகளை நிர்வகி')} · {existing.name}</small>:!links.length&&createFamily&&valid(c.phone)&&<button className="secondary-button" onClick={()=>{open(c.phone);select([s.id])}}>{l('Review access','அணுகல் சரிபார்ப்பு')}</button>}
     </div>
    </article>
   })}
   {last>0&&<div className="contact-actions"><button className="secondary-button" disabled={!index} onClick={()=>go(index-1)}>{l('Previous','முந்தைய')}</button> {index+1} / {last+1} <button className="secondary-button" disabled={index===last} onClick={()=>go(index+1)}>{l('Next','அடுத்து')}</button></div>}
  </>}
 </section>
}
