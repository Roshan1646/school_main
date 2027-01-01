import {useState} from 'react'
import type {PageProps} from './WorkspacePages'
import {matchChildren} from './admin-edit'
import {admission} from './roster'

export function FamilyLogin({db,lang,createFamily}:Pick<PageProps,'db'|'lang'|'createFamily'>){
 const l=(en:string,ta:string)=>lang==='ta'?ta:en
 const [name,N]=useState(''),[keys,K]=useState(''),[matches,M]=useState<string[]>([])
 const [error,E]=useState(''),[pending,P]=useState(false)
 const [receipt,R]=useState<{login:string,password:string}>()
 const children=db.students.filter(s=>matches.includes(s.id))
 if(!createFamily)return null
 function review(){
  E('')
  try{M(matchChildren(db,keys))}
  catch{M([]);E(l('Check each number. Every number must match exactly one student.','ஒவ்வொரு எண்ணும் ஒரு மாணவருடன் மட்டும் பொருந்த வேண்டும்.'))}
 }
 async function issue(){
  if(!createFamily||pending||!name.trim()||!matches.length||children.length!==matches.length)return
  P(true)
  try{R(await createFamily(name.trim(),matches));N('');K('');M([])}
  catch{M([]);E(l('Account creation could not be confirmed. Sign in again and check parent links and Supabase Users before retrying.','உருவாக்கத்தை உறுதிப்படுத்த முடியவில்லை. மீண்டும் உள்நுழைந்து கணக்குகளை சரிபார்க்கவும்.'))}
  finally{P(false)}
 }
 return <section className="panel intake">
 <h2>{l('Create parent login','பெற்றோர் உள்நுழைவை உருவாக்கு')}</h2>
 {receipt?<div className="family-receipt">
 <p>{l('Share privately with the verified guardian. This password appears only once.','சரிபார்த்த பெற்றோரிடம் தனிப்பட்ட முறையில் பகிரவும். கடவுச்சொல் ஒருமுறை மட்டுமே காட்டப்படும்.')}</p>
 <p>{l('Login ID','உள்நுழைவு எண்')} <code>{receipt.login}</code></p>
 <p>{l('Password','கடவுச்சொல்')} <code>{receipt.password}</code></p>
 <button className="primary-button" onClick={()=>R(undefined)}>{l('Hide credentials','விவரங்களை மறை')}</button></div>:
 <><p>{l('For a new family, enter one admission or EMIS number per child. Separate siblings with commas. Use Manage links for existing accounts.','புதிய குடும்பத்திற்கு ஒவ்வொரு மாணவரின் சேர்க்கை எண் அல்லது EMIS எண்ணை காற்புள்ளியால் பிரித்து உள்ளிடவும்.')}</p>
 <div className="field-grid">
 <label>{l('Parent or guardian','பெற்றோர் அல்லது பாதுகாவலர்')}<input disabled={pending} maxLength={160} value={name} onChange={e=>{N(e.target.value);M([])}}/></label>
 <label>{l('Child identifiers','மாணவர் எண்கள்')}<input disabled={pending} value={keys} onChange={e=>{K(e.target.value);M([]);E('')}}/></label></div>
 {!matches.length?<button className="secondary-button" disabled={!name.trim()||!keys.trim()||pending} onClick={review}>{l('Review matches','பொருத்தங்களைச் சரிபார்')}</button>:
 <><div className="family-check">{children.map(s=><p key={s.id}><b>{s.name}</b> · {s.grade} {s.section} · {admission(s)||'—'} · EMIS {s.emis||'—'} · {db.guardians.filter(g=>g.children.includes(s.id)).length} {l('existing links','இணைப்புகள்')}</p>)}</div>
 <p>{l('Confirm the school verified that this guardian may view all listed children.','பட்டியலில் உள்ள அனைத்து மாணவர்களையும் பார்க்க பெற்றோருக்கு அனுமதி உள்ளதா என உறுதிசெய்யவும்.')}</p>
 <button className="primary-button" disabled={pending} onClick={()=>void issue()}>{pending?'…':l('Verified — create and link','உறுதிப்படுத்தி இணை')}</button></>}
 {error&&<p role="alert">{error}</p>}</>}
 </section>
}
