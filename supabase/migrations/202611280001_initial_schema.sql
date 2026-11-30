-- CaseSutra AI — Phase 1 Initial Schema
-- Tables: firms, profiles, cases, case_members, documents, document_pages

create extension if not exists pgcrypto;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Firms
create table if not exists public.firms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_firms_updated_at
before update on public.firms
for each row execute function public.set_updated_at();

-- 2. User profiles (firm-scoped)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  firm_id uuid not null references public.firms(id) on delete restrict,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  email text not null,
  role text not null default 'associate' check (role in ('partner', 'associate', 'paralegal', 'admin')),
  bar_council_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, firm_id)
);

create index if not exists idx_profiles_firm_id on public.profiles (firm_id);

create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Prevent firm switching or unauthorized role self-escalation from authenticated client updates
create or replace function public.guard_profile_immutable_fields()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not null then
    if new.firm_id <> old.firm_id then
      raise exception 'firm_id cannot be changed';
    end if;
    if new.role <> old.role and old.role not in ('partner', 'admin') then
      raise exception 'role cannot be self-escalated';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_profiles_guard_immutable
before update on public.profiles
for each row execute function public.guard_profile_immutable_fields();

-- 3. Litigation cases
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  created_by uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 2 and 240),
  case_number text not null check (char_length(trim(case_number)) between 1 and 120),
  cnr_number text,
  court_name text not null check (char_length(trim(court_name)) between 2 and 200),
  case_type text not null check (
    case_type in (
      'civil',
      'criminal',
      'writ',
      'commercial',
      'arbitration',
      'family',
      'insolvency',
      'tax',
      'labour',
      'other'
    )
  ),
  petitioner text not null check (char_length(trim(petitioner)) between 1 and 240),
  respondent text not null check (char_length(trim(respondent)) between 1 and 240),
  status text not null default 'active' check (
    status in ('active', 'pending_filing', 'stayed', 'disposed', 'archived')
  ),
  stage text not null default 'pleadings' check (
    stage in (
      'filing',
      'notice',
      'pleadings',
      'issues_framing',
      'evidence',
      'arguments',
      'reserved_for_orders',
      'compliance',
      'appeal',
      'closed'
    )
  ),
  next_hearing_date date,
  notes text,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, firm_id)
);

create index if not exists idx_cases_firm_status on public.cases (firm_id, status);
create index if not exists idx_cases_firm_hearing on public.cases (firm_id, next_hearing_date);
create index if not exists idx_cases_firm_created on public.cases (firm_id, created_at desc);
create index if not exists idx_cases_firm_case_number on public.cases (firm_id, case_number);

create or replace function public.sync_case_archived_at()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'archived' then
    new.archived_at = coalesce(new.archived_at, now());
  else
    new.archived_at = null;
  end if;
  return new;
end;
$$;

create trigger trg_cases_sync_archived
before insert or update on public.cases
for each row execute function public.sync_case_archived_at();

create trigger trg_cases_updated_at
before update on public.cases
for each row execute function public.set_updated_at();

-- 4. Case members (composite FKs guarantee same-firm assignment)
create table if not exists public.case_members (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  case_id uuid not null,
  user_id uuid not null,
  case_role text not null default 'counsel' check (
    case_role in ('lead_counsel', 'counsel', 'paralegal', 'observer')
  ),
  assigned_at timestamptz not null default now(),
  unique (case_id, user_id),
  foreign key (case_id, firm_id) references public.cases(id, firm_id) on delete cascade,
  foreign key (user_id, firm_id) references public.profiles(id, firm_id) on delete cascade
);

create index if not exists idx_case_members_firm_case on public.case_members (firm_id, case_id);
create index if not exists idx_case_members_firm_user on public.case_members (firm_id, user_id);

