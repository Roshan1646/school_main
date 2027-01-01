import {useState} from 'react'
import {seed,calculatePercentage,type Mark,type Workspace,type Student,type School, type Subject} from './workspace-data'
import {plan,readSheets} from './roster'
const core=['tamil','english','maths']
const grades=['LKG','UKG','1','2','3','4','5','6','7','8']
export function subjectsFor(school:School,grade:string):Subject[]{
 const keys=grade==='all'?[...core,'evs','science','social']:grades.slice(0,5).includes(grade)?[...core,'evs']:[...core,'science','social']
 return keys.map(id=>school.subjects.find(s=>s.id===id)??{id,name:id==='evs'?'EVS':id,max:100})
}

export type SampleReport={student:Student;marks:Record<string,Mark>;percent:number|null}[]
type PreviewHandler=(report?:SampleReport)=>void

// This validator has no session, live results, or persistence callbacks.
export function practice(sheets:unknown[][][],students:Student[]=[],onPreview?:PreviewHandler){
 const report:SampleReport=[]
 const db=seed()
 const demo=sheets.every(sheet=>sheet.slice(1).every(row=>String(row[0]).startsWith('TEST-')))
 db.students=!demo?students:grades.flatMap(grade=>[1,2,3].map(n=>({id:'TEST-'+grade+'-'+n,name:'Sample '+grade+'-'+n,grade,section:n===3?'B':'A'})))
 db.results=[]
 db.exams=grades.map(grade=>({id:'sample-'+grade,grade,name:'Practice',date:'',subjects:subjectsFor(db.school,grade)}))
 const errors:string[]=[],seen=new Set<string>()
 let count=0
 for(const [i,sheet] of sheets.entries()){
  const grade=String(sheet[1]?.[3]??'')
  const exam=db.exams.find(e=>e.grade===grade)
  if(!exam||seen.has(grade)){errors.push('Sheet '+(i+1)+' · Check class');continue}
  seen.add(grade)
  const p=plan(db,[sheet],{grade,section:''},exam)
  errors.push(...p.errors.map(x=>x.replace('Sheet 1','Sheet '+(i+1))))
  if(!p.errors.length&&(p.marks.length!==db.students.filter(s=>s.grade===grade).length||p.marks.some(r=>Object.values(r.marks).includes(null))))errors.push(grade+' · Complete all sample marks')
  for(const r of p.marks){
   const student=db.students.find(s=>s.id===r.studentId)!
   report.push({student,marks:r.marks,percent:calculatePercentage(r.marks,exam.subjects)})
  }
  count+=p.marks.length
 }
 if(!sheets.length)errors.push('Empty workbook')
 if(!errors.length&&report.length)onPreview?.(report)
 return {count,errors,classes:seen.size}
}

export function PracticeUpload({ta,students,onPreview}:{ta:boolean;students:Student[];onPreview?:PreviewHandler}){
 const [report,set]=useState<ReturnType<typeof practice>>(),[busy,wait]=useState(false)
 return <section className="panel intake">
 <h2>{ta?'எக்செல் சோதனை':'Test Excel upload'}</h2>
 <p>{ta?'மாதிரி மதிப்பெண்களை வகுப்புப் பட்டியலுடன் சரிபார்க்கவும். மதிப்பெண்கள் சேமிக்கப்படாது.':'Test sample marks against the class roster here. This check runs on your device and cannot save or publish marks.'}</p>
 <label className="upload-label">{busy?'…':ta?'மாதிரிக் கோப்பைத் தேர்வு செய்':'Choose sample Excel'}
 <input type="file" accept=".xlsx" disabled={busy} onChange={async e=>{
  const f=e.target.files?.[0]
  if(!f)return
  e.target.value=''
  wait(true);set(undefined);onPreview?.(undefined)
  try{
   if(f.size>5000000)throw Error()
   set(practice(await readSheets(await f.arrayBuffer(),true),students,onPreview))
  }catch{set({count:0,classes:0,errors:[ta?'கோப்பைச் சரிபார்க்கவும்':'Check the .xlsx file (maximum 5 MB).']})}
  finally{wait(false)}
 }}/></label>
 {report&&(report.errors.length?<div role="alert">{report.errors.slice(0,6).map((e,i)=><p key={i}>{e}</p>)}</div>:<b role="status">{ta?report.classes+' வகுப்புகள் · '+report.count+' மாதிரி மாணவர்கள் · சேமிக்கப்படவில்லை':report.classes+' classes · '+report.count+' valid sample rows · Nothing saved'}</b>)}
 </section>
}

export function canSplit(db:Workspace,id:string){
 return db.exams.some(e=>e.id===id&&e.grade==='all')&&
  !db.batches.some(b=>b.examId===id)&&!db.results.some(r=>r.examId===id)
}

export function splitUnusedAssessment(db:Workspace,id:string):Workspace{
 if(!canSplit(db,id))throw Error('Only unused all-class assessments can be split')
 const source=db.exams.find(e=>e.id===id)!
 const classes=db.school.grades.map(grade=>({...source,id:crypto.randomUUID(),grade,name:source.name+' · '+grade,
  subjects:subjectsFor(db.school,grade).map(s=>source.subjects.find(old=>old.id===s.id)??s)}))
 return {...db,exams:db.exams.flatMap(e=>e.id===id?classes:[e])}
}
