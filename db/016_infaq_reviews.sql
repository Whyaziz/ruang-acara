alter table infaq_proofs
  add column status text not null default 'pending' check (status in ('pending','verified','rejected')),
  add column revision integer not null default 0,
  add column reference text;

create unique index infaq_transaction_idx on infaq_proofs(event_id,lower(reference)) where reference is not null;
create table infaq_reviews (
  proof_id uuid not null references infaq_proofs(id),
  revision integer not null,
  reviewer bigint not null references accounts(id),
  status text not null check (status in ('pending','verified','rejected')),
  note text not null,
  reviewed_at timestamptz not null default now(),
  primary key(proof_id,revision)
);
