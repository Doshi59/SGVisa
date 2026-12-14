-- One row per verified account, latest sign-in only. Never expose auth.users directly.
create function hub_private.account_access(p_page integer)
returns table(account_email text,account_role text,last_login timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
  if not hub_private.is_owner() then
    raise exception 'Owner access required' using errcode='42501';
  end if;
  return query select u.email::text,coalesce(t.role::text,'visitor'),u.last_sign_in_at
    from auth.users u left join public.team_members t on t.user_id=u.id and t.active
    where u.deleted_at is null and u.email_confirmed_at is not null and u.last_sign_in_at is not null
    order by u.last_sign_in_at desc,u.id limit 26 offset (greatest(0,least(p_page,100000)) * 25);
end $$;
create function public.hub_account_access(p_page integer)
returns table(account_email text,account_role text,last_login timestamptz)
language sql stable security invoker set search_path='' as $$
  select * from hub_private.account_access(p_page)
$$;
revoke all on function hub_private.account_access(integer), public.hub_account_access(integer) from public,anon;
grant execute on function hub_private.account_access(integer), public.hub_account_access(integer) to authenticated;
