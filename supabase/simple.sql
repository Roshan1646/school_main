create or replace function public.school_login_slips(tickets uuid[]) returns jsonb
language sql security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('ticket',t,'code',school_private.activation_code(t))),'[]')
 from (select distinct unnest(tickets) t limit 500) q
$$;
revoke all on function public.school_login_slips(uuid[]) from public,anon;
grant execute on function public.school_login_slips(uuid[]) to authenticated;

create or replace function school_private.admin_lookup(mobile text) returns text
language sql stable security definer set search_path='' as $$
 select (select u.email from school_private.workspace w
 join school_private.members m on m.role='admin'
 join auth.users u on u.id=m.uid
 where w.id is true and mobile ~ '^[6-9][0-9]{9}$' and w.doc->>'adminMobile'=mobile)
$$;
create or replace function public.school_admin_email(mobile text) returns text
language sql stable security invoker set search_path='' as $$
 select school_private.admin_lookup(mobile)
$$;
revoke all on function school_private.admin_lookup(text),public.school_admin_email(text) from public,anon,authenticated;
grant execute on function school_private.admin_lookup(text),public.school_admin_email(text) to service_role;
