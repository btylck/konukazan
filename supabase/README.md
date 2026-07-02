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
STRIPE_SECRET_KEY=sk_live_REPLACE_WITH_STRIPE_SECRET_KEY
STRIPE_PLUS_PRICE_ID=price_REPLACE_WITH_PLUS_PRICE_ID
STRIPE_WEBHOOK_SECRET=whsec_REPLACE_WITH_STRIPE_WEBHOOK_SECRET
STRIPE_PLUS_MODE=subscription
```

Stripe webhook endpoint URL'i:

```text
https://YOUR_PROJECT_ID.supabase.co/functions/v1/stripe-webhook
```

`create-plus-checkout` JWT dogrular; `stripe-webhook` JWT istemez ve Stripe imzasi olmadan profil guncellemez. Plus uyelik sadece `checkout.session.completed` odemesi onaylaninca `profiles.plan = 'plus'` olarak acilir.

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
