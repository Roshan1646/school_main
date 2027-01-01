-- Disposable school_fixture only. Simulate the same logged-in user before and after revocation.
do $test$
declare a uuid:=gen_random_uuid(); t uuid:=gen_random_uuid(); invitation jsonb;
begin
 perform set_config('request.jwt.claim.sub',a::text,true);
 invitation:=jsonb_build_object('id',t,'login','9999000000','children',jsonb_build_array('b','c'));
 insert into school_fixture.workspace values(true,1,jsonb_build_object(
 'guardians',jsonb_build_array(jsonb_build_object('id',a,'children',jsonb_build_array('a'))),
 'students','[{"id":"a","grade":"3"},{"id":"b","grade":"4"},{"id":"c","grade":"2"}]'::jsonb,
 'contacts','[{"studentId":"b","phone":"9999000000"},{"studentId":"c","phone":"9999000000"}]'::jsonb,
 'invitations',jsonb_build_array(invitation),'results','[]'::jsonb,'exams','[]'::jsonb));
 insert into school_fixture.activation_codes(id,invitation,code,expires_at) values(t,invitation,'synthetic',now()+interval '1 day');
 perform school_fixture.school_read();
 update school_fixture.workspace set doc=jsonb_set(jsonb_set(doc,'{guardians,0,children}','[]'),'{invitations,0,children}','["c"]');
 begin
  perform school_fixture.school_read();
  raise exception 'revoked account still reads';
 exception when insufficient_privilege then null;
 end;
 if not exists(select from school_fixture.activation_codes ac where ac.id=t and ac.invitation->'children'='["c"]'::jsonb) then raise exception 'sibling lost slip';end if;
 update school_fixture.workspace set doc=jsonb_set(doc,'{invitations}','[]');
 if exists(select from school_fixture.activation_codes) then raise exception 'unrevoked slip';end if;
end $test$;
