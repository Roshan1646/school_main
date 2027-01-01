import {useState} from 'react'
import {it,expect,vi} from 'vitest'
import {fireEvent,render,screen} from '@testing-library/react'
import {SchoolActivities} from './SchoolActivities'
import {seed} from './workspace-data'
function Home(){
 const [db,setDb]=useState(seed)
 return <><SchoolActivities db={db} lang="en" setDb={setDb}/><SchoolActivities lang="en" db={db} child="A001"/><SchoolActivities lang="en" db={db} child="A003"/></>
}
it('publishes a school activity for the selected class, edits and withdraws it',()=>{
 render(<Home/>)
 const click=(label:string)=>fireEvent.click(screen.getByRole('button',{name:label}))
 const fill=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
 click('Add activity')
 fill('Activity title','Science fair')
 fill('Activity date','2026-12-31')
 fill('Audience','6')
 fill('Section (optional)','A')
 fill('Details','Bring your models')
 click('Publish activity')
 expect(screen.getAllByText('Science fair')).toHaveLength(2)
 click('Edit activity')
 fill('Activity title','Science day')
 fill('Audience','all')
 click('Publish activity')
 expect(screen.getAllByText('Science day')).toHaveLength(3)
 const ok=vi.spyOn(window,'confirm').mockReturnValue(true)
 try{click('Remove activity');expect(screen.queryByText('Science day')).toBeNull()}finally{ok.mockRestore()}
})
