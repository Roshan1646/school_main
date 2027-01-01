import {expect,it} from 'vitest'
import {seed,validateRows,saveDraft} from './workspace-data'
import {archive,applyStudents,plan,headers} from './roster'
import {studentEdit,markEdit,matchChildren} from './admin-edit'
it('corrects both identifiers, name and placement without changing family links or results',()=>{
 const d=seed()
 const s=studentEdit(d,{...d.students[0],admission:'NEW',emis:'0023',grade:'8',section:'b',name:'Revised'})
 const after=applyStudents(d,[s])
 expect(s).toMatchObject({id:'A001',name:'Revised',grade:'8',section:'B',admission:'NEW',emis:'0023'})
 expect(after.guardians).toEqual(d.guardians)
 expect(after.results).toEqual(d.results)
 const reused=plan(after,[[headers,['A001','','Other','6','A']]],{grade:'',section:''})
 expect(reused.students[0].id).not.toBe('A001')
})
it('rejects reused active and archived numbers, zeros and empty identities',()=>{
 const d=seed()
 d.students[1].emis='0099'
 for(const change of [{admission:'a002'},{emis:'0099'},{admission:''},{admission:'000'}]){
  expect(()=>studentEdit(archive(d,'A002'),{...d.students[0],...change})).toThrow()
  expect(()=>studentEdit(d,{...d.students[0],...change})).toThrow()
 }
})
it('preserves draft marks through class corrections and allows history corrections only',()=>{
 const d=seed()
 const exam=d.exams[0];exam.grade='6'
 const draft=saveDraft(d,exam.id,validateRows(d,exam.id,[['A001',50,60,70,80,90]]))
 const moved=applyStudents(draft,[{...d.students[0],grade:'7'}])
 expect(moved.batches[0].rows).toHaveLength(1)
 expect(markEdit(moved,exam,'A001',['AB','0','80','','90']).errors).toEqual([])
 expect(markEdit(moved,exam,'A001',['101']).errors.length).toBeGreaterThan(0)
 expect(markEdit({...moved,results:[],batches:[]},exam,'A001',['50']).errors.length).toBeGreaterThan(0)
})
it('matches siblings by either identifier and rejects unknown or ambiguous inputs',()=>{
 const d=seed();d.students[0].emis='010'
 expect(matchChildren(d,'010, a002')).toEqual(['A001','A002'])
 expect(()=>matchChildren(d,'010, missing')).toThrow()
 d.students[2].admission='010'
 expect(()=>matchChildren(d,'010')).toThrow()
})
