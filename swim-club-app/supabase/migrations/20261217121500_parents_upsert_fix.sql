-- The app saves parent details with an upsert, which writes user_id too. Allow that column again:
-- the RLS update policy (USING and WITH CHECK auth.uid() = user_id) still stops anyone moving a row to another account.
grant update (user_id, full_name, phone, updated_at) on public.parents to authenticated;
