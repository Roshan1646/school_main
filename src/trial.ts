import {seed,type Workspace} from './workspace-data'
import {subjectsFor} from './curriculum'

export function trialFamily():Workspace {
  const db=seed()
  db.students=[
    {id:'A001',name:'Anu',grade:'3',section:'A'},
    {id:'A002',name:'Kavin',grade:'7',section:'B'}
  ]
  db.guardians=db.guardians.slice(0,1)
  db.exams=db.students.flatMap(s=>db.exams.map(e=>({
    ...e,id:e.id+'-'+s.grade,grade:s.grade,subjects:subjectsFor(db.school,s.grade)
  })))
  db.results=db.students.flatMap(s=>{
    const scores=s.grade==='3'?[90,80,82,88]:[86,80,72,84,78]
    return db.exams.filter(e=>e.grade===s.grade).map((e,i)=>({
      examId:e.id,studentId:s.id,
      marks:Object.fromEntries(e.subjects.map((sub,j)=>[sub.id,scores[j]-5*(2-i)]))
    }))
  })
  db.activities=[
    {id:'walk',title:'Nature walk',grade:'3',section:'A',details:'Bring a water bottle.',date:'2027-01-07'},
    {id:'exhibit',title:'Science exhibition',grade:'7',section:'B',details:'Bring your project to the hall.',date:'2027-01-08'}
  ]
  return db
}
