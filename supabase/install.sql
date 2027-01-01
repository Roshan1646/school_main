-- One dedicated Supabase project per school. Install once in a fresh project.
begin;
create schema school_private;
revoke all on schema school_private from public, anon, authenticated;
create table school_private.members (uid uuid primary key, role text check(role='admin') not null);
create table school_private.workspace (id boolean primary key check(id), revision integer not null, doc jsonb not null);
create table school_private.audit (revision integer primary key, actor uuid not null, saved_at timestamptz default now(), result_count int);
alter table school_private.members enable row level security;
alter table school_private.workspace enable row level security;
alter table school_private.audit enable row level security;
insert into school_private.workspace values(true,0,'{"school":{"name":"School Connect","year":"2026–2027","grades":["1","2","3","4","5","6","7","8"],"subjects":[{"id":"tamil","name":"Tamil","max":100},{"id":"english","name":"English","max":100},{"id":"maths","name":"Mathematics","max":100},{"id":"science","name":"Science","max":100},{"id":"social","name":"Social Science","max":100}]},"students":[],"guardians":[],"exams":[],"results":[],"batches":[]}');
create function public.school_read() returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d jsonb; v integer; g jsonb; r jsonb;
begin
 if u is null then raise insufficient_privilege; end if;
 select doc,revision into d,v from school_private.workspace;
 if exists(select 1 from school_private.members where uid=u) then
 return jsonb_build_object('role','admin','revision',v,'data',d); end if;
 select x into g from jsonb_array_elements(d->'guardians') x where x->>'id'=u::text;
 if g is null or coalesce(jsonb_array_length(g->'children'),0)=0 then raise insufficient_privilege; end if;
 select coalesce(jsonb_agg(x),'[]') into r from jsonb_array_elements(d->'results') x where (g->'children') ? (x->>'studentId');
 return jsonb_build_object('role','parent','revision',v,'data',jsonb_build_object(
 'activities',coalesce((select jsonb_agg(a) from jsonb_array_elements(d->'activities') a
 where exists(select 1 from jsonb_array_elements(d->'students') st
 where (g->'children') ? (st->>'id') and
 (a->>'grade'='all' or (a->>'grade'=st->>'grade' and (coalesce(a->>'section','')='' or upper(st->>'section')=a->>'section'))))),'[]'::jsonb),
 'school',d->'school','guardians',jsonb_build_array(g),'viewer',u::text,'batches','[]'::jsonb,'results',r,
 'students',coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'students') x where (g->'children') ? (x->>'id')),'[]'),
 'exams',coalesce((select jsonb_agg(x) from jsonb_array_elements(d->'exams') x where exists(select 1 from jsonb_array_elements(r) a where a->>'examId'=x->>'id')),'[]')));
end $$;
create function public.school_save(expected integer,payload jsonb) returns integer language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); k text; v int;
begin
 if not exists(select 1 from school_private.members where uid=u) then raise insufficient_privilege; end if;
 select revision into v from school_private.workspace for update;
 if expected is distinct from v then raise serialization_failure; end if;
 if jsonb_typeof(payload->'school') is distinct from 'object' or payload ? 'viewer' then raise check_violation; end if;
 foreach k in array array['students','guardians','exams','results','batches'] loop
 if jsonb_typeof(payload->k) is distinct from 'array' then raise check_violation; end if;
 if k<>'results' and exists(select 1 from jsonb_array_elements(payload->k) x group by x->>'id' having count(*)>1 or coalesce(trim(x->>'id'),'')='') then raise check_violation; end if;
 end loop;
 if exists(select 1 from jsonb_array_elements(payload->'guardians') g where (g->>'id')::uuid::text <> g->>'id' or jsonb_typeof(g->'children') is distinct from 'array' or exists(select 1 from jsonb_array_elements_text(g->'children') c where not exists(select 1 from jsonb_array_elements(payload->'students') s where s->>'id'=c))) then raise check_violation; end if;
 if exists(select 1 from jsonb_array_elements(payload->'results') r group by r->>'studentId',r->>'examId' having count(*)>1) then raise check_violation; end if;
 if exists(select 1 from jsonb_array_elements(payload->'results') r
 left join jsonb_array_elements(payload->'exams') e on e->>'id'=r->>'examId'
 where e is null or not exists(select 1 from jsonb_array_elements(payload->'students') s where s->>'id'=r->>'studentId')
 or jsonb_typeof(r->'marks') is distinct from 'object'
 or exists(select 1 from jsonb_array_elements(e->'subjects') s where (s->>'max')::numeric<=0 or not ((r->'marks') ? (s->>'id')) or
 case when jsonb_typeof(r->'marks'->(s->>'id'))='number' then (r->'marks'->>(s->>'id'))::numeric not between 0 and (s->>'max')::numeric
 else r->'marks'->(s->>'id') not in ('null'::jsonb,'"AB"'::jsonb) end)) then raise check_violation; end if;
 update school_private.workspace set revision=v+1,doc=payload
 where id is true and revision=v;
 if not found then raise serialization_failure; end if;
 insert into school_private.audit(revision,actor,result_count) values(v+1,u,jsonb_array_length(payload->'results'));
 return v+1;
end $$;
revoke all on function public.school_read(),public.school_save(integer,jsonb) from public,anon;
grant execute on function public.school_read(),public.school_save(integer,jsonb) to authenticated;
commit;
