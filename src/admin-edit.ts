import {admission} from './roster'
import {validateRows,type Workspace,type Student,type Exam} from './workspace-data'

export function studentEdit(db:Workspace,input:Student):Student{
 const a=admission(input).trim().toUpperCase(), e=input.emis?.trim()??''
 const name=input.name.trim(),section=input.section.trim().toUpperCase()
 if(!name||!section||!db.school.grades.includes(input.grade)||(!a&&!e)||/^0+$/.test(a)||
    (e&&(!/^\d+$/.test(e)||/^0+$/.test(e))))throw Error('invalid')
 const all=[...db.students,...(db.archived??[]).map(item=>item.student)]
 if(all.some(s=>s.id!==input.id&&((a&&admission(s).toUpperCase()===a)||(e&&s.emis===e))))throw Error('duplicate')
 return {...input,id:input.id||crypto.randomUUID(),admission:a,emis:e,name,section}
}

export function matchChildren(db:Workspace,input:string){
 const ids=new Set<string>()
 for(const key of input.toUpperCase().split(/[,;\n]/).map(k=>k.trim()).filter(Boolean)){
  const matches=db.students.filter(s=>admission(s).toUpperCase()===key||s.emis===key)
  if(matches.length!==1)throw Error('ambiguous')
  ids.add(matches[0].id)
 }
 if(!ids.size)throw Error('missing')
 return [...ids]
}

export function priorDraft(db:Workspace,exam:Exam,id:string){
 return db.batches.find(b=>b.examId===exam.id&&b.status==='draft'&&b.rows.some(r=>r.studentId===id))?.rows.find(r=>r.studentId===id)
}
export function historyFor(db:Workspace,exam:Exam,id:string){
 return db.results.some(r=>r.examId===exam.id&&r.studentId===id)||!!priorDraft(db,exam,id)
}
export function markEdit(db:Workspace,exam:Exam,id:string,values:string[]){
 const context=historyFor(db,exam,id)?{...db,exams:[{...exam,grade:'all'}]}:db
 return validateRows(context,exam.id,[[id,...values]])[0]
}
