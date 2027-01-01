import {it,expect} from 'vitest'
import {seed} from './workspace-data'
import {plan,archive,restore,templateBytes,readSheets} from './roster'
const db=seed()
db.students[0].emis='0000123456789012'
const header=['Admission No','EMIS','Student name','Class','Section']
const test=(rows:unknown[][],scope={grade:'',section:''})=>plan(db,[[header,...rows]],scope)
it('maps EMIS and admission to one permanent student and preserves missing identifiers',()=>{
 const p=test([['','0000123456789012','Updated','6','a']])
 expect(p.students[0]).toMatchObject({id:'A001',name:'Updated',section:'A'})
 expect(p.errors).toEqual([])
})
it('blocks conflicts, duplicates across sheets and unsafe Excel numbers',()=>{
 expect(test([['A002','0000123456789012','X',7,'A']]).errors.length).toBeGreaterThan(0)
 expect(plan(db,[[header,['A001','','X',6,'A']],[header,['','0000123456789012','X',6,'A']]],{grade:'',section:''}).errors.length).toBeGreaterThan(0)
 expect(test([['',1234567890123456,'X',7,'A']]).errors.length).toBeGreaterThan(0)
})
it('fills selected class and section and blocks mismatches',()=>{
 const s={grade:'LKG',section:'B'}
 expect(test([['','00042','Abi']],s).students[0]).toMatchObject({emis:'00042',grade:'LKG',section:'B'})
 expect(test([['A001','','X',6,'A']],s).errors.length).toBeGreaterThan(0)
})
it('maps marks by EMIS, preserves blanks and enforces section',()=>{
 const sheet=[['EMIS','Maths'],['0000123456789012',0]]
 const p=plan(db,[sheet],{grade:'6',section:'A'},db.exams[0])
 expect(p.marks[0].marks).toEqual({...db.results[0].marks,maths:0})
 expect(plan(db,[sheet],{grade:'6',section:'B'},db.exams[0]).errors.length).toBeGreaterThan(0)
})
it('removes parent visibility and restores history without re-linking',()=>{
 const a=archive(db,'A001')
 expect(a.results.some(r=>r.studentId==='A001')).toBe(false)
 expect(a.guardians[0].children).not.toContain('A001')
 expect(restore(a,'A001').results.length).toBe(db.results.length)
})
it('round trips a real Excel template with text IDs',async()=>{
 const scope={grade:'6',section:'A'}
 const bytes=await templateBytes(db,scope,db.exams[0])
 const sheets=await readSheets(bytes)
 expect(sheets[0][1]).toContain('0000123456789012')
 expect(sheets[0].length).toBe(2)
})
it('does not allow conflicting existing identifiers or a cross-section update',()=>{
 expect(test([['A001','999','New',6,'A']]).errors.length).toBe(1)
 expect(test([['A001','','New',6,'B']],{grade:'6',section:'B'}).errors.length).toBe(1)
})
it('allows adding a missing admission number to an EMIS-only student',()=>{
 const s=test([['','0123','Jaya','UKG','A']]).students[0]
 const p=plan({...db,students:[s]},[[header,['X1','0123','Jaya','UKG','A']]],{grade:'',section:''})
 expect(p.students[0]).toMatchObject({id:s.id,admission:'X1',emis:'0123'})
})
it('does not let an older draft overwrite a later correction',async()=>{
 const {saveDraft,publishBatch,validateRows}=await import('./workspace-data')
 const first=saveDraft(db,'half',validateRows(db,'half',[['A001',25,25,25,25,25]]))
 const second=saveDraft(first,'half',validateRows(db,'half',[['A001',95,95,95,95,95]]))
 const after=publishBatch(publishBatch(second,'B2'),'B1')
 expect(after.results.find(r=>r.examId==='half'&&r.studentId==='A001')?.marks.maths).toBe(95)
})
