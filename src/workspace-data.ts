import { demoSubjects, assessments, scoreFor } from './demo-data'
export type Mark = number | 'AB' | null
export type Student = { admission?:string; emis?:string; id: string; name: string; grade: string; section: string }
export type Guardian = { login?:string; id: string; name: string; children: string[] }
export type Subject = { id: string; name: string; max: number }
export type Exam = { id: string; name: string; date: string; grade: string; subjects: Subject[] }
export type Result = { examId: string; studentId: string; marks: Record<string, Mark> }
export type Preview = Result & { errors: string[]; row: number }
export type Batch = { id: string; examId: string; status: 'draft' | 'published'; rows: Preview[]; date: string }
export type School = { name: string; year: string; grades: string[]; subjects: Subject[] }
// Kept separate from student objects, which also reach parent browsers.
export type Contact = {
  revoked?: boolean
  hold?: boolean
  studentId: string
  phone: string
  ending?: string
  father?: string
  mother?: string
  guardian?: string
}
export type Invitation = Guardian & {login:string}
export type Activity = {id:string;title:string;date:string;details:string;grade:string;section:string}
export type Workspace = { sampleMarks?:{studentId:string;grade:string;marks:Record<string,Mark>}[]; adminMobile?:string; activities?:Activity[]; invitations?:Invitation[]; contacts?: Contact[]; archived?:{student:Student;results:Result[]}[]; viewer?:string; school: School; students: Student[]; guardians: Guardian[]; exams: Exam[]; results: Result[]; batches: Batch[] }
export const demoGuardianId = 'P001'
export const subjectLabel = (id: string) => ({tamil:'Tamil',english:'English',maths:'Mathematics',science:'Science',social:'Social Science'} as Record<string,string>)[id] ?? id
export function seed(): Workspace {
  const subjects = demoSubjects.map(s => ({ id: s.subject, name: subjectLabel(s.subject), max: 100 }))
  const students = [
    {id:'A001',name:'Demo student A',grade:'6',section:'A'},
    {id:'A002',name:'Demo student B',grade:'7',section:'A'},
    {id:'A003',name:'Demo student C',grade:'5',section:'B'},
    {id:'A004',name:'Demo student D',grade:'6',section:'B'},
  ]
  return {
    school:{name:'Sample school',year:'2026–2027',grades:['LKG','UKG','1','2','3','4','5','6','7','8'],subjects},
    students, guardians:[{id:demoGuardianId,name:'Demo parent',children:['A001','A002']},{id:'P002',name:'Demo guardian B',children:['A003']}],
    exams: assessments.map((a,i)=>({id:a,name:({unit:'Unit test',quarterly:'Quarterly',half:'Half-yearly'})[a],date:['2026-07-15','2026-09-20','2026-12-10'][i],grade:'all',subjects:subjects.map(s=>({...s}))})),
    results: students.flatMap((student,i)=>assessments.map(a=>({examId:a,studentId:student.id,marks:Object.fromEntries(demoSubjects.map(s=>[s.subject,scoreFor(s,a)-i*4]))}))),
    batches:[],
  }
}
export function calculatePercentage(marks: Record<string,Mark>, maxima: number | Subject[]): number | null {
  const keys = typeof maxima === 'number' ? Object.keys(marks) : maxima.map(s=>s.id)
  if (!keys.length || keys.some(k=>typeof marks[k] !== 'number')) return null
  const total = keys.reduce((sum,k)=>sum+Number(marks[k]),0)
  const max = typeof maxima === 'number' ? maxima*keys.length : maxima.reduce((sum,s)=>sum+s.max,0)
  return max > 0 ? Math.round(total/max*1000)/10 : null
}
export function validateRows(db: Workspace, examId: string, rows: unknown[][]): Preview[] {
  const exam = db.exams.find(e=>e.id===examId)
  if(!exam) throw new Error('Unknown assessment')
  const seen = new Set<string>()
  return rows.filter(r=>r.some(v=>v!==null&&v!==undefined&&String(v).trim()!=='')).map((r,index)=>{
    const studentId=String(r[0]??'').trim(), errors:string[]=[]
    const student=db.students.find(s=>s.id===studentId)
    if(!student || (exam.grade!=='all'&&student.grade!==exam.grade)) errors.push('Unknown student or class mismatch')
    if(seen.has(studentId)) errors.push('Duplicate student ID')
    seen.add(studentId)
    const marks:Record<string,Mark>={}
    if(r.length>exam.subjects.length+1 && r.slice(exam.subjects.length+1).some(v=>v!=null&&String(v).trim()!=='')) errors.push('Unexpected columns')
    exam.subjects.forEach((s,i)=>{
      const raw=r[i+1]
      if(raw===null||raw===undefined||String(raw).trim()==='') marks[s.id]=null
      else if(typeof raw==='string'&&raw.trim().toUpperCase()==='AB') marks[s.id]='AB'
      else if((typeof raw==='number'||typeof raw==='string')&&Number.isFinite(Number(raw))&&Number(raw)>=0&&Number(raw)<=s.max) marks[s.id]=Number(raw)
      else {marks[s.id]=null;errors.push(s.name+': invalid marks (0–'+s.max+')')}
    })
    return {row:index+2,studentId,examId,marks,errors}
  })
}
export function saveDraft(db:Workspace,examId:string,rows:Preview[]):Workspace{
  if(!rows.length||rows.some(r=>r.errors.length||r.examId!==examId)) throw new Error('Invalid import')
  const ids=new Set(rows.map(r=>r.studentId))
  const previous=db.batches.map(b=>b.status==='draft'&&b.examId===examId
    ? {...b,rows:b.rows.filter(r=>!ids.has(r.studentId))}:b)
  return {...db,batches:[{id:'B'+(db.batches.length+1),examId,status:'draft',rows,date:new Date().toISOString()},...previous]}
}
export function publishBatch(db:Workspace,id:string):Workspace{
  const batch=db.batches.find(b=>b.id===id)
  if(!batch||!batch.rows.length||batch.status!=='draft') return db
  const keys=new Set(batch.rows.map(r=>r.examId+'|'+r.studentId))
  return {...db,results:[...db.results.filter(r=>!keys.has(r.examId+'|'+r.studentId)),...batch.rows.map(({examId,studentId,marks})=>({examId,studentId,marks}))],batches:db.batches.map(b=>b.id===id?{...b,status:'published'}:b)}
}
export function visibleResults(db:Workspace,studentId:string):Result[]{
  if(!db.guardians.find(g=>g.id===(db.viewer??demoGuardianId))?.children.includes(studentId)) return []
  return db.results.filter(r=>r.studentId===studentId).sort((a,b)=>(db.exams.find(e=>e.id===a.examId)?.date??'').localeCompare(db.exams.find(e=>e.id===b.examId)?.date??''))
}
