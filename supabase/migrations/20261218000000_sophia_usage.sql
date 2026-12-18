-- Counting calls to Sophia's functions, so no one can misuse them or run up the bill.
-- Only the functions (with the service role) can read or write it: no policies, RLS on.

create table if not exists public.sophia_usage (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

alter table public.sophia_usage enable row level security;

-- Count one call in each window; false if any window is over its limit.
create or replace function public.sophia_allow(p_keys text[], p_seconds integer[], p_limits integer[])
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  i integer;
  w timestamptz;
  c integer;
  ok boolean := true;
begin
  for i in 1 .. array_length(p_keys, 1) loop
    w := to_timestamp(floor(extract(epoch from now()) / p_seconds[i]) * p_seconds[i]);
    insert into sophia_usage (key, window_start, count) values (p_keys[i], w, 1)
    on conflict (key, window_start) do update set count = sophia_usage.count + 1
    returning count into c;
    if c > p_limits[i] then ok := false; end if;
  end loop;
  -- Now and then, clear out old windows
  if random() < 0.01 then
    delete from sophia_usage where window_start < now() - interval '2 days';
  end if;
  return ok;
end;
$$;

revoke all on function public.sophia_allow(text[], integer[], integer[]) from public, anon, authenticated;
