update public.profiles
set avatar_url = '/brand/konukazan-icon.png'
where avatar_url is null
   or avatar_url = ''
   or avatar_url like '%/images/konukazan-profile%'
   or avatar_url like '%/images/konukazan-coach-profile%'
   or avatar_url like '%/icons/png/app/main-icon%'
   or avatar_url like '%/icons/svg/konukazan-%'
   or avatar_url like '%gravatar.com/avatar%'
   or avatar_url like '%ui-avatars.com%';

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1), 'KonuKazan Öğrencisi');
begin
  insert into public.profiles (
    id,
    user_id,
    email,
    first_name,
    last_name,
    display_name,
    name,
    full_name,
    username,
    profile_link,
    avatar_url,
    provider,
    profile_completed,
    created_at,
    updated_at
  )
  values (
    new.id,
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'first_name', split_part(v_full_name, ' ', 1), 'Konu'),
    coalesce(new.raw_user_meta_data->>'last_name', nullif(trim(replace(v_full_name, split_part(v_full_name, ' ', 1), '')), ''), 'Kazan'),
    v_full_name,
    v_full_name,
    v_full_name,
    public.suggest_profile_username(coalesce(new.raw_user_meta_data->>'username', v_full_name, split_part(new.email, '@', 1), 'ogrenci')),
    '@' || public.suggest_profile_username(coalesce(new.raw_user_meta_data->>'username', v_full_name, split_part(new.email, '@', 1), 'ogrenci')),
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', '/brand/konukazan-icon.png'),
    coalesce(new.raw_app_meta_data->>'provider', 'email'),
    false,
    now(),
    now()
  )
  on conflict (id) do nothing;

  return new;
end;
$$;
