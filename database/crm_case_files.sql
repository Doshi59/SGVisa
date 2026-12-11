-- Private case files. Paths contain a case UUID and an immutable file UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('visa-case-files','visa-case-files',false,6291456,array['application/pdf','image/jpeg','image/png']);

create function hub_private.case_file_is_allowed(p_name text) returns boolean
language sql stable set search_path = '' as $$
  select case when p_name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}_[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(pdf|jpg|png)$'
    then hub_private.crm_case_access(split_part(p_name,'/',1)::uuid)
    else false end
$$;
revoke all on function hub_private.case_file_is_allowed(text) from public, anon, authenticated;
grant execute on function hub_private.case_file_is_allowed(text) to authenticated;

create policy hub_case_files_read on storage.objects for select to authenticated
  using (bucket_id='visa-case-files' and hub_private.case_file_is_allowed(name));
create policy hub_case_files_upload on storage.objects for insert to authenticated
  with check (bucket_id='visa-case-files' and hub_private.case_file_is_allowed(name));
create policy hub_case_files_delete on storage.objects for delete to authenticated
  using (bucket_id='visa-case-files' and (select hub_private.is_owner()) and hub_private.case_file_is_allowed(name));

-- No UPDATE grant is added. Replacement is a new immutable upload.
