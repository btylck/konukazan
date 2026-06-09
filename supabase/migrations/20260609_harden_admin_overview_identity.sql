create or replace function public.is_btylck_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with token as (
    select
      public.current_profile_id() as profile_id,
      public.current_clerk_user_id() as clerk_id,
      lower(coalesce(
        auth.jwt()->>'email',
        auth.jwt()->>'primary_email',
        auth.jwt()->'claims'->>'email',
        ''
      )) as jwt_email,
      lower(coalesce(
        auth.jwt()->>'username',
        auth.jwt()->'claims'->>'username',
        ''
      )) as jwt_username
  )
  select
    exists (
      select 1
      from public.profiles p, token t
      where p.role = 'admin'
        and (
          p.id = t.profile_id
          or p.clerk_user_id = t.clerk_id
          or lower(coalesce(p.email, '')) = t.jwt_email
          or lower(coalesce(p.username, '')) = t.jwt_username
        )
        and (
          lower(coalesce(p.email, '')) = 'btylck@gmail.com'
          or lower(coalesce(p.username, '')) = 'btylck'
          or lower(coalesce(p.profile_link, '')) = '@btylck'
        )
    )
    or exists (
      select 1
      from token t
      where t.jwt_email = 'btylck@gmail.com'
         or t.jwt_username = 'btylck'
    )
$$;

grant execute on function public.is_btylck_admin() to authenticated;