-- 5. Case documents (PDF metadata + extraction status)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  case_id uuid not null,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(trim(title)) between 1 and 240),
  file_name text not null check (char_length(trim(file_name)) between 1 and 255),
  storage_bucket text not null default 'case-documents' check (storage_bucket = 'case-documents'),
  storage_path text not null unique,
  mime_type text not null check (mime_type = 'application/pdf'),
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 26214400),
  page_count integer not null default 0 check (page_count >= 0),
  extraction_status text not null default 'pending' check (
    extraction_status in ('pending', 'extracted', 'partial_ocr_required', 'requires_ocr', 'failed')
  ),
  requires_ocr boolean not null default false,
  extracted_char_count integer not null default 0 check (extracted_char_count >= 0),
  document_category text not null default 'unclassified' check (
    document_category in (
      'unclassified',
      'petition_plaint',
      'written_statement',
      'counter_affidavit',
      'rejoinder',
      'court_order',
      'annexure_exhibit',
      'legal_notice',
      'vakalatnama',
      'misc'
    )
  ),
  extraction_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (case_id, firm_id) references public.cases(id, firm_id) on delete cascade,
  unique (id, firm_id)
);

create index if not exists idx_documents_firm_case on public.documents (firm_id, case_id);
create index if not exists idx_documents_firm_created on public.documents (firm_id, created_at desc);
create index if not exists idx_documents_firm_status on public.documents (firm_id, extraction_status);

create trigger trg_documents_updated_at
before update on public.documents
for each row execute function public.set_updated_at();

-- 6. Page-wise extracted PDF text
create table if not exists public.document_pages (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms(id) on delete cascade,
  document_id uuid not null,
  page_number integer not null check (page_number >= 1),
  text_content text not null default '',
  char_count integer not null default 0 check (char_count >= 0),
  has_selectable_text boolean not null default false,
  created_at timestamptz not null default now(),
  foreign key (document_id, firm_id) references public.documents(id, firm_id) on delete cascade,
  unique (document_id, page_number)
);

create index if not exists idx_document_pages_firm_doc_page
  on public.document_pages (firm_id, document_id, page_number);

-- 7. Automatic firm + partner profile creation on signup when firm_name is provided
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_firm_name text;
  v_full_name text;
  v_bar_council_id text;
  v_firm_id uuid;
begin
  v_firm_name := nullif(trim(new.raw_user_meta_data ->> 'firm_name'), '');
  if v_firm_name is null or char_length(v_firm_name) < 2 then
    return new;
  end if;

  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Advocate'
  );
  v_bar_council_id := nullif(trim(new.raw_user_meta_data ->> 'bar_council_id'), '');

  insert into public.firms (name)
  values (left(v_firm_name, 160))
  returning id into v_firm_id;

  insert into public.profiles (id, firm_id, full_name, email, role, bar_council_id)
  values (
    new.id,
    v_firm_id,
    left(v_full_name, 120),
    coalesce(new.email, ''),
    'partner',
    v_bar_council_id
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 8. Onboarding RPC fallback if user exists in auth.users without a profile
create or replace function public.bootstrap_firm_profile(
  p_firm_name text,
  p_full_name text,
  p_bar_council_id text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_email text;
  v_firm_id uuid;
  v_profile public.profiles;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_profile from public.profiles where id = v_user_id;
  if found then
    return v_profile;
  end if;

  if p_firm_name is null or char_length(trim(p_firm_name)) < 2 then
    raise exception 'Firm name must be at least 2 characters';
  end if;

  if p_full_name is null or char_length(trim(p_full_name)) < 1 then
    raise exception 'Full name is required';
  end if;

  select email into v_email from auth.users where id = v_user_id;

  insert into public.firms (name)
  values (left(trim(p_firm_name), 160))
  returning id into v_firm_id;

  insert into public.profiles (id, firm_id, full_name, email, role, bar_council_id)
  values (
    v_user_id,
    v_firm_id,
    left(trim(p_full_name), 120),
    coalesce(v_email, ''),
    'partner',
    nullif(trim(p_bar_council_id), '')
  )
  returning * into v_profile;

  return v_profile;
end;
$$;

revoke all on function public.bootstrap_firm_profile(text, text, text) from public;
grant execute on function public.bootstrap_firm_profile(text, text, text) to authenticated;
