import {it,expect,vi,afterEach} from 'vitest'
import {connect,save} from './online'
afterEach(()=>vi.unstubAllGlobals())
it('blocks unconfigured login before sending credentials',async()=>{
 const request=vi.fn();vi.stubGlobal('fetch',request)
 await expect(connect('admin','admin-demo','demo-only')).rejects.toThrow()
 expect(request).not.toHaveBeenCalled()
})
it('rejects a role mismatch and a failed write',async()=>{
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const request=vi.fn().mockResolvedValueOnce(Response.json({access_token:'a'})).mockResolvedValueOnce(Response.json({role:'parent'})).mockResolvedValue(new Response(null,{status:403}))
 vi.stubGlobal('fetch',request)
 await expect(connect('admin','a@b.co','password')).rejects.toThrow()
 await expect(save('a',2,{} as never)).rejects.toThrow()
})
it('uses a local ten-digit parent alias for formatted Indian mobile numbers',async()=>{
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const request=vi.fn().mockResolvedValueOnce(Response.json({access_token:'example'})).mockResolvedValueOnce(Response.json({role:'parent',data:{}}))
 vi.stubGlobal('fetch',request)
 await connect('parent','+91 99990 00000','synthetic')
 expect(JSON.parse(request.mock.calls[0][1].body).email).toBe('9999000000@school.invalid')
})
it('never sends the predictable school password without the family link',async()=>{
 localStorage.clear()
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const request=vi.fn()
 vi.stubGlobal('fetch',request)
 await expect(connect('parent','9999000000','9999school')).rejects.toThrow()
 expect(request).not.toHaveBeenCalled()
})
it('uses the admin mobile route without exposing an admin email to anonymous clients',async()=>{
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const request=vi.fn().mockResolvedValueOnce(Response.json({access_token:'sample'})).mockResolvedValueOnce(Response.json({role:'admin',revision:1,data:{}}))
 vi.stubGlobal('fetch',request)
 await connect('admin','+91 99990 00000','synthetic')
 expect(request.mock.calls[0][0]).toMatch(/admin-mobile$/)
})
it('keeps separate private slips on one number isolated across repeated logins',async()=>{
 localStorage.clear()
 vi.stubGlobal('SCHOOL_CONFIG',{url:'https://school.supabase.co',key:'sb_publishable_test'})
 const request=vi.fn(async(path:string,_options:RequestInit)=>Response.json(path.endsWith('activate-family')?{activated:true}:path.endsWith('school_read')?{role:'parent',data:{}}:{access_token:'sample'}))
 vi.stubGlobal('fetch',request)
 for(const end of ['1','2']){
  const ticket='65432100-0000-4000-8000-00000000000'+end
  window.history.replaceState({},'','/login/parent/#family=0123456789abcde'+end+'.'+ticket)
  await connect('parent','9999000000','9999school')
  expect(JSON.parse(String(request.mock.calls.at(-3)![1].body)).code).toBe('0123456789abcde'+end)
  await connect('parent','9999000000','9999school')
  expect(JSON.parse(String(request.mock.calls.at(-2)![1].body)).email).toBe('9999000000.'+ticket+'@school.invalid')
 }
 localStorage.clear()
})
