-- Run after the original core, team permissions and invitation migrations.
create schema if not exists hub_private;
revoke all on schema hub_private from public;
grant usage on schema hub_private to authenticated;

create function hub_private.verified_email() returns text language sql stable security definer set search_path = '' as $$
  select lower(email) from auth.users where id = auth.uid() and email_confirmed_at is not null
$$;

create function hub_private.is_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(hub_private.verified_email() = 'chirag@shikshaguide.in' and exists (
    select 1 from public.team_members where user_id = auth.uid() and role = 'super_admin' and active
  ), false)
$$;

-- Existing RLS policies recognize this role, so enforce its identity in the table itself.
create function hub_private.guard_owner() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.role = 'super_admin' and not exists (
    select 1 from auth.users where id = new.user_id and lower(email) = 'chirag@shikshaguide.in'
      and email_confirmed_at is not null
  ) then raise exception 'A confirmed owner email is required' using errcode = '42501'; end if;
  return new;
end
$$;
create trigger guard_owner before insert or update on public.team_members
  for each row execute function hub_private.guard_owner();

-- An active team role is bound to the email that accepted it.
alter table public.team_members add column login_email text;
update public.team_members t set login_email = lower(u.email) from auth.users u where u.id = t.user_id;
create function hub_private.disable_changed_team_email() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if lower(old.email) is distinct from lower(new.email) then
    delete from public.team_members where user_id = new.id and role = 'super_admin';
    update public.team_members set active = false where user_id = new.id and role <> 'super_admin';
  end if;
  return new;
end
$$;
create trigger hub_team_email_changed after update of email on auth.users
  for each row execute function hub_private.disable_changed_team_email();

alter table public.staff_invitations
  add column expires_at timestamptz not null default (now() + interval '7 days'),
  add column accepted_by uuid references auth.users(id) on delete set null;
create unique index hub_unique_open_invitation on public.staff_invitations (lower(email))
  where status in ('pending', 'sent');
revoke insert, update on public.staff_invitations from authenticated;
drop policy owner_invites_insert on public.staff_invitations;
drop policy owner_invites_update on public.staff_invitations;
create policy owner_team_directory on public.team_members for select to authenticated
  using ((select hub_private.is_owner()));

