import {it,expect,vi,afterEach} from 'vitest'
import {render,screen,fireEvent,waitFor} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {App} from './App'
import {seed} from './workspace-data'
vi.mock('./online',async (original)=>({...await original<typeof import('./online')>(),live:true}))
afterEach(()=>vi.unstubAllGlobals())
it('uses only phone and school password with a private family link',async()=>{
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 window.history.replaceState({},'', '/login/parent/#family=0123456789abcdef')
 const post=vi.fn().mockResolvedValueOnce(Response.json({activated:true}))
  .mockResolvedValueOnce(Response.json({access_token:'synthetic'}))
  .mockResolvedValueOnce(Response.json({role:'parent',revision:9,data:seed()}))
 vi.stubGlobal('fetch',post)
 render(<MemoryRouter initialEntries={['/login/parent']}><App/></MemoryRouter>)
 const fill=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
 fill('Mobile number or login ID','+91 99990 00000')
 fill('Password','9999school')
 expect(screen.queryByLabelText('Private activation code')).toBeNull()
 expect(screen.getAllByLabelText(/Password|Mobile number/)).toHaveLength(2)
 fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
 await waitFor(()=>expect(post).toHaveBeenCalledTimes(3))
 expect(post.mock.calls[0][0]).toMatch(/activate-family$/)
 const body=JSON.parse(post.mock.calls[0][1].body)
 expect(body.code).toBe('0123456789abcdef')
 expect(body.password).not.toBe('9999school')
 expect(JSON.parse(post.mock.calls[1][1].body).password).toBe(body.password)
 expect(await screen.findByTestId('overall-score')).toBeVisible()
 expect(window.location.hash).toBe('')
})
