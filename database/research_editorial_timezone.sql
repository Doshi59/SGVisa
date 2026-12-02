-- Use the editorial timezone for dates when a source was checked.
drop policy knowledge_draft_insert on public.knowledge;
create policy knowledge_draft_insert on public.knowledge for insert to authenticated
  with check (status in ('draft', 'review') and reviewed_by is null and verified_at is null
    and drafted_by = (select auth.uid()) and checked_on between (timezone('Asia/Kolkata', now())::date) - 30 and (timezone('Asia/Kolkata', now())::date)
    and nationality = 'IN' and exists (select 1 from public.team_members m where m.user_id = (select auth.uid())
      and m.active and m.role in ('super_admin','researcher')));
drop policy published_read on public.knowledge;
create policy published_read on public.knowledge for select to anon, authenticated using (
  status = 'published' and checked_on >= (timezone('Asia/Kolkata', now())::date) - 90 and verified_at >= now() - interval '90 days'
);
create or replace function hub_private.review_knowledge(p_id uuid, p_publish boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode = '42501'; end if;
  if p_publish is null then raise exception 'Select a review decision' using errcode = '22023'; end if;
  update public.knowledge
    set status = case when p_publish then 'published' else 'rejected' end,
      reviewed_by = auth.uid(), verified_at = case when p_publish then now() else null end
    where id = p_id and (status = 'review' or (not p_publish and status = 'published'))
      and (not p_publish or checked_on between (timezone('Asia/Kolkata', now())::date) - 30 and (timezone('Asia/Kolkata', now())::date))
      and source_url ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}([/?#]|$)';
  if not found then raise exception 'This draft is unavailable or its source check has expired' using errcode = '22023'; end if;
end
$$;
