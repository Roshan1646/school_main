import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {App} from './App'
import {seed} from './workspace-data'
vi.mock('./online',async (original)=>({...await original<typeof import('./online')>(),live:true}))
afterEach(()=>vi.unstubAllGlobals())
it('asks for private activation, then signs in only with the replacement password',async()=>{
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const post=vi.fn().mockResolvedValueOnce(Response.json({activated:true}))
  .mockResolvedValueOnce(Response.json({access_token:'synthetic'}))
  .mockResolvedValueOnce(Response.json({role:'parent',revision:9,data:seed()}))
 vi.stubGlobal('fetch',post)
 render(<MemoryRouter initialEntries={['/login/parent']}><App/></MemoryRouter>)
 const fill=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
 fill('Mobile number or login ID','+91 99990 00000')
 fill('Password','9999school')
 fill('Private activation code','0123-4567-89ab-cdef')
 fill('New password (at least 10 characters)','DemoOnly!2026')
 fill('Confirm new password','DemoOnly!2026')
 fireEvent.click(screen.getByRole('button',{name:'Activate and sign in'}))
 await waitFor(()=>expect(post).toHaveBeenCalledTimes(3))
 expect(post.mock.calls[0][0]).toMatch(/activate-family$/)
 expect(JSON.parse(post.mock.calls[1][1].body).password).toBe('DemoOnly!2026')
 expect(await screen.findByTestId('overall-score')).toBeVisible()
})
