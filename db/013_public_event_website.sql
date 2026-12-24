alter table events
  add column public_slug text,
  add column public_website_enabled boolean not null default false;

-- The double hyphen reserves a namespace for generated suffixes.
create function event_public_slug_base(event_name text)
returns text
language sql immutable strict parallel safe
as $$
  select coalesce(nullif(trim(both '-' from left(
    regexp_replace(lower(event_name collate "C"), '[^a-z0-9]+', '-', 'g'), 80)), ''), 'event')
$$;

with bases as (
  select id, event_public_slug_base(name) as base from events
), ranked as (
  select id, base, row_number() over (partition by base order by id) as ordinal from bases
)
update events e set
  public_slug = case
    when r.ordinal > 1 or r.base in ('api', 'login', 'dashboard', 'events', 'settings', 'daftar', 'brand')
    then r.base || '--' || e.id
    else r.base end,
  public_website_enabled = e.public_registration_enabled
from ranked r where e.id = r.id;

alter table events alter column public_slug set not null;
alter table events add constraint events_public_slug_unique unique (public_slug);
alter table events add constraint events_public_slug_format
  check (char_length(public_slug) <= 101 and public_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*(--[1-9][0-9]*)?$'
    and public_slug not in ('api', 'login', 'dashboard', 'events', 'settings', 'daftar', 'brand'));

create function assign_event_public_slug()
returns trigger language plpgsql
as $$
declare
  base text := event_public_slug_base(new.name);
begin
  perform pg_advisory_xact_lock(48171, hashtext(base));
  if base in ('api', 'login', 'dashboard', 'events', 'settings', 'daftar', 'brand')
    or exists (select 1 from events where public_slug=base) then
    new.public_slug := base || '--' || new.id;
  else
    new.public_slug := base;
  end if;
  return new;
end;
$$;

create trigger events_assign_public_slug
before insert on events for each row execute function assign_event_public_slug();
