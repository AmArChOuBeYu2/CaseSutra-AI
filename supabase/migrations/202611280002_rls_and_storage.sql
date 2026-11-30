-- CaseSutra AI — Phase 1 Row Level Security & Private Storage Configuration

-- Helper to resolve the authenticated user's firm_id without recursive RLS lookups
create or replace function public.current_user_firm_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select firm_id
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

revoke all on function public.current_user_firm_id() from public;
grant execute on function public.current_user_firm_id() to authenticated;

-- Enable RLS on all domain tables
alter table public.firms enable row level security;
alter table public.profiles enable row level security;
alter table public.cases enable row level security;
alter table public.case_members enable row level security;
alter table public.documents enable row level security;
alter table public.document_pages enable row level security;

-- 1. Firms policies
drop policy if exists "firms_select_own" on public.firms;
create policy "firms_select_own"
on public.firms
for select
to authenticated
using (id = public.current_user_firm_id());

drop policy if exists "firms_update_partner_admin" on public.firms;
create policy "firms_update_partner_admin"
on public.firms
for update
to authenticated
using (
  id = public.current_user_firm_id()
  and exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.firm_id = firms.id
      and p.role in ('partner', 'admin')
  )
)
with check (id = public.current_user_firm_id());

-- 2. Profiles policies
drop policy if exists "profiles_select_firm" on public.profiles;
create policy "profiles_select_firm"
on public.profiles
for select
to authenticated
using (firm_id = public.current_user_firm_id());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
on public.profiles
for update
to authenticated
using (id = auth.uid() and firm_id = public.current_user_firm_id())
with check (id = auth.uid() and firm_id = public.current_user_firm_id());

-- 3. Cases policies
drop policy if exists "cases_select_firm" on public.cases;
create policy "cases_select_firm"
on public.cases
for select
to authenticated
using (firm_id = public.current_user_firm_id());

drop policy if exists "cases_insert_firm" on public.cases;
create policy "cases_insert_firm"
on public.cases
for insert
to authenticated
with check (
  firm_id = public.current_user_firm_id()
  and created_by = auth.uid()
);

drop policy if exists "cases_update_firm" on public.cases;
create policy "cases_update_firm"
on public.cases
for update
to authenticated
using (firm_id = public.current_user_firm_id())
with check (firm_id = public.current_user_firm_id());

drop policy if exists "cases_delete_firm" on public.cases;
create policy "cases_delete_firm"
on public.cases
for delete
to authenticated
using (firm_id = public.current_user_firm_id());

-- 4. Case members policies
drop policy if exists "case_members_select_firm" on public.case_members;
create policy "case_members_select_firm"
on public.case_members
for select
to authenticated
using (firm_id = public.current_user_firm_id());

drop policy if exists "case_members_insert_firm" on public.case_members;
create policy "case_members_insert_firm"
on public.case_members
for insert
to authenticated
with check (firm_id = public.current_user_firm_id());

drop policy if exists "case_members_update_firm" on public.case_members;
create policy "case_members_update_firm"
on public.case_members
for update
to authenticated
using (firm_id = public.current_user_firm_id())
with check (firm_id = public.current_user_firm_id());

drop policy if exists "case_members_delete_firm" on public.case_members;
create policy "case_members_delete_firm"
on public.case_members
for delete
to authenticated
using (firm_id = public.current_user_firm_id());

-- 5. Documents policies
drop policy if exists "documents_select_firm" on public.documents;
create policy "documents_select_firm"
on public.documents
for select
to authenticated
using (firm_id = public.current_user_firm_id());

drop policy if exists "documents_insert_firm" on public.documents;
create policy "documents_insert_firm"
on public.documents
for insert
to authenticated
with check (
  firm_id = public.current_user_firm_id()
  and uploaded_by = auth.uid()
);

drop policy if exists "documents_update_firm" on public.documents;
create policy "documents_update_firm"
on public.documents
for update
to authenticated
using (firm_id = public.current_user_firm_id())
with check (firm_id = public.current_user_firm_id());

drop policy if exists "documents_delete_firm" on public.documents;
create policy "documents_delete_firm"
on public.documents
for delete
to authenticated
using (firm_id = public.current_user_firm_id());

-- 6. Document pages policies
drop policy if exists "document_pages_select_firm" on public.document_pages;
create policy "document_pages_select_firm"
on public.document_pages
for select
to authenticated
using (firm_id = public.current_user_firm_id());

drop policy if exists "document_pages_insert_firm" on public.document_pages;
create policy "document_pages_insert_firm"
on public.document_pages
for insert
to authenticated
with check (firm_id = public.current_user_firm_id());

drop policy if exists "document_pages_update_firm" on public.document_pages;
create policy "document_pages_update_firm"
on public.document_pages
for update
to authenticated
using (firm_id = public.current_user_firm_id())
with check (firm_id = public.current_user_firm_id());

drop policy if exists "document_pages_delete_firm" on public.document_pages;
create policy "document_pages_delete_firm"
on public.document_pages
for delete
to authenticated
using (firm_id = public.current_user_firm_id());

-- 7. Private Storage bucket for case documents
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'case-documents',
  'case-documents',
  false,
  26214400,
  array['application/pdf']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies: object key structure must be {firm_id}/{case_id}/{document_id}/{filename}.pdf
drop policy if exists "case_documents_storage_select" on storage.objects;
create policy "case_documents_storage_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'case-documents'
  and (storage.foldername(name))[1] = public.current_user_firm_id()::text
  and exists (
    select 1
    from public.cases c
    where c.id::text = (storage.foldername(name))[2]
      and c.firm_id = public.current_user_firm_id()
  )
);

drop policy if exists "case_documents_storage_insert" on storage.objects;
create policy "case_documents_storage_insert"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'case-documents'
  and (storage.foldername(name))[1] = public.current_user_firm_id()::text
  and exists (
    select 1
    from public.cases c
    where c.id::text = (storage.foldername(name))[2]
      and c.firm_id = public.current_user_firm_id()
  )
);

drop policy if exists "case_documents_storage_update" on storage.objects;
create policy "case_documents_storage_update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'case-documents'
  and (storage.foldername(name))[1] = public.current_user_firm_id()::text
  and exists (
    select 1
    from public.cases c
    where c.id::text = (storage.foldername(name))[2]
      and c.firm_id = public.current_user_firm_id()
  )
)
with check (
  bucket_id = 'case-documents'
  and (storage.foldername(name))[1] = public.current_user_firm_id()::text
  and exists (
    select 1
    from public.cases c
    where c.id::text = (storage.foldername(name))[2]
      and c.firm_id = public.current_user_firm_id()
  )
);

drop policy if exists "case_documents_storage_delete" on storage.objects;
create policy "case_documents_storage_delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'case-documents'
  and (storage.foldername(name))[1] = public.current_user_firm_id()::text
  and exists (
    select 1
    from public.cases c
    where c.id::text = (storage.foldername(name))[2]
      and c.firm_id = public.current_user_firm_id()
  )
);
