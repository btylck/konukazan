# KonuKazan Live Deployment

Bu proje Vite + React uygulamasidir. Production akisi Clerk auth, Supabase veritabani, GitHub private repo ve Vercel deploy uzerine kuruludur.

## 1. Supabase Kurulumu

1. Supabase'de yeni proje olustur.
2. Project Settings > Data API ekranindan proje URL degerini al.
3. Project Settings > API Keys ekranindan anon/publishable key degerini al.
4. SQL Editor veya `psql` ile migration dosyalarini uygula:

```powershell
$env:SUPABASE_DB_URL="postgresql://postgres:PAROLA@db.PROJE_ID.supabase.co:5432/postgres"
npm run supabase:migrate
```

Migration runner `supabase/migrations` klasorundeki SQL dosyalarini sirayla uygular.

## 2. Clerk Kurulumu

1. Clerk Dashboard'da yeni application olustur.
2. Allowed redirect/origin degerlerine local ve production domainlerini ekle:
   `http://localhost:5173`, `https://VERCEL_DOMAIN`
3. API Keys ekranindan Publishable Key al.
4. Secret Key'i bu Vite frontend projesine ekleme. Gerekirse sadece server runtime veya Clerk dashboard tarafinda kullan.

## 3. Clerk + Supabase Eslesmesi

Supabase ve Clerk arasinda native Third-Party Auth kullanilir.

1. Clerk Dashboard'da Supabase integration setup ekranini ac.
2. Clerk'in verdigi domain degerini kopyala.
3. Supabase Dashboard > Authentication > Sign In / Providers ekraninda Clerk provider ekle.
4. Clerk session token'larinda `role: authenticated` claim'i aktif olmalidir.
5. Uygulama Clerk token'ini Supabase REST isteklerinde Bearer token olarak kullanir.
6. Supabase RLS, `auth.jwt()->>'sub'` icindeki Clerk user id degerini `profiles.clerk_user_id` ile eslestirir.

Profil tablosunda Clerk icin gerekli alanlar:

```sql
id uuid primary key default gen_random_uuid(),
clerk_user_id text unique not null,
email text,
username text,
full_name text,
avatar_url text,
created_at timestamp with time zone default now(),
updated_at timestamp with time zone default now()
```

Mevcut uygulama ilerleme, test, not, seri ve sinav verilerini `profiles.id` UUID degeriyle tutar. Clerk user id ise profil kaydindaki `clerk_user_id` alanidir.

## 4. Environment Degiskenleri

Local `.env.local`:

```env
VITE_LOCAL_AUTH_ONLY=false
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_SUPABASE_URL=https://PROJE_ID.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

Migration/admin scriptleri icin local terminalde:

```env
SUPABASE_DB_URL=postgresql://postgres:PAROLA@db.PROJE_ID.supabase.co:5432/postgres
SUPABASE_SERVICE_ROLE_KEY=...
```

Vercel Environment Variables:

```env
VITE_LOCAL_AUTH_ONLY=false
VITE_CLERK_PUBLISHABLE_KEY=pk_live_...
VITE_SUPABASE_URL=https://PROJE_ID.supabase.co
VITE_SUPABASE_ANON_KEY=...
```

Not: `.env.local` sadece local makinededir ve git'e gitmez. Vercel kendi Environment Variables ekranindan deger okur. `SUPABASE_SERVICE_ROLE_KEY` ve `CLERK_SECRET_KEY` frontend bundle'a girmemelidir.

## 5. GitHub Private Repo

Repo adi onerisi: `konu-kazan`

GitHub CLI hazirsa:

```powershell
git branch -M main
gh repo create konu-kazan --private --source . --remote origin
git add .
git commit -m "Prepare KonuKazan for production deployment"
git push -u origin main
```

GitHub CLI login yoksa:

```powershell
gh auth login
```

Ardindan yukaridaki komutlari tekrar calistir.

## 6. Ilk Commit ve Push

1. `git status --short` ile degisiklikleri kontrol et.
2. `.env.local` veya secret dosyasi stage edilmedigini dogrula.
3. `npm run lint`
4. `npm run build`
5. `git add .`
6. `git commit -m "Prepare KonuKazan for production deployment"`
7. `git push -u origin main`

## 7. Vercel Deploy

1. Vercel'de New Project sec.
2. GitHub private `konu-kazan` reposunu bagla.
3. Framework preset: Vite
4. Build command: `npm run build`
5. Output directory: `dist`
6. Environment Variables alanina production env degerlerini ekle.
7. Deploy baslat.

GitHub `main` branch'e her push sonrasi Vercel otomatik yeni deploy alir.

## 8. Main Branch Guncelleme Akisi

1. Lokal degisiklikleri yap.
2. `npm run lint` ve `npm run build` calistir.
3. Commit olustur.
4. `git push origin main`
5. Vercel dashboard'da yeni deployment durumunu kontrol et.

## 9. Deploy Sonrasi Kontrol Listesi

- `/` landing sayfasi aciliyor.
- `/login` Clerk SignIn ekrani gosteriyor.
- `/register` Clerk SignUp ekrani gosteriyor.
- Ilk giriste Supabase `profiles` tablosunda `clerk_user_id` ile profil olusuyor.
- Profil tamamlama sonrasi `/app/dashboard` aciliyor.
- Quiz/test ilerlemesi kullanici profil UUID'sine yaziliyor.
- Baska kullanici kendi disindaki not/progress/exam_attempt satirlarini okuyamiyor.
- Vercel build loglarinda secret key gorunmuyor.

## 10. Hata Olursa

- Clerk login calismiyorsa: Clerk allowed origins/redirect URLs ve `VITE_CLERK_PUBLISHABLE_KEY` degerini kontrol et.
- Supabase 401/403 veriyorsa: Supabase Clerk third-party provider aktif mi ve Clerk token `role: authenticated` claim'i tasiyor mu kontrol et.
- Profil olusmuyorsa: `profiles.clerk_user_id` unique index ve `profiles clerk own insert` policy aktif mi kontrol et.
- Veri okunamiyorsa: ilgili tablonun RLS policy'sinde `public.current_profile_id()` ile owner UUID eslesiyor mu kontrol et.
- Vercel build patliyorsa: localde `npm run build` calistir, ayni env degerlerinin Vercel'e girildigini kontrol et.

Resmi referanslar:

- Supabase Clerk third-party auth: https://supabase.com/docs/guides/auth/third-party/clerk
- Clerk Supabase integration: https://clerk.com/docs/guides/development/integrations/databases/supabase
- Clerk React quickstart: https://clerk.com/docs/react/getting-started/quickstart
