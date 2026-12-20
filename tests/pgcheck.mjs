import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
const db = new PGlite()
try {
 await db.exec("create role authenticated; create role anon; create schema auth; create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;")
 for (const file of ['supabase/install.sql','supabase/roster.sql','tests/access.sql']) await db.exec(readFileSync(file,'utf8'))
 console.log('Access checks passed')
} finally { await db.close() }
