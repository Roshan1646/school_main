-- Hosted migration regression check. The test runs against temporary tables only.
-- Apply family-retry.sql first. Run in an isolated test session with table creation rights.
begin;
create temporary table workspace (like school_private.workspace including all);
create temporary table members (like school_private.members including all);
create temporary table audit (like school_private.audit including all);
insert into pg_temp.workspace values(true,3,'{"school":{},"students":[{"id":"s1"},{"id":"s2"}],"contacts":[],"guardians":[],"exams":[],"batches":[],"results":[]}');
do $check$
declare v int; d jsonb; uid uuid:=gen_random_uuid();
begin
 execute replace(pg_get_functiondef('school_private.school_save(integer,jsonb)'::regprocedure),'school_private.','pg_temp.');
 perform set_config('request.jwt.claim.sub',uid::text,true);
 insert into pg_temp.members values(uid,'admin');
 select doc into d from pg_temp.workspace;
 d:=jsonb_set(d,'{guardians}',jsonb_build_array(jsonb_build_object('id',gen_random_uuid(),'children',jsonb_build_array('s1','s2'))));
 v:=pg_temp.school_save(3,d);
 if v<>4 or not exists(select 1 from pg_temp.workspace where revision=4 and doc=d) or (select count(*) from pg_temp.audit)<>1 then raise exception 'save missing'; end if;
 begin perform pg_temp.school_save(3,d);raise exception 'stale save accepted';exception when serialization_failure then null;end;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 begin perform pg_temp.school_save(4,d);raise exception 'unauthorized';exception when insufficient_privilege then null;end;
end $check$;
rollback;
