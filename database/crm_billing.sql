-- Case billing. Amounts are integer paise, and checkout/payment-provider operations are separate.
create table public.hub_case_quotes (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.visa_cases(id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 160),
  consultancy bigint not null check (consultancy between 0 and 100000000000),
  government bigint not null check (government between 0 and 100000000000),
  third_party bigint not null check (third_party between 0 and 100000000000),
  state text not null default 'draft' check (state in ('draft','invoiced','void')),
  created_at timestamptz not null default now(),
  check (consultancy + government + third_party > 0)
);
create index hub_case_quotes_case on public.hub_case_quotes(case_id,created_at desc);
create table public.hub_case_invoices (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references public.hub_case_quotes(id) on delete restrict,
  invoice_number bigint generated always as identity unique,
  total bigint not null check (total > 0),
  issued_at timestamptz not null default now()
);
create table public.hub_invoice_receipts (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.hub_case_invoices(id) on delete restrict,
  amount bigint not null check (amount <> 0 and amount between -300000000000 and 300000000000),
  reference text not null check (length(btrim(reference)) between 1 and 100),
  recorded_on date not null,
  recorded_at timestamptz not null default now(),
  unique(invoice_id,reference)
);

alter table public.hub_case_quotes enable row level security;
alter table public.hub_case_invoices enable row level security;
alter table public.hub_invoice_receipts enable row level security;
revoke all on public.hub_case_quotes,public.hub_case_invoices,public.hub_invoice_receipts from public,anon,authenticated;
grant select on public.hub_case_quotes,public.hub_case_invoices,public.hub_invoice_receipts to authenticated;
grant insert (case_id,title,consultancy,government,third_party) on public.hub_case_quotes to authenticated;
create policy hub_quotes_read on public.hub_case_quotes for select to authenticated using ((select hub_private.is_owner()));
create policy hub_quotes_create on public.hub_case_quotes for insert to authenticated with check ((select hub_private.is_owner()));
create policy hub_invoices_read on public.hub_case_invoices for select to authenticated using ((select hub_private.is_owner()));
create policy hub_receipts_read on public.hub_invoice_receipts for select to authenticated using ((select hub_private.is_owner()));

create function hub_private.billing_invoice(p_quote uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_quote public.hub_case_quotes; v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  select * into v_quote from public.hub_case_quotes where id=p_quote for update;
  if not found or v_quote.state='void' then raise exception 'Quote unavailable' using errcode='22023'; end if;
  select id into v_id from public.hub_case_invoices where quote_id=p_quote;
  if found then return v_id; end if;
  insert into public.hub_case_invoices(quote_id,total)
    values(p_quote,v_quote.consultancy+v_quote.government+v_quote.third_party) returning id into v_id;
  update public.hub_case_quotes set state='invoiced' where id=p_quote;
  return v_id;
end
$$;
create function hub_private.billing_receipt(p_invoice uuid,p_amount bigint,p_reference text,p_on date) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_invoice public.hub_case_invoices; v_existing public.hub_invoice_receipts; v_money bigint; v_id uuid;
begin
  if not hub_private.is_owner() then raise exception 'Owner access required' using errcode='42501'; end if;
  if p_amount is null or p_amount=0 or p_amount not between -300000000000 and 300000000000 or
     length(btrim(coalesce(p_reference,''))) not between 1 and 100 or
     p_on is null or p_on>(now() at time zone 'Asia/Kolkata')::date then
    raise exception 'Enter a nonzero amount, a unique payment reference and a valid date' using errcode='22023';
  end if;
  select * into v_invoice from public.hub_case_invoices where id=p_invoice for update;
  if not found then raise exception 'Invoice unavailable' using errcode='22023'; end if;
  select * into v_existing from public.hub_invoice_receipts where invoice_id=p_invoice and reference=btrim(p_reference);
  if found then
    if (v_existing.amount,v_existing.recorded_on) is distinct from (p_amount,p_on) then
      raise exception 'This reference already exists with different details' using errcode='22023';
    end if;
    return v_existing.id;
  end if;
  select coalesce(sum(amount),0) into v_money from public.hub_invoice_receipts where invoice_id=p_invoice;
  if v_money + p_amount not between 0 and v_invoice.total then
    raise exception 'Receipt or refund exceeds the invoice balance' using errcode='22023';
  end if;
  insert into public.hub_invoice_receipts(invoice_id,amount,reference,recorded_on)
    values(p_invoice,p_amount,btrim(p_reference),p_on) returning id into v_id;
  return v_id;
end
$$;
create function public.hub_issue_case_invoice(p_quote uuid) returns uuid
language sql set search_path = '' as $$ select hub_private.billing_invoice(p_quote) $$;
create function public.hub_record_case_receipt(p_invoice uuid,p_amount bigint,p_reference text,p_on date) returns uuid
language sql set search_path = '' as $$ select hub_private.billing_receipt(p_invoice,p_amount,p_reference,p_on) $$;
revoke all on function hub_private.billing_invoice(uuid),hub_private.billing_receipt(uuid,bigint,text,date),
  public.hub_issue_case_invoice(uuid),public.hub_record_case_receipt(uuid,bigint,text,date) from public,anon,authenticated;
grant execute on function hub_private.billing_invoice(uuid),hub_private.billing_receipt(uuid,bigint,text,date),
  public.hub_issue_case_invoice(uuid),public.hub_record_case_receipt(uuid,bigint,text,date) to authenticated;
