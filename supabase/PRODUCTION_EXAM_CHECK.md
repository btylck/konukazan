# KonuKazan Production Sınav Kontrolü

Haftalık sınavların canlı backend üzerinde 100/100 doğrulanması için iki komut kullanılır.

## 1. Migration uygula

```powershell
$env:SUPABASE_DB_URL="postgresql://postgres:PAROLA@db.PROJE.supabase.co:5432/postgres"
npm run supabase:migrate
```

Bu komut şu dosyayı canlı veritabanına uygular:

```text
supabase/migrations/20260605_exam_production_hardening.sql
```

## 2. Gerçek kullanıcıyla backend smoke testi yap

```powershell
$env:VITE_SUPABASE_URL="https://PROJE.supabase.co"
$env:VITE_SUPABASE_ANON_KEY="ANON_KEY"
$env:KONUKAZAN_TEST_EMAIL="ogrenci@example.com"
$env:KONUKAZAN_TEST_PASSWORD="test-parolasi"
npm run supabase:verify
```

Test şunları doğrular:

- Test kullanıcı Supabase Auth ile giriş yapabiliyor.
- `ensure_weekly_exam_record` RPC haftalık sınav kaydını oluşturuyor.
- `question_ids` backend üzerinde kilitleniyor.
- `exam_attempts` gerçek kullanıcıyla yazılabiliyor.
- `exam_rankings` gerçek kullanıcıyla yazılabiliyor.
- `finalize_exam_rankings` merkezi sıralama hesaplıyor.
- `exam_attempts.rank_final` backend tarafından güncelleniyor.

Başarılı çıktı örneği:

```json
{
  "status": "ok",
  "lockedQuestions": 90,
  "finalRank": 1,
  "attemptRankFinal": 1
}
```
