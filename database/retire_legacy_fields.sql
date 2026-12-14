-- Apply only after the deployed catalogue no longer requests the obsolete columns.
do $$begin
 if exists (select 1 from public.hub_case_quotes where consultancy<>0) or
    exists (select 1 from public.hub_services where consulting_fee is not null or government_fee_note is not null or third_party_fee_note is not null)
 then raise exception 'Review historical records before retirement'; end if;
end$$;
alter table public.hub_services drop column consulting_fee, drop column government_fee_note, drop column third_party_fee_note;
alter table public.hub_case_quotes drop column consultancy, add constraint quote_external_amount check(government+third_party>0);
CREATE OR REPLACE FUNCTION hub_private.billing_invoice(p_quote uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_quote public.hub_case_quotes; v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  select * into v_quote from public.hub_case_quotes where id=p_quote for update;
  if not found or v_quote.state='void' then raise exception 'Quote unavailable' using errcode='22023'; end if;
  select id into v_id from public.hub_case_invoices where quote_id=p_quote;
  if found then return v_id; end if;
  insert into public.hub_case_invoices(quote_id,total)
    values(p_quote,v_quote.government+v_quote.third_party) returning id into v_id;
  update public.hub_case_quotes set state='invoiced' where id=p_quote;
  return v_id;
end
$function$
;
notify pgrst,'reload schema';
