-- Staged SQL for a test Supabase project first. Do not apply to production before policy review.
begin;
alter table public.profiles
  add column if not exists world_module_order text[] not null default array['core','rotation','collections','posts']::text[],
  add column if not exists world_hidden_modules text[] not null default array[]::text[];
alter table public.profiles
  add constraint profiles_world_module_order_valid check (
    array_ndims(world_module_order) = 1 and cardinality(world_module_order) = 4
    and array_position(world_module_order, null) is null
    and world_module_order @> array['core','rotation','collections','posts']::text[]
    and world_module_order <@ array['core','rotation','collections','posts']::text[]
  ),
  add constraint profiles_world_hidden_modules_valid check (
    cardinality(world_hidden_modules) <= 3
    and (cardinality(world_hidden_modules) = 0 or array_ndims(world_hidden_modules) = 1)
    and array_position(world_hidden_modules, null) is null
    and world_hidden_modules <@ array['core','rotation','collections','posts']::text[]
  );
-- No new grants, roles, policies, functions, or public endpoints.
-- Existing profiles RLS must restrict updates to the authenticated owner.
-- These columns contain display preferences, not access/privacy controls.
commit;
