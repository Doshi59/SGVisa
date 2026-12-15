-- Run on an isolated copy after visa_review_controls and before crm_handover.
-- Counts only. Review mismatches before any migration attempt.
begin read only;
select
  count(*) filter (where (e.status='converted') <> (c.id is not null)) as conversion_mismatch,
  count(*) filter (where c.id is not null and e.assigned_to is distinct from c.assigned_to) as assignment_mismatch,
  count(*) filter (where e.assigned_to is not null and m.user_id is null) as inactive_or_invalid_enquiry_assignments
from public.enquiries e left join public.visa_cases c on c.enquiry_id=e.id
left join public.team_members m on m.user_id=e.assigned_to and m.active and m.role='staff';
select count(*) as cases_needing_reassignment from public.visa_cases c
 where c.assigned_to is not null and not exists(select 1 from public.team_members t
    where t.user_id=c.assigned_to and t.active and t.role='staff');
select count(*) as private_case_buckets from storage.buckets where id='visa-case-files' and not public;
rollback;
