-- Apply once after install.sql. Include archived records to reserve identifiers.
create function school_private.roster_valid(d jsonb) returns boolean
language sql immutable security invoker set search_path='' as $$
 with people as (
   select x from jsonb_array_elements(d->'students') x
   union all select x->'student' from jsonb_array_elements(d->'archived') x
 ), ids as (
   select x->>'id' as uid, nullif(upper(trim(coalesce(x->>'admission',x->>'id'))),'') as admission,
          nullif(trim(x->>'emis'),'') as emis from people
 )
 select count(*)=count(distinct uid)
    and count(admission)=count(distinct admission)
    and count(emis)=count(distinct emis)
    and count(*) filter(where (admission is null and emis is null) or emis !~ '^[0-9]+$')=0
 from ids
$$;
revoke all on function school_private.roster_valid(jsonb) from public,anon,authenticated;
alter table school_private.workspace add constraint unique_roster_ids check (school_private.roster_valid(doc));
update school_private.workspace
set doc=jsonb_set(doc,'{school,grades}','["LKG","UKG","1","2","3","4","5","6","7","8"]'), revision=revision+1
where doc#>'{school,grades}'='["1","2","3","4","5","6","7","8"]'::jsonb;