create function hub_private.create_invitation(p_email text, p_role text, p_name text, p_designation text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  if v_email is null or length(v_email) > 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     or v_email = 'chirag@shikshaguide.in' or p_role is null or p_role not in ('staff', 'researcher')
     or p_name is null or length(trim(p_name)) not between 1 and 150 or length(p_designation) > 150
  then raise exception 'Enter valid invitation details' using errcode = '22023'; end if;
  if exists (select 1 from public.team_members where login_email = v_email and active)
  then raise exception 'This address already has team access' using errcode = '22023'; end if;
  update public.staff_invitations set status = 'revoked'
    where lower(email) = v_email and status in ('pending', 'sent') and expires_at <= now();
  insert into public.staff_invitations(email, role, display_name, designation, created_by)
    values (v_email, p_role, trim(p_name), nullif(trim(p_designation), ''), auth.uid())
    returning id into v_id;
  return v_id;
end
$$;

create function hub_private.claim_access(p_invite uuid) returns text language plpgsql security definer set search_path = '' as $$
declare
  v_email text := hub_private.verified_email();
  v_user uuid := auth.uid();
  v_invite public.staff_invitations;
begin
  if v_email is null then raise exception 'Verify your email first' using errcode = '42501'; end if;
  if v_email = 'chirag@shikshaguide.in' then
    insert into public.team_members(user_id, role, active, display_name, login_email)
      values (v_user, 'super_admin', true, 'Chirag Doshi', v_email)
      on conflict (user_id) do update set role = 'super_admin', active = true, login_email = excluded.login_email;
    return 'super_admin';
  end if;
  if p_invite is not null then
    select * into v_invite from public.staff_invitations where id = p_invite and lower(email) = v_email for update;
    if not found or (
      not (v_invite.status in ('pending', 'sent') and v_invite.expires_at > now())
      and not (v_invite.status = 'accepted' and v_invite.accepted_by is not distinct from v_user)
    ) then raise exception 'This invitation is unavailable for your email' using errcode = '42501'; end if;
    if v_invite.status in ('pending', 'sent') then
      insert into public.team_members(user_id, role, active, display_name, designation, login_email)
        values (v_user, v_invite.role, true, v_invite.display_name, v_invite.designation, v_email)
        on conflict (user_id) do update set role = excluded.role, active = true,
          display_name = excluded.display_name, designation = excluded.designation, login_email = excluded.login_email;
      update public.staff_invitations set status = 'accepted', accepted_by = v_user where id = p_invite;
    end if;
  end if;
  return coalesce((select role from public.team_members where user_id = v_user and active and login_email = v_email), 'visitor');
end
$$;

create function hub_private.revoke_invitation(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare v_member uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  update public.staff_invitations set status = 'revoked' where id = p_id and status <> 'revoked'
    returning accepted_by into v_member;
  if v_member is not null then
    update public.team_members set active = false where user_id = v_member and role <> 'super_admin'
      and not exists (select 1 from public.staff_invitations i where i.accepted_by = v_member
        and i.status = 'accepted');
  end if;
end
$$;

revoke all on all functions in schema hub_private from public, anon, authenticated;
grant execute on function hub_private.is_owner(), hub_private.create_invitation(text,text,text,text),
  hub_private.claim_access(uuid), hub_private.revoke_invitation(uuid) to authenticated;

create function public.hub_create_invitation(p_email text, p_role text, p_name text, p_designation text)
returns uuid language sql set search_path = '' as $$
  select hub_private.create_invitation(p_email, p_role, p_name, p_designation)
$$;
create function public.hub_claim_access(p_invite uuid default null)
returns text language sql set search_path = '' as $$ select hub_private.claim_access(p_invite) $$;
create function public.hub_revoke_invitation(p_id uuid)
returns void language sql set search_path = '' as $$ select hub_private.revoke_invitation(p_id) $$;

alter table public.enquiries add column submitted_by uuid references auth.users(id) on delete set null;
create index hub_enquiry_submitter on public.enquiries(submitted_by, created_at);
create function hub_private.submit_enquiry(p_name text, p_country text, p_purpose text, p_message text, p_consent boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_email text := hub_private.verified_email(); v_id uuid;
begin
  if v_email is null then raise exception 'Verify your email first' using errcode = '42501'; end if;
  if p_consent is distinct from true or length(trim(coalesce(p_name, ''))) not between 1 and 150
     or length(coalesce(p_message, '')) > 3000 or length(coalesce(p_purpose, '')) > 100
  then raise exception 'Check enquiry details and consent' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 1440));
  if (select count(*) from public.enquiries where submitted_by = auth.uid() and created_at > now() - interval '1 hour') >= 5
  then raise exception 'Please wait before submitting another enquiry' using errcode = '22023'; end if;
  insert into public.enquiries(name, email, country_code, purpose, message, consent, submitted_by)
    values (trim(p_name), v_email, nullif(p_country, ''), nullif(trim(p_purpose), ''), nullif(trim(p_message), ''), true, auth.uid())
    returning id into v_id;
  return v_id;
end
$$;
revoke all on function hub_private.submit_enquiry(text,text,text,text,boolean) from public, anon, authenticated;
grant execute on function hub_private.submit_enquiry(text,text,text,text,boolean) to authenticated;
create function public.hub_submit_enquiry(p_name text, p_country text, p_purpose text, p_message text, p_consent boolean)
returns uuid language sql set search_path = '' as $$
  select hub_private.submit_enquiry(p_name, p_country, p_purpose, p_message, p_consent)
$$;

create unique index hub_case_per_enquiry on public.visa_cases(enquiry_id) where enquiry_id is not null;
create function public.hub_open_case(p_enquiry uuid) returns uuid language plpgsql set search_path = '' as $$
declare v_enquiry public.enquiries; v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  select * into strict v_enquiry from public.enquiries where id = p_enquiry for update;
  select id into v_id from public.visa_cases where enquiry_id = p_enquiry;
  if not found then
    insert into public.visa_cases(enquiry_id, client_id, assigned_to)
      values (p_enquiry, v_enquiry.submitted_by, v_enquiry.assigned_to) returning id into v_id;
  end if;
  update public.enquiries set status = 'converted' where id = p_enquiry;
  return v_id;
end
$$;
alter table public.enquiries add constraint hub_enquiry_status check (status in ('new','contacted','converted','closed'));
alter table public.visa_cases add constraint hub_case_stage check (stage in ('assessment','documents','submitted','decision','closed'));
create policy hub_staff_case_update on public.visa_cases for update to authenticated
  using (exists (select 1 from public.team_members m where m.user_id = (select auth.uid())
    and m.active and m.role = 'staff' and assigned_to = m.user_id))
  with check (exists (select 1 from public.team_members m where m.user_id = (select auth.uid())
    and m.active and m.role = 'staff' and assigned_to = m.user_id));
-- Staff may change the stage but cannot change the case client, enquiry or assignee.
create function hub_private.guard_case_assignment() returns trigger language plpgsql set search_path = '' as $$
begin
  if not hub_private.is_owner() and row(new.id, new.client_id, new.enquiry_id, new.assigned_to, new.created_at)
      is distinct from row(old.id, old.client_id, old.enquiry_id, old.assigned_to, old.created_at)
  then raise exception 'Owner access required for case assignment' using errcode = '42501'; end if;
  return new;
end
$$;
create trigger hub_case_assignment before update on public.visa_cases
  for each row execute function hub_private.guard_case_assignment();

alter table public.knowledge add column checked_on date, add column drafted_by uuid references auth.users(id) on delete set null;
alter table public.knowledge alter column drafted_by set default auth.uid();
drop policy knowledge_draft_insert on public.knowledge;
create policy knowledge_draft_insert on public.knowledge for insert to authenticated
  with check (status in ('draft', 'review') and reviewed_by is null and verified_at is null
    and drafted_by = (select auth.uid()) and checked_on between current_date - 30 and current_date
    and nationality = 'IN' and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())
      and m.active and m.role in ('super_admin','researcher')));
