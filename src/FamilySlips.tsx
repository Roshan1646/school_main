import {isSlip} from './online'
import {useState,useEffect,memo} from 'react'
import {createPortal} from 'react-dom'
import QRCode from './qr'
import type {PageProps} from './WorkspacePages'
const link=(code:string)=>location.origin+'/login/parent/#family='+code
const QR=memo(function QR({code}:{code:string}){
 const q=new QRCode(0,0)
 q.addData(link(code))
 q.make()
 const size=q.modules.length+8
 const path=q.modules.map((row,y)=>row.map((on,x)=>on?'M'+(x+4)+' '+(y+4)+'h1v1h-1z':'').join('')).join('')
 return <svg role="img" aria-label="Private family QR" width="200" height="200" viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges"><rect width={size} height={size} fill="white"/><path fill="black" d={path}/></svg>
})
export function FamilyLink({code,ta}:{code:string;ta:boolean}){
 const [status,set]=useState('')
 return <div><QR code={code}/><div><button className="secondary-button" onClick={async()=>{
 try{await navigator.clipboard.writeText(link(code));set(ta?'நகலெடுக்கப்பட்டது':'Copied')}
 catch{set(ta?'QR ஐ ஸ்கேன் செய்யவும்':'Scan the QR instead')}
 }}>{ta?'தனி இணைப்பை நகலெடு':'Copy private link'}</button> {status}</div></div>
}
type Slip={ticket:string;code:string;label:string}
export function PrintSlips({labels,printCodes,ta}:{labels:Map<string,string>;printCodes:NonNullable<PageProps['printCodes']>;ta:boolean}){
 const [batch,set]=useState<Slip[]>([])
 const [busy,wait]=useState(false),[error,fail]=useState(false)
 useEffect(()=>{
  if(batch.length){
   const timer=setTimeout(()=>{try{window.print()}finally{set([]);wait(false)}},200)
   return ()=>clearTimeout(timer)
  }
 },[batch])
 async function prepare(){
  wait(true);fail(false)
  try{
   const items=await printCodes([...labels.keys()])
   if(new Set(items.map(i=>i.ticket)).size!==labels.size||items.some(i=>!labels.has(i.ticket)||!isSlip(i.code)))throw Error()
   set(items.map(i=>({...i,label:labels.get(i.ticket)!})).sort((a,b)=>a.label.localeCompare(b.label)))
  }catch{fail(true);wait(false)}
 }
 return <><button className="primary-button" disabled={busy} onClick={prepare}>{busy?'…':ta?'உள்நுழைவுச் சீட்டுகளை அச்சிடு':'Print login slips'} ({labels.size})</button>
 {error&&<p role="alert">{ta?'மீண்டும் உள்நுழையவும்':'Sign in again to refresh the list.'}</p>}
 {batch.length>0&&createPortal(<div className="slip-print">{batch.map(i=><article key={i.ticket}><QR code={i.code}/><div><b>{i.label}</b><p>School Connect · Private · தனிப்பட்டது</p>
 Scan within 7 days. Sign in with your registered mobile number. Password = first 4 digits followed by <b>school</b>. Keep this slip safe.
 <p>7 நாட்களுக்குள் QR ஐ ஸ்கேன் செய்யவும். பதிவு செய்த கைபேசி எண் மற்றும் அதன் முதல் 4 இலக்கங்களுடன் <b>school</b> சேர்த்து உள்நுழையவும். சீட்டைப் பகிர வேண்டாம்.</p></div></article>)}</div>,document.body)}</>
}
