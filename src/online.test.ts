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