drop policy published_read on public.knowledge;
create policy published_read on public.knowledge for select to anon, authenticated using (
  status = 'published' and checked_on >= current_date - 90 and verified_at >= now() - interval '90 days'
);
drop policy knowledge_admin_update on public.knowledge;
revoke update on public.knowledge from authenticated;
create function hub_private.review_knowledge(p_id uuid, p_publish boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  if p_publish is null then raise exception 'Select a review decision' using errcode = '22023'; end if;
  update public.knowledge
    set status = case when p_publish then 'published' else 'rejected' end,
      reviewed_by = auth.uid(), verified_at = case when p_publish then now() else null end
    where id = p_id and (status = 'review' or (not p_publish and status = 'published'))
      and (not p_publish or checked_on between current_date - 30 and current_date)
      and source_url ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}([/?#]|$)';
  if not found then raise exception 'This draft is unavailable or its source check has expired' using errcode = '22023'; end if;
end
$$;
revoke all on function hub_private.review_knowledge(uuid,boolean) from public, anon, authenticated;
grant execute on function hub_private.review_knowledge(uuid,boolean) to authenticated;
create function public.hub_review_knowledge(p_id uuid, p_publish boolean) returns void
language sql set search_path = '' as $$ select hub_private.review_knowledge(p_id, p_publish) $$;

revoke all on function public.hub_create_invitation(text,text,text,text), public.hub_claim_access(uuid),
  public.hub_revoke_invitation(uuid), public.hub_submit_enquiry(text,text,text,text,boolean),
  public.hub_open_case(uuid), public.hub_review_knowledge(uuid,boolean) from public, anon, authenticated;
grant execute on function public.hub_create_invitation(text,text,text,text), public.hub_claim_access(uuid),
  public.hub_revoke_invitation(uuid), public.hub_submit_enquiry(text,text,text,text,boolean),
  public.hub_open_case(uuid), public.hub_review_knowledge(uuid,boolean) to authenticated;

-- Publish only public fields, including for authenticated visitors.
revoke select on public.knowledge from anon, authenticated;
grant select (id,country_code,nationality,purpose,module,title,content,source_url,status,verified_at,checked_on)
  on public.knowledge to anon, authenticated;
revoke update on public.enquiries from authenticated;
grant update (status,assigned_to) on public.enquiries to authenticated;

insert into public.destinations(code, name, region) values
  ('AX','Åland Islands','Europe'), ('CC','Cocos (Keeling) Islands','Oceania'),
  ('CX','Christmas Island','Oceania'), ('IO','British Indian Ocean Territory','Asia')
on conflict (code) do nothing;

alter table public.knowledge add constraint hub_guidance_lengths check (
  length(trim(title)) between 1 and 160 and length(trim(content)) between 1 and 8000 and length(source_url) <= 2048
);
alter table public.research_jobs add constraint hub_research_status check (status in ('queued','researching','ready','closed'));
