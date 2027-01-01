CREATE OR REPLACE FUNCTION school_private.school_read()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;
