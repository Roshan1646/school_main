-- The admin document holds approvals only. Codes are issued individually on request.
create table school_private.activation_codes (
 id uuid primary key, invitation jsonb not null, code text not null unique, expires_at timestamptz not null,
 lease_id uuid, reserved_until timestamptz
);
alter table school_private.activation_codes enable row level security;
revoke all on school_private.activation_codes from public,anon,authenticated,service_role;

create function school_private.valid_invitation(d jsonb, i jsonb)
returns boolean language sql immutable set search_path='' as $$
 select i->>'login' ~ '^[6-9][0-9]{9}$' and jsonb_array_length(i->'children')>0
 and not exists(select 1 from jsonb_array_elements_text(i->'children') child
   where not exists(select 1 from jsonb_array_elements(d->'students') s where s->>'id'=child and s->>'grade' ~ '^[1-8]$')
   or not exists(select 1 from jsonb_array_elements(d->'contacts') c where c->>'studentId'=child and c->>'phone'=i->>'login'))
 and not exists(select 1 from jsonb_array_elements(d->'guardians') g where g->>'login'=i->>'login'
   or exists(select 1 from jsonb_array_elements_text(i->'children') child where (g->'children') ? child))
$$;
revoke all on function school_private.valid_invitation(jsonb,jsonb) from public,anon,authenticated;

create function school_private.prune_invitations() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.doc?'invitations' and jsonb_typeof(new.doc->'invitations') is distinct from 'array' then raise check_violation; end if;
 if new.doc?'invitations' then
  new.doc:=jsonb_set(new.doc,'{invitations}',coalesce(
    (select jsonb_agg(i) from jsonb_array_elements(new.doc->'invitations') i
     where school_private.valid_invitation(new.doc,i)),'[]'::jsonb));
  delete from school_private.activation_codes ac where not exists (
   select 1 from jsonb_array_elements(new.doc->'invitations') i where i=ac.invitation);
 end if;
 return new;
end $$;
revoke all on function school_private.prune_invitations() from public,anon,authenticated;
create trigger maintain_school_invitations before update of doc on school_private.workspace
for each row execute function school_private.prune_invitations();

create function school_private.activation_code(ticket uuid) returns text
language plpgsql security definer set search_path='' as $$
declare i jsonb; k text;
begin
 if not exists(select 1 from school_private.members where uid=auth.uid() and role='admin') then raise insufficient_privilege;end if;
 select item into strict i from school_private.workspace w cross join jsonb_array_elements(doc->'invitations') item
 where w.id is true and item->>'id'=ticket::text and school_private.valid_invitation(w.doc,item) for update of w;
 select code into k from school_private.activation_codes where id=ticket and invitation=i and expires_at>now();
 if k is null then
  k:=left(replace(gen_random_uuid()::text,'-',''),12)||right(gen_random_uuid()::text,4);
  insert into school_private.activation_codes(id,invitation,code,expires_at) values(ticket,i,k,now()+interval '7 days')
  on conflict(id) do update set code=excluded.code,invitation=i,expires_at=excluded.expires_at,lease_id=null,reserved_until=null;
 end if;
 return k;
end $$;

create function school_private.begin_activation(mobile text,activation_code text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare item school_private.activation_codes%rowtype; existing uuid; new_lease uuid:=gen_random_uuid();
begin
 if mobile !~ '^[6-9][0-9]{9}$' or activation_code !~ '^[0-9a-f]{16}$' then return null;end if;
 select a.* into item from school_private.activation_codes a join school_private.workspace w on w.id is true
 where a.code=activation_code and a.invitation->>'login'=mobile and a.expires_at>now()
 and (a.reserved_until is null or a.reserved_until<now())
 and (w.doc->'invitations') @> jsonb_build_array(a.invitation) and school_private.valid_invitation(w.doc,a.invitation)
 for update of a;
 if not found then return null; end if;
 select u.id into existing from auth.users u where u.email=mobile||'@school.invalid';
 if existing is not null and not exists (
   select 1 from auth.users u where u.id=existing and u.raw_app_meta_data->>'school_invite'=item.id::text
   and u.last_sign_in_at is null and u.deleted_at is null and u.banned_until is null
   and not exists(select 1 from school_private.members where uid=existing)
   and not exists(select 1 from auth.sessions where user_id=existing)
   and not exists(select 1 from school_private.workspace w cross join jsonb_array_elements(w.doc->'guardians') g where g->>'id'=existing::text)
 ) then return null;end if;
 update school_private.activation_codes set lease_id=new_lease,reserved_until=now()+interval '90 seconds' where id=item.id;
 return jsonb_build_object('ticket',item.id,'lease',new_lease,'recover',existing);
end $$;

create function school_private.finish_activation(ticket uuid,lease uuid,account uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare d jsonb; i jsonb; v int;
begin
 select doc,revision into strict d,v from school_private.workspace where id is true for update;
 select invitation into i from school_private.activation_codes where id=ticket and lease_id=lease and reserved_until>now()
 and expires_at>now() for update;
 if not found or not ((d->'invitations') @> jsonb_build_array(i)) or not school_private.valid_invitation(d,i) then return false;end if;
 if not exists(select 1 from auth.users u where u.id=account and u.email=(i->>'login')||'@school.invalid'
   and u.raw_app_meta_data->>'school_invite'=ticket::text and u.email_confirmed_at is not null
   and u.deleted_at is null and u.banned_until is null)
   or exists(select 1 from school_private.members where uid=account)
   or exists(select 1 from jsonb_array_elements(d->'guardians') g where g->>'id'=account::text) then return false;end if;
 -- The workspace trigger removes the fulfilled invitation and code in the same transaction.
 update school_private.workspace set revision=v+1,doc=jsonb_set(d,'{guardians}',
  (d->'guardians')||jsonb_build_array(jsonb_set(i,'{id}',to_jsonb(account::text))))
 where id is true and revision=v;
 if not found then raise serialization_failure;end if;
 insert into school_private.audit(revision,actor,result_count) values(v+1,account,jsonb_array_length(d->'results'));
 return true;
end $$;

create function public.school_activation_code(ticket uuid) returns text language sql security invoker set search_path='' as
 $$select school_private.activation_code(ticket)$$;
create function public.school_begin_activation(mobile text,activation_code text) returns jsonb language sql security invoker set search_path='' as
 $$select school_private.begin_activation(mobile,activation_code)$$;
create function public.school_finish_activation(ticket uuid,lease uuid,account uuid) returns boolean language sql security invoker set search_path='' as
 $$select school_private.finish_activation(ticket,lease,account)$$;
revoke all on function school_private.activation_code(uuid),public.school_activation_code(uuid),
 school_private.begin_activation(text,text),public.school_begin_activation(text,text),
 school_private.finish_activation(uuid,uuid,uuid),public.school_finish_activation(uuid,uuid,uuid)
 from public,anon,authenticated,service_role;
grant usage on schema school_private to authenticated,service_role;
grant execute on function school_private.activation_code(uuid),public.school_activation_code(uuid) to authenticated;
grant execute on function school_private.begin_activation(text,text),public.school_begin_activation(text,text),
 school_private.finish_activation(uuid,uuid,uuid),public.school_finish_activation(uuid,uuid,uuid) to service_role;
notify pgrst,'reload schema';
