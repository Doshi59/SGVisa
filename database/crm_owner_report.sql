create function public.hub_owner_operations_report(p_from timestamptz,p_until timestamptz) returns jsonb
language plpgsql stable set search_path = '' as $$
declare v_cases jsonb; v_outstanding numeric; v_received numeric; v_upcoming bigint; v_overdue bigint; v_review bigint;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  if p_from is null or p_until is null or p_from>=p_until then
    raise exception 'Choose a valid reporting period' using errcode='22023';
  end if;
  select coalesce(jsonb_object_agg(stage,total),'{}'::jsonb) into v_cases
    from (select stage,count(*) total from public.visa_cases group by stage) x;
  select coalesce((select sum(total) from public.hub_case_invoices),0)
    - coalesce((select sum(amount) from public.hub_invoice_receipts),0) into v_outstanding;
  select coalesce(sum(amount),0) into v_received from public.hub_invoice_receipts
    where recorded_on>=(p_from at time zone 'Asia/Kolkata')::date
      and recorded_on<(p_until at time zone 'Asia/Kolkata')::date;
  select count(*) into v_upcoming from public.hub_case_appointments where state='scheduled' and starts_at>=now()
    and starts_at<now()+interval '7 days';
  select count(*) into v_overdue from public.hub_case_tasks where completed_at is null
    and due_on<(now() at time zone 'Asia/Kolkata')::date;
  select count(*) into v_review from public.knowledge where status='review';
  return jsonb_build_object('cases',v_cases,'outstanding',v_outstanding,'received',v_received,
    'upcoming',v_upcoming,'overdue',v_overdue,'review',v_review);
end
$$;
revoke all on function public.hub_owner_operations_report(timestamptz,timestamptz) from public,anon,authenticated;
grant execute on function public.hub_owner_operations_report(timestamptz,timestamptz) to authenticated;
