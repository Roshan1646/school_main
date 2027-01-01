-- Runs before maintain_school_invitations. Preserve an issued slip only for a strict
-- reduction of the same family. Changing the phone or adding a child invalidates it.
create or replace function school_private.keep_sibling_slip() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update school_private.activation_codes ac set invitation=i
 from jsonb_array_elements(new.doc->'invitations') i
 where i->>'id'=ac.id::text and ac.invitation<>i
 and ac.invitation-'children'=i-'children'
 and (ac.invitation->'children') @> (i->'children')
 and jsonb_array_length(i->'children')<jsonb_array_length(ac.invitation->'children')
 and school_private.valid_invitation(new.doc,i);
 return new;
end $$;
revoke all on function school_private.keep_sibling_slip() from public,anon,authenticated;
create trigger keep_sibling_slip before update of doc on school_private.workspace
for each row execute function school_private.keep_sibling_slip();

-- Live mapping for every Class 1–8 student, including students awaiting a phone.
-- A phone match is a proposed contact, never an Auth identity by itself.
create or replace view school_private.family_links with (security_invoker=true) as
select s->>'id' student_id, nullif(c->>'phone','') mobile,
 case when exists(select from jsonb_array_elements(w.doc->'guardians') g where g->'children' ? (s->>'id')) then 'active'
 when exists(select from jsonb_array_elements(w.doc->'invitations') i where i->'children' ? (s->>'id') and i->>'login'=c->>'phone') then 'slip'
 when c->>'revoked'='true' then 'revoked'
 when coalesce(c->>'phone','') !~ '^[6-9][0-9]{9}$' then 'missing'
 else 'held' end status
from school_private.workspace w cross join lateral jsonb_array_elements(w.doc->'students') s
left join lateral jsonb_array_elements(w.doc->'contacts') c on c->>'studentId'=s->>'id'
where s->>'grade' ~ '^[1-8]$';
revoke all on school_private.family_links from public,anon,authenticated;
