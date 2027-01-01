import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {FamilyLogin} from './FamilyLogin'
import {seed} from './workspace-data'
import {App} from './App'
import {MemoryRouter} from 'react-router-dom'

it('requires a match review before issuing a family login',async()=>{
 const create=vi.fn(async()=>({login:'sample',password:'synthetic'}))
 render(<FamilyLogin db={seed()} lang="en" createFamily={create}/>)
 fireEvent.change(screen.getByLabelText('Parent or guardian'),{target:{value:'Sample'}})
 fireEvent.change(screen.getByLabelText('Child identifiers'),{target:{value:'A001, A002'}})
 fireEvent.click(screen.getByText('Review matches'))
 expect(create).not.toHaveBeenCalled()
 fireEvent.click(screen.getByText('Verified — create and link'))
 expect(create).toHaveBeenCalledWith('Sample',['A001','A002'])
 expect(await screen.findByText('synthetic')).toBeVisible()
 fireEvent.click(screen.getByText('Hide credentials'))
 expect(screen.queryByText('synthetic')).toBeNull()
})
it('edits both IDs and a draft before publishing a changed mark',async()=>{
 const confirm=vi.spyOn(window,'confirm').mockReturnValue(true)
 try{
 render(<MemoryRouter initialEntries={['/login/admin']}><App/></MemoryRouter>)
 const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
 click('Fill demo credentials');click('Sign in')
 fireEvent.click(await screen.findByRole('link',{name:'Students'}))
 fireEvent.click(screen.getAllByRole('button',{name:'Edit'})[0])
 fireEvent.change(screen.getByLabelText('Student ID'),{target:{value:'REV123'}})
 fireEvent.change(screen.getByLabelText('EMIS'),{target:{value:'008123'}})
 click('Save student')
 expect(screen.getByText('REV123')).toBeVisible()
 expect(screen.getByText('008123')).toBeVisible()
 fireEvent.click(screen.getByRole('link',{name:'Import & publish'}))
 fireEvent.click(screen.getByText('Enter, edit or delete marks'))
 const select=()=>fireEvent.change(screen.getByLabelText('Student'),{target:{value:'A001'}})
 const field=()=>screen.getByLabelText(/Tamil.*100/)
 select()
 fireEvent.change(field(),{target:{value:'78'}})
 click('Save marks as draft')
 select()
 expect(field()).toHaveValue('78')
 fireEvent.change(field(),{target:{value:'82'}})
 click('Save and publish')
 select()
 expect(field()).toHaveValue('82')
 }finally{confirm.mockRestore()}
},30000)
