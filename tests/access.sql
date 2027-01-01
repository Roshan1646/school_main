-- Disposable database only. The harness supplies authenticated and auth.uid().
insert into school_private.members values ('00000000-0000-0000-0000-000000000001','admin');
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
do $$
declare d jsonb := public.school_read()->'data';
begin
 d := d || '{"students":[{"id":"A"},{"id":"B"}],"guardians":[{"id":"00000000-0000-0000-0000-000000000002","children":["A"]}],"exams":[{"id":"e","subjects":[{"id":"x","max":100}]},{"id":"draft"}],"results":[{"studentId":"A","examId":"e","marks":{"x":75}},{"studentId":"B","examId":"e","marks":{"x":80}}],"batches":[{"id":"B1","status":"draft","rows":[{"studentId":"A"}]}]}'::jsonb;
 perform public.school_save(0,d);
 begin perform public.school_save(0,d); raise exception 'stale write accepted'; exception when serialization_failure then null; end;
 begin perform public.school_save(1,jsonb_set(d,'{results,0,marks,x}','101')); raise exception 'invalid score accepted'; exception when check_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$
declare d jsonb := public.school_read()->'data';
begin
 if d is null or jsonb_array_length(d->'students')<>1 or d#>>'{students,0,id}' is distinct from 'A' or jsonb_array_length(d->'results')<>1 or jsonb_array_length(d->'exams')<>1 or d->'batches'<>'[]'::jsonb then raise exception 'parent scope failed'; end if;
 begin perform public.school_save(1,d); raise exception 'parent write accepted'; exception when insufficient_privilege then null; end;
 begin perform * from school_private.workspace; raise exception 'direct read allowed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin begin perform public.school_read(); raise exception 'stranger accepted'; exception when insufficient_privilege then null; end; end $$;
reset role;
