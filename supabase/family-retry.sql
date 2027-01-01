-- Existing hosted workspace with the private school_save function.
-- On a fresh install the public save function already includes this correction.
do $repair$
declare src text;
begin
 if to_regprocedure('school_private.school_save(integer,jsonb)') is not null then
  select pg_get_functiondef('school_private.school_save(integer,jsonb)'::regprocedure) into src;
  if position('update school_private.workspace set revision=v+1,doc=payload;' in src)=0 then
   raise exception 'Review the current save function before patching';
  end if;
  execute replace(src,'update school_private.workspace set revision=v+1,doc=payload;',
    'update school_private.workspace set revision=v+1,doc=payload where id is true and revision=v;
     if not found then raise serialization_failure; end if;');
 end if;
end $repair$;

-- Only the service may claim a retry, and only after the edge function checks the admin.
create table school_private.family_retries(
 user_id uuid primary key references auth.users(id) on delete cascade,
 reserved_until timestamptz not null default '-infinity'
);
alter table school_private.family_retries enable row level security;
revoke all on school_private.family_retries from public,anon,authenticated,service_role;
create function school_private.claim_pending_family(mobile text,expected integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare candidate uuid;
begin
 if mobile is null or mobile !~ '^[6-9][0-9]{9}$' then return null; end if;
 select u.id into candidate
 from auth.users u join school_private.workspace w on w.id is true and w.revision=expected
 where u.email=mobile||'@school.invalid'
   and u.last_sign_in_at is null and u.email_confirmed_at is not null
   and u.deleted_at is null and u.banned_until is null
   and (u.raw_app_meta_data->>'school_family_pending'='true' or
        exists(select 1 from school_private.family_retries a where a.user_id=u.id))
   and not exists(select 1 from auth.sessions s where s.user_id=u.id)
   and not exists(select 1 from school_private.members m where m.uid=u.id)
   and not exists(select 1 from jsonb_array_elements(w.doc->'guardians') g
                  where g->>'id'=u.id::text or g->>'login'=mobile)
   and exists(select 1 from jsonb_array_elements(w.doc->'contacts') c where c->>'phone'=mobile)
   and u.created_at < now()-interval '90 seconds';
 if candidate is null then return null; end if;
 insert into school_private.family_retries as r(user_id,reserved_until)
 values(candidate,now()+interval '90 seconds')
 on conflict(user_id) do update set reserved_until=excluded.reserved_until
 where r.reserved_until<now();
 if not found then return null; end if;
 return candidate;
end $$;
revoke all on function school_private.claim_pending_family(text,integer) from public,anon,authenticated;
grant usage on schema school_private to service_role;
grant execute on function school_private.claim_pending_family(text,integer) to service_role;
create function public.school_claim_pending_family(mobile text,expected integer)
returns uuid language sql security invoker set search_path='' as $$
 select school_private.claim_pending_family(mobile,expected)
$$;
revoke all on function public.school_claim_pending_family(text,integer) from public,anon,authenticated;
grant execute on function public.school_claim_pending_family(text,integer) to service_role;
notify pgrst, 'reload schema';
