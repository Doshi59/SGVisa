-- After visa_review_controls. Future handovers only. No customer data backfill.
begin;
-- Reject a partial migration if legacy links need owner reconciliation first.
do $$begin
  if exists(select from public.enquiries e left join public.visa_cases c on c.enquiry_id=e.id
    where (e.status='converted') <> (c.id is not null)
      or (c.id is not null and e.assigned_to is distinct from c.assigned_to))
  then raise exception 'Reconcile linked enquiry status and assignment before enabling handovers'; end if;
end$$;

-- Clients receive only the three fields used by the tracker. Staff keep assigned-case RLS.
drop policy own_cases on public.visa_cases;
create function public.hub_client_cases() returns table(id uuid,stage text,created_at timestamptz)
language sql stable security definer set search_path='' as $$
  select c.id,c.stage,c.created_at from public.visa_cases c join auth.users u on c.client_id=u.id
    where u.id=auth.uid() and u.email_confirmed_at is not null and u.deleted_at is null
    order by c.created_at desc,c.id limit 100
$$;
revoke all on function public.hub_client_cases() from public,anon,authenticated;
grant execute on function public.hub_client_cases() to authenticated;

create function hub_private.check_handover() returns trigger
language plpgsql security definer set search_path='' as $$
declare linked public.visa_cases;
begin
  if new.assigned_to is not null and (tg_op='INSERT' or new.assigned_to is distinct from old.assigned_to) then
    if not hub_private.is_owner() then raise insufficient_privilege; end if;
    perform 1 from public.team_members where user_id=new.assigned_to and role='staff' and active for share;
    if not found then raise exception 'Choose active staff or leave unassigned' using errcode='22023'; end if;
  end if;
  if tg_table_name='visa_cases' then
    if tg_op='UPDATE' and old.enquiry_id is distinct from new.enquiry_id then
      raise exception 'A case must keep its original enquiry' using errcode='22023';
    end if;
    if tg_op='INSERT' and new.enquiry_id is not null and exists(
      select from public.enquiries where id=new.enquiry_id and status='closed')
    then raise exception 'Reopen the enquiry before conversion' using errcode='22023'; end if;
  else
    select * into linked from public.visa_cases where enquiry_id=new.id;
    if (new.status='converted') <> (linked.id is not null)
      or (linked.id is not null and new.assigned_to is distinct from linked.assigned_to)
    then raise exception 'Manage converted enquiries through their case' using errcode='22023'; end if;
  end if;
  return new;
end$$;
revoke all on function hub_private.check_handover() from public,anon,authenticated;
create trigger validate_case_handover before insert or update of assigned_to,enquiry_id on public.visa_cases
  for each row execute function hub_private.check_handover();
create trigger validate_enquiry_handover before update of assigned_to,status on public.enquiries
  for each row execute function hub_private.check_handover();

-- Keep the existing activity stream and distinguish historical entries with no recorded details.
alter table public.hub_case_activity add column previous_staff uuid, add column next_staff uuid;
create or replace function hub_private.crm_record_activity() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.hub_case_activity(case_id,action,to_stage,actor_id,next_staff)
      values(new.id,'opened',new.stage,auth.uid(),new.assigned_to);
  else
    if old.stage is distinct from new.stage then
      insert into public.hub_case_activity(case_id,action,from_stage,to_stage,actor_id)
        values(new.id,'stage',old.stage,new.stage,auth.uid());
    end if;
    if old.assigned_to is distinct from new.assigned_to then
      insert into public.hub_case_activity(case_id,action,actor_id,previous_staff,next_staff)
        values(new.id,'assignment',auth.uid(),old.assigned_to,new.assigned_to);
    end if;
  end if;
  if new.enquiry_id is not null and (tg_op='INSERT' or old.assigned_to is distinct from new.assigned_to) then
    update public.enquiries set assigned_to=new.assigned_to,status='converted' where id=new.enquiry_id;
  end if;
  return new;
end$$;

-- Acknowledging a reminder never completes a task. Each viewer has a separate India-day receipt.
create table public.hub_reminder_reads (
  task_id uuid not null references public.hub_case_tasks(id) on delete cascade,
  viewer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  read_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  read_at timestamptz not null default now(),
  primary key(viewer_id,read_on,task_id)
);
alter table public.hub_reminder_reads enable row level security;
revoke all on public.hub_reminder_reads from public,anon,authenticated;
grant select,insert(task_id) on public.hub_reminder_reads to authenticated;
create policy read_own_reminders on public.hub_reminder_reads for select to authenticated
  using(viewer_id=(select auth.uid()) and exists(select from public.hub_case_tasks t where t.id=task_id));
create policy mark_due_reminders on public.hub_reminder_reads for insert to authenticated
  with check(viewer_id=(select auth.uid()) and exists(
    select from public.hub_case_tasks t where t.id=task_id and t.completed_at is null and t.due_on<=read_on));

create function public.hub_followup_inbox() returns jsonb language sql stable set search_path='' as $$
  with pending as (
    select t.id,t.case_id,t.title,t.due_on,t.due_on<(now() at time zone 'Asia/Kolkata')::date as overdue
    from public.hub_case_tasks t where t.completed_at is null and t.due_on<=(now() at time zone 'Asia/Kolkata')::date
    and not exists(select from public.hub_reminder_reads r where r.task_id=t.id
      and r.viewer_id=auth.uid() and r.read_on=(now() at time zone 'Asia/Kolkata')::date)
  )
  select jsonb_build_object('total',(select count(*) from pending),'items',
    coalesce((select jsonb_agg(p order by due_on,id) from (select * from pending order by due_on,id limit 20) p),'[]'::jsonb))
$$;
create function public.hub_read_reminder(p_task uuid) returns void language sql set search_path='' as $$
  insert into public.hub_reminder_reads(task_id) values(p_task) on conflict do nothing
$$;
revoke all on function public.hub_followup_inbox(),public.hub_read_reminder(uuid) from public,anon,authenticated;
grant execute on function public.hub_followup_inbox(),public.hub_read_reminder(uuid) to authenticated;
commit;
