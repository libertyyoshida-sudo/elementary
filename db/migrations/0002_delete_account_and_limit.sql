-- Self-service account deletion and a per-user row limit. Run after 0001.

-- Neon Auth has no documented self-delete call, so this removes the caller's own rows, including neon_auth.
-- security definer: runs with the owner's rights, so it only ever touches auth.user_id().
create function delete_my_account() returns void
language plpgsql security definer set search_path = ''
as $$
declare uid text := auth.user_id();
begin
  if uid is null then raise exception 'not logged in'; end if;
  delete from public.reviews where user_id = uid;
  delete from public.profiles where user_id = uid;
  delete from neon_auth.session where "userId" = uid::uuid;
  delete from neon_auth.account where "userId" = uid::uuid;
  delete from neon_auth."user" where id = uid::uuid;
end $$;
revoke all on function delete_my_account() from public;
grant execute on function delete_my_account() to authenticated;

-- Keeps one account from filling the free storage: 20,000 answers is 2,000 quizzes.
-- The signed-in role may not call auth.* inside a function, so the user comes from the inserted rows.
create function limit_reviews() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if (select count(*) from public.reviews where user_id in (select user_id from added)) > 20000 then
    raise exception 'review limit reached';
  end if;
  return null;
end $$;
create trigger reviews_limit after insert on reviews
  referencing new table as added
  for each statement execute function limit_reviews();
