with target as (
  select id
  from public.profiles
  where lower(coalesce(email, '')) = 'btylck@gmail.com'
     or lower(coalesce(username, '')) = 'btylck'
     or lower(coalesce(profile_link, '')) = '@btylck'
  order by
    case when lower(coalesce(email, '')) = 'btylck@gmail.com' then 0 else 1 end,
    created_at
  limit 1
),
conflicts as (
  update public.profiles p
  set
    username = 'btylck_' || lower(substr(replace(p.id::text, '-', ''), 1, 8)),
    profile_link = '@btylck_' || lower(substr(replace(p.id::text, '-', ''), 1, 8)),
    updated_at = now()
  from target t
  where p.id <> t.id
    and (
      lower(coalesce(p.username, '')) = 'btylck'
      or lower(coalesce(p.profile_link, '')) = '@btylck'
    )
  returning p.id
)
update public.profiles p
set
  username = 'btylck',
  profile_link = '@btylck',
  role = 'admin',
  email = coalesce(nullif(p.email, ''), 'btylck@gmail.com'),
  updated_at = now()
from target t
where p.id = t.id;
