-- Run in the project's SQL editor after creating and verifying the administrator.
-- Replace the placeholder with the verified Auth user UUID.
insert into school_private.members(uid,role)
select id,'admin' from auth.users
where id='REPLACE_WITH_VERIFIED_ADMIN_UUID'::uuid
and email_confirmed_at is not null returning uid;
-- Confirm that exactly one row was returned.
