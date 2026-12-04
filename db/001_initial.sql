create table accounts (
  id bigint generated always as identity primary key,
  name text not null,
  email text not null check (email = lower(email)),
  password_hash text not null,
  role text not null check (role in ('super_admin', 'admin')),
  active boolean not null default true,
  deleted_at timestamptz
);
create unique index accounts_live_email_idx on accounts (email) where deleted_at is null;

create table sessions (
  token_hash text primary key,
  account_id bigint not null references accounts(id) on delete cascade,
  expires_at timestamptz not null
);
create index sessions_account_idx on sessions (account_id);
create index sessions_expiry_idx on sessions (expires_at);

create table login_limits (
  key text primary key,
  attempts integer not null,
  reset_at timestamptz not null
);
create index login_limits_reset_idx on login_limits (reset_at);

create table events (
  id bigint generated always as identity primary key,
  name text not null,
  description text not null default '',
  location text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  type text not null check (type in ('free', 'paid')),
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived'))
);
create index events_status_id_idx on events (status, id desc);

create table event_admins (
  event_id bigint not null references events(id) on delete cascade,
  admin_id bigint not null references accounts(id) on delete cascade,
  primary key (event_id, admin_id)
);
create index event_admins_admin_idx on event_admins (admin_id, event_id desc);

create table participants (
  id bigint generated always as identity primary key,
  event_id bigint not null references events(id) on delete restrict,
  name text not null,
  phone text not null,
  email text not null check (email = lower(email)),
  address text not null,
  referral text not null,
  qr_token uuid not null unique default gen_random_uuid(),
  unique (event_id, email),
  unique (event_id, id)
);

create table attendance (
  event_id bigint not null,
  participant_id bigint not null,
  checked_in_by bigint not null references accounts(id) on delete restrict,
  checked_in_at timestamptz not null default now(),
  primary key (event_id, participant_id),
  foreign key (event_id, participant_id) references participants(event_id, id) on delete restrict
);
create index attendance_checked_by_idx on attendance (checked_in_by);
create index attendance_timeline_idx on attendance (event_id, checked_in_at desc, participant_id desc);
