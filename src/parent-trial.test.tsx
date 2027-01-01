import {it,expect,vi} from 'vitest'
import {render,screen,fireEvent} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import {App} from './App'
it('tests two children, distinct scores, activities, sign out and no server access',async()=>{
 const network=vi.fn()
 vi.stubGlobal('fetch',network)
 try{
 render(<MemoryRouter initialEntries={['/login/parent']}><App parentTrial/></MemoryRouter>)
 expect(screen.queryByRole('link',{name:'School admin'})).toBeNull()
 const enter=(label:string,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
 enter('Mobile number','9999000000')
 enter('Password','wrong')
 fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
 expect(await screen.findByRole('alert')).toBeVisible()
 enter('Password','9999school')
 fireEvent.click(screen.getByRole('button',{name:'Sign in'}))
 expect(await screen.findByTestId('overall-score')).toHaveTextContent('85%')
 expect(screen.getByText('Nature walk')).toBeVisible()
 expect(screen.queryByText('Science exhibition')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:/Kavin/}))
 expect(screen.getByTestId('overall-score')).toHaveTextContent('80%')
 expect(screen.getByText('Science exhibition')).toBeVisible()
 expect(screen.queryByText('Nature walk')).toBeNull()
 fireEvent.click(screen.getByRole('button',{name:'Sign out'}))
 expect(await screen.findByLabelText('Mobile number')).toHaveValue('')
 expect(network).not.toHaveBeenCalled()
 }finally{vi.unstubAllGlobals()}
})
