-- Run in a disposable schema with the school_read function, workspace and members fixtures.
do $checks$
declare parent_id uuid:=gen_random_uuid(); d jsonb;
begin
 perform set_config('request.jwt.claim.sub',parent_id::text,true);
 insert into school_fixture.workspace values(true,1,
 jsonb_build_object('guardians',jsonb_build_array(jsonb_build_object('id',parent_id,'children',jsonb_build_array('a'))),
 'students','[{"id":"a","grade":"1","section":"B"},{"id":"b","grade":"4","section":"A"}]'::jsonb,
 'activities','[{"grade":"all"},{"grade":"1","section":"B"},{"grade":"1","section":"A"},{"grade":"4","section":"A"}]'::jsonb,
 'adminMobile','example','results','[]'::jsonb,'exams','[]'::jsonb));
 d:=school_fixture.school_read()->'data';
 if d->'activities' is distinct from '[{"grade":"all"},{"grade":"1","section":"B"}]'::jsonb or d?'adminMobile' then raise exception 'scope';end if;
end $checks$;
