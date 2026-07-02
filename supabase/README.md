# KonuKazan Supabase Kurulumu

1. Supabase'te yeni proje olustur.
2. `supabase/schema.sql` dosyasini Supabase SQL Editor icinde calistir.
3. `supabase/migrations/20260605_exam_production_hardening.sql` migration dosyasini uygula.
4. Project Settings > API bolumunden URL ve anon key al.
5. Proje kokune `.env.production` veya canli ortam env degerlerini ekle:

```env
VITE_LOCAL_AUTH_ONLY=false
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

Server-only degerler sadece migration/admin seed icin kullanilmali. Bunlara `VITE_` prefix'i ekleme:

```env
SUPABASE_DB_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_ID.supabase.co:5432/postgres
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```

KonuKazan+ odeme akisi icin Supabase Edge Functions secrets olarak sunlari ekle:

```env
PUBLIC_SITE_URL=https://konukazan.com
SHOPIER_API_KEY=REPLACE_WITH_SHOPIER_API_KEY
SHOPIER_API_SECRET=REPLACE_WITH_SHOPIER_API_SECRET
SHOPIER_PLUS_AMOUNT=149.00
SHOPIER_WEBSITE_INDEX=1
SHOPIER_PAYMENT_URL=https://www.shopier.com/ShowProduct/api_pay4.php
```

Shopier callback URL'i:

```text
https://YOUR_PROJECT_ID.supabase.co/functions/v1/shopier-callback
```

`create-plus-checkout` JWT dogrular ve Shopier icin imzali odeme formu uretir. `shopier-callback` JWT istemez; Shopier imzasi dogrulanmadan profil guncellemez. Plus uyelik sadece `status=success` Shopier odemesi onaylaninca `profiles.plan = 'plus'` olarak 1 ay acilir.

Canliya almadan once:

```bash
npm run validate:supabase-env
npm run supabase:migrate
npm run supabase:verify
npm run production:final-check
```

Bu kurulumdan sonra:

- Auth gercek Supabase Auth ile calisir.
- Profil bilgisi `profiles` tablosuna yazilir.
- Quiz sonuclari `quiz_attempts` tablosuna yazilir.
- Deneme sonuclari `exam_attempts`, `exam_answers`, `exam_results_by_lesson` ve `exam_rankings` tablolarina yazilir.
- Yanlislar `wrong_answers` tablosuna yazilir.
- Ogrenci ilerlemesi `student_progress` tablosunda tutulur.
- Ogretmen dogrulama basvurulari `teacher_verifications` tablosuna yazilir.
- Profil fotograflari `profile-photos` storage bucket'ina yuklenir.

Not: Env yoksa uygulama demo/localStorage modunda calismaya devam eder.
