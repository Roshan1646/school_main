import {validateRows,type Student,type Workspace,type Exam,type Preview} from './workspace-data'
export type Scope={grade:string;section:string}
export const admission=(s:Student)=>s.admission??s.id
export const displayId=(s:Student)=>admission(s)||s.emis||s.id
const str=(v:unknown)=>String(v??'').trim()
const norm=(v:unknown)=>str(v).toUpperCase()
export const inScope=(s:Student,c:Scope)=>(!c.grade||s.grade===c.grade)&&(!c.section||norm(s.section)===norm(c.section))
export const headers=['Admission No','EMIS','Student name','Class','Section']
const clean=(v:unknown)=>norm(v).replace(/[ ._#-]/g,'')
const aliases:Record<string,string>={STUDENTID:'ADMISSIONNO',ADMISSIONNUMBER:'ADMISSIONNO',ADMISSION:'ADMISSIONNO',EMISNO:'EMIS',EMISNUMBER:'EMIS',EMISID:'EMIS',GRADE:'CLASS',NAME:'STUDENTNAME'}
export function plan(db:Workspace,sheets:unknown[][][],scope:Scope,exam?:Exam){
 const students:Student[]=[],marks:Preview[]=[],errors:string[]=[]
 const admissions=new Map<string,Student>(),emisMap=new Map<string,Student>()
 const archived=new Set((db.archived??[]).map(a=>a.student.id))
 const seen=new Set<string>()
 for(const s of [...db.students,...(db.archived??[]).map(a=>a.student)]){
  if(admission(s))admissions.set(norm(admission(s)),s)
  if(s.emis)emisMap.set(norm(s.emis),s)
 }
 sheets.forEach(([head,...rows],i)=>{
  const cols=(head??[]).map(v=>aliases[clean(v)]??clean(v))
  const get=(row:unknown[],k:string)=>row[cols.indexOf(k)]
  const subjects=exam?.subjects.map(s=>cols.includes(clean(s.id))?clean(s.id):clean(s.name))??[]
  if(!cols.some(k=>['ADMISSIONNO','EMIS'].includes(k))||new Set(cols).size!==cols.length||
   (exam?!subjects.some(k=>cols.includes(k)):!cols.includes('STUDENTNAME'))||
   cols.some(k=>![...headers.map(clean),...subjects].includes(k))){
    errors.push('Sheet '+(i+1)+' · Check headers against template');return
  }
  rows.forEach((row,j)=>{
   if(!row.some(v=>str(v)))return
   const fail=(reason:string)=>errors.push('Sheet '+(i+1)+' · Row '+(j+2)+' · '+reason)
   if(row.some(v=>v!=null&&!['number','string'].includes(typeof v))||row.slice(cols.length).some(v=>str(v)))return fail('Unexpected cell or formula')
   const av=get(row,'ADMISSIONNO'),ev=get(row,'EMIS')
   if([av,ev].some(v=>typeof v==='number'&&(!Number.isSafeInteger(v)||v<0||v>=1e15)))return fail('Format identifiers as text')
   const a=norm(av),e=norm(ev)
   if(/^0+$/.test(a)||/^0+$/.test(e))return fail('Zero is not an identifier')
   if(!a&&!e)return fail('Admission No or EMIS required')
   if(e&&!/^\d+$/.test(e))return fail('EMIS must contain digits')
   const byA=admissions.get(a),byE=emisMap.get(e),old=byA??byE
   if(old&&(archived.has(old.id)||(a&&admission(old)&&byA!==old)||(e&&old.emis&&byE!==old)||(byA&&byE&&byA!==byE)))return fail('Conflicting or archived identifiers')
   const grade=norm(get(row,'CLASS')).replace(/^CLASS\s*/,'')||scope.grade||(exam?old?.grade:'')||''
   const section=norm(get(row,'SECTION'))||norm(scope.section)||(exam?norm(old?.section):'')
   const name=str(get(row,'STUDENTNAME'))
   if(!db.school.grades.includes(grade)||!section||!inScope({grade,section} as Student,scope)||
    (old&&!inScope(old,scope)))return fail('Missing or conflicting class / section')
   const id=old?.id??crypto.randomUUID()
   if(seen.has(id))return fail('Duplicate student')
   seen.add(id)
   if(exam){
    if(!old||(a&&byA!==old)||(e&&byE!==old)||old.grade!==grade||norm(old.section)!==section||
     (name&&norm(old.name)!==norm(name)))return fail('Student or class mismatch')
    const prev=db.results.find(r=>r.examId===exam.id&&r.studentId===id)
    const values=subjects.map(k=>get(row,k))
    if(!values.some(v=>str(v)))return
    const [r]=validateRows(db,exam.id,[[id,...values.map((v,n)=>str(v)?v:prev?.marks[exam.subjects[n].id])]])
    if(r.errors.length)return fail(r.errors.join(', '))
    marks.push({...r,row:j+2})
   }else{
    if(!name)return fail('Student name required')
    const s={id,admission:a||(old?admission(old):''),emis:e||old?.emis||'',name,grade,section}
    if(a)admissions.set(a,s)
    if(e)emisMap.set(e,s)
    students.push(s)
   }
  })
 })
 return {students,marks,errors}
}
export function archive(db:Workspace,id:string):Workspace{
 const student=db.students.find(s=>s.id===id)!
 return {...db,archived:[...db.archived??[],{student,results:db.results.filter(r=>r.studentId===id)}],
 students:db.students.filter(s=>s.id!==id),results:db.results.filter(r=>r.studentId!==id),
 guardians:db.guardians.map(g=>({...g,children:g.children.filter(c=>c!==id)})),
 batches:db.batches.map(b=>b.status==='draft'?{...b,rows:b.rows.filter(r=>r.studentId!==id)}:b)}
}
export function restore(db:Workspace,id:string):Workspace{
 const entry=db.archived!.find(a=>a.student.id===id)!
 return {...db,students:[...db.students,entry.student],results:[...db.results,...entry.results],archived:db.archived!.filter(a=>a!==entry)}
}
export async function templateBytes(db:Workspace,scope:Scope,exam?:Exam){
 const {Workbook}=await import('exceljs')
 const wb=new Workbook(),sheet=wb.addWorksheet(exam?'Marks':'Students')
 sheet.addRow([...headers,...exam?.subjects.map(s=>s.id)??[]])
 sheet.views=[{state:'frozen',ySplit:1}]
 sheet.columns.forEach((c,i)=>{c.width=i===2?30:20;if(i<2)c.numFmt='@'})
 if(exam)db.students.filter(s=>inScope(s,scope)&&(exam.grade==='all'||s.grade===exam.grade)).forEach(s=>sheet.addRow([admission(s),s.emis??'',s.name,s.grade,s.section]))
 sheet.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FF125B58'}}})
 return wb.xlsx.writeBuffer()
}
export async function readWorkbook(bytes:ArrayBuffer){
 if(bytes.byteLength>5_000_000)throw Error('Maximum 5 MB')
 const {Workbook}=await import('exceljs')
 const wb=new Workbook()
 await wb.xlsx.load(bytes)
 const sample=wb.worksheets.some(sheet=>/^SAMPLE *-/i.test(sheet.name))
 let total=0
 const sheets=wb.worksheets.filter(s=>s.rowCount>0).map(s=>{
  total+=s.rowCount
  if(total>5100||s.columnCount>100)throw Error('Maximum 5,100 rows including headers and 100 columns')
  return Array.from({length:s.rowCount},(_,n)=>Array.from({length:s.columnCount},(_,i)=>s.getRow(n+1).getCell(i+1).value))
 })
 return {sheets,sample}
}
export async function readSheets(bytes:ArrayBuffer,practiceOnly=false){
 const {sheets,sample}=await readWorkbook(bytes)
 if(!practiceOnly&&sample)throw Error('Sample marks are only allowed in Test Excel upload.')
 return sheets
}
export function applyStudents(db:Workspace,changes:Student[]):Workspace{
 const byId=new Map(changes.map(s=>[s.id,s]))
 return {...db,students:[...db.students.filter(s=>!byId.has(s.id)),...changes]}
}
