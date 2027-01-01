import {admission,headers,plan,readWorkbook} from './roster'
import {practice,type SampleReport} from './curriculum'
import {calculatePercentage,saveDraft,type Workspace,type Exam,type Preview} from './workspace-data'

export const familyName=(e:Exam)=>e.name.endsWith(' · '+e.grade)?e.name.slice(0,-e.grade.length-3):e.name
export const examKey=(e:Exam)=>JSON.stringify([familyName(e),e.date])
export function savedSample(db:Workspace):SampleReport|undefined{
 const rows=(db.sampleMarks??[]).flatMap(r=>{
  const student=db.students.find(s=>s.id===r.studentId&&s.grade===r.grade)
  return student?[{student,marks:r.marks,percent:calculatePercentage(r.marks,100)}]:[]
 })
 return rows.length?rows:undefined
}
export async function bulkTemplate(db:Workspace,exams:Exam[]){
 const {Workbook}=await import('exceljs')
 const wb=new Workbook()
 for(const e of exams){
  const sheet=wb.addWorksheet('Class '+e.grade)
  sheet.addRow([...headers,...e.subjects.map(s=>s.name)])
  sheet.views=[{state:'frozen',ySplit:1}]
  sheet.columns.forEach((col,i)=>{col.width=i===2?34:19;if(i<2)col.numFmt='@'})
  sheet.getRow(1).eachCell((cell,i)=>{
   cell.font={bold:true,color:{argb:'FFFFFFFF'}}
   cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:i<=5?'FF243953':'FF086B64'}}
  })
  db.students.filter(s=>s.grade===e.grade).sort((a,b)=>a.section.localeCompare(b.section)||a.name.localeCompare(b.name))
    .forEach(s=>sheet.addRow([admission(s),s.emis??'',s.name,s.grade,s.section]))
 }
 return wb.xlsx.writeBuffer()
}
export type ImportPlan={sample:boolean;errors:string[];rows:Preview[];report:SampleReport;source:Workspace}
export function reportRows(db:Workspace,rows:Preview[]):SampleReport{
 return rows.flatMap(r=>{
  const student=db.students.find(s=>s.id===r.studentId),exam=db.exams.find(e=>e.id===r.examId)
  return student&&exam?[{student,marks:r.marks,percent:calculatePercentage(r.marks,exam.subjects)}]:[]
 })
}
export async function readBulk(db:Workspace,exams:Exam[],bytes:ArrayBuffer):Promise<ImportPlan>{
 const book=await readWorkbook(bytes)
 const sample=book.sample||book.sheets.some(sheet=>sheet.some(r=>/^TEST-(LKG|UKG|[1-8])-\d+$/i.test(String(r[0]))))
 const out:ImportPlan={sample,rows:[],report:[],errors:[],source:db}
 if(sample){
  out.errors=practice(book.sheets,db.students,r=>{out.report=r??[]}).errors
  return out
 }
 const seen=new Set<string>()
 book.sheets.forEach(([h,...rs],i)=>{
  const label='Sheet '+(i+1)
  const col=h?.findIndex(v=>/^(class|grade)$/i.test(String(v).trim()))??-1
  const grades=new Set(rs.map(r=>String(r[col]??'').toUpperCase().trim().replace(/^CLASS\s*/,'' )).filter(Boolean))
  if(!rs.some(r=>r.some(v=>String(v??'').trim())))return
  if(grades.size!==1){out.errors.push(label+' · Use one class per sheet with a Class column.');return}
  const grade=[...grades][0]
  const matches=exams.filter(e=>e.grade===grade)
  if(matches.length!==1){out.errors.push(label+' · Class '+grade+' needs exactly one matching assessment.');return}
  const result=plan(db,[[h,...rs]],{grade,section:''},matches[0])
  out.errors.push(...result.errors.map(x=>x.replace('Sheet 1',label+' · Class '+grade)))
  for(const r of result.marks){
   if(seen.has(r.studentId))out.errors.push(label+' · Row '+r.row+' · Duplicate student across sheets')
   seen.add(r.studentId)
   out.rows.push(r)
  }
 })
 if(!out.errors.length&&!out.rows.length)out.errors.push('No marks entered.')
 if(!out.errors.length)out.report=reportRows(db,out.rows)
 return out
}
export function commitBulk(db:Workspace,p:ImportPlan){
 if(db!==p.source||p.sample||p.errors.length||!p.rows.length)throw Error('Recheck the workbook')
 return [...new Set(p.rows.map(r=>r.examId))].reduce((d,id)=>saveDraft(d,id,p.rows.filter(r=>r.examId===id)),db)
}
