-- Disposable schema with synthetic Auth users only.
do $check$
declare admin uuid:=gen_random_uuid(); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid();
 t uuid; account uuid; k text; claim jsonb; st text;
begin
 insert into school_fixture.members values(admin,'admin');
 insert into school_fixture.workspace values(true,1,jsonb_build_object(
 'students','[{"id":"a","grade":"3"},{"id":"b","grade":"4"}]'::jsonb,
 'contacts','[{"studentId":"a","phone":"9999000000"},{"studentId":"b","phone":"9999000000"}]'::jsonb,
 'results','[]'::jsonb,'guardians','[]'::jsonb,'exams','[]'::jsonb,'invitations',jsonb_build_array(
 jsonb_build_object('id',a,'children',jsonb_build_array('a'),'isolated',true,'login','9999000000'),
 jsonb_build_object('id',b,'children',jsonb_build_array('b'),'isolated',true,'login','9999000000'))));
 foreach t in array array[a,b] loop
  perform set_config('request.jwt.claim.sub',admin::text,true);
  k:=school_fixture.activation_code(t);
  if split_part(k,'.',2)<>t::text then raise exception 'wrong identifier';end if;
  claim:=school_fixture.begin_activation('9999000000',left(k,16));
  if claim->>'isolated' is distinct from 'true' then raise exception 'missing isolation';end if;
  account:=gen_random_uuid();
  insert into school_fixture.users(id,email,raw_app_meta_data,email_confirmed_at) values(account,'9999000000.'||t||'@school.invalid',jsonb_build_object('school_invite',t),now());
  if not school_fixture.finish_activation(t,(claim->>'lease')::uuid,account) then raise exception 'link failed';end if;
  perform set_config('request.jwt.claim.sub',account::text,true);
  st:=case when t=a then 'a' else 'b' end;
  if (school_fixture.school_read()#>'{data,guardians,0,children}') is distinct from jsonb_build_array(st)
   or jsonb_array_length(school_fixture.school_read()#>'{data,students}')<>1 then raise exception 'unexpected child';end if;
 end loop;
end $check$;
