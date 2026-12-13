alter table public.enquiries add column public_intake boolean not null default false;
create index hub_public_intake_recent on public.enquiries(created_at) where public_intake;
create index hub_public_intake_email on public.enquiries(email,created_at) where public_intake;

create function public.hub_submit_public_enquiry(
  p_name text, p_email text, p_country text, p_purpose text, p_message text, p_consent boolean, p_website text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email,'')));
  v_name text := btrim(coalesce(p_name,''));
  v_country text := nullif(btrim(coalesce(p_country,'')),'');
  v_purpose text := nullif(btrim(coalesce(p_purpose,'')),'');
  v_message text := nullif(btrim(coalesce(p_message,'')),'');
begin
  if nullif(btrim(coalesce(p_website,'')),'') is not null then return; end if;
  if p_consent is distinct from true or length(v_name) not between 1 and 150
    or length(v_email) not between 3 and 254 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or length(v_purpose) > 100 or length(v_message) > 3000
    or (v_country is not null and not exists(select 1 from public.destinations d where d.code=v_country))
  then raise exception 'Check your contact details and consent.' using errcode='22023'; end if;

  -- Serialize website intake checks and inserts. Staff and existing verified intake use their own workflows.
  perform pg_catalog.pg_advisory_xact_lock(819722066);
  if exists (select 1 from public.enquiries
    where public_intake and email=v_email and created_at>now()-interval '10 minutes'
      and country_code is not distinct from v_country and purpose is not distinct from v_purpose
      and message is not distinct from v_message) then return; end if;
  if (select count(*) from public.enquiries where public_intake and email=v_email and created_at>now()-interval '1 hour') >= 5
    or (select count(*) from public.enquiries where public_intake and created_at>now()-interval '1 hour') >= 120
  then raise exception 'Please wait before sending another enquiry.' using errcode='PT429'; end if;

  insert into public.enquiries(name,email,country_code,purpose,message,source,consent,public_intake,submitted_by)
  values (v_name,v_email,v_country,v_purpose,v_message,'website',true,true,
    case when auth.uid() is not null and lower(hub_private.verified_email()) = v_email then auth.uid() end);
end;
$$;
revoke all on function public.hub_submit_public_enquiry(text,text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.hub_submit_public_enquiry(text,text,text,text,text,boolean,text) to anon,authenticated;
