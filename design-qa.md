# KonuKazan Yatay Ana Sayfa — Design QA

## Görsel gerçek ve uygulama kanıtları

- Kaynak hero: `C:\Users\batuy\AppData\Local\Temp\codex-clipboard-726a47c2-fba1-4c6b-b9bb-a24e9b5b4453.png`
- Masaüstü hero, 1440×900: `C:\Users\batuy\.codex\visualizations\2026\07\18\019f74cc-0788-7ac3-9add-baf6f452ea30\horizontal-landing\implementation-hero-1440-pass3.jpg`
- Masaüstü araçlar, 1440×900: `C:\Users\batuy\.codex\visualizations\2026\07\18\019f74cc-0788-7ac3-9add-baf6f452ea30\horizontal-landing\implementation-tools-1440.jpg`
- Masaüstü Derslit, 1440×900: `C:\Users\batuy\.codex\visualizations\2026\07\18\019f74cc-0788-7ac3-9add-baf6f452ea30\horizontal-landing\implementation-derslit-1440-pass2.jpg`
- Masaüstü final, oturum açık, 1440×900: `C:\Users\batuy\.codex\visualizations\2026\07\18\019f74cc-0788-7ac3-9add-baf6f452ea30\horizontal-landing\implementation-final-member-1440-pass2.jpg`
- Mobil hero, 390×844: `C:\Users\batuy\.codex\visualizations\2026\07\18\019f74cc-0788-7ac3-9add-baf6f452ea30\horizontal-landing\implementation-hero-390-pass2.jpg`

## Hedef ve durum

- Durum: ana sayfa, oturum açık görünümü; ilk sahne hero.
- Hedef: beğenilen hero kompozisyonunu ilk ekranda korurken diğer içerikleri aşağı uzayan sayfa yerine yatay, tam ekran sahnelere dönüştürmek.
- Etkileşim: masaüstünde mouse tekerleği/trackpad, yön ve Page tuşları, önceki-sonraki düğmeleri ve doğrudan bölüm seçimi; mobilde doğal yatay swipe ve aynı bölüm kontrolleri.

## Tam görünüm ve odaklı karşılaştırma

- Kaynak hero ile son 1440 px hero aynı görsel girdide birlikte incelendi. Koyu lacivert/elektrik mavisi başlık, iki kolon, gerçek KonuKazan logosu, kısa açıklama, birincil CTA ve üç faydalı alt şerit korunuyor. Uygulama ekranı üst bar ve yeni yatay bölüm seçiciyi de içerdiği için kaynak kırpımından daha yüksek; hero oranları bu fark içinde aynı önceliği koruyor.
- Odaklı mobil karşılaştırma 390 px hero üzerinden yapıldı. Başlık tek sütunda okunaklı sarılıyor, CTA tam genişlikte, marka sahnesi aşağı devam ediyor ve alt navigasyon ana eylemi örtmüyor.
- Koyu Derslit ve final sahneleri ayrıca odaklı incelendi; başlık, açıklama, insight kartı durumları ve footer metin kontrastları ikinci turda doğrulandı.
- Gerçek marka görseli ve mevcut Lucide ikon ailesi kullanıldığı için eksik, bulanık veya kodla yaklaşık oluşturulmuş bir görünür varlık yok.

## Karşılaştırma geçmişi

1. İlk masaüstü turu: hero kaynakla aynı tipografi, renk ve iki kolon hiyerarşisini korudu; Araçlar sahnesi tam ekran ve dengeli bulundu.
2. İlk mobil tur — P1: hero ve fayda şeridi yatay flex içinde yan yana sıkışıyordu. Mobil hero `flex-direction: column` yapıldı; faydalar marka sahnesinin altına taşındı. 390 px tekrarında `document.scrollWidth = 390` ve hero tek sütun doğrulandı.
3. 320 px turu — P2: sabit bölüm seçici sağdan 8 px taşıyordu. Genişlik `auto` ve kenar sınırları açıkça tanımlandı; tekrar ölçümünde kutu `left: 8`, `right: 312`, `width: 304` oldu.
4. Koyu sahne turu — P1: eski okunabilirlik katmanından gelen metin dolgusu Derslit açıklamalarını ve final footer metnini düşük kontrastlı gösteriyordu. Koyu yüzey metinleri açık foreground tokenlarına bağlandı; ikinci görüntülerde tüm metin ve durum satırları okunur hâle geldi.
5. Final sahne turu — P2: eski `#contact` max-width kuralı son paneli 1360 px ile sınırlıyordu. Override sonrası altı sahnenin tamamı 1440 px, ray toplamı 8640 px ve final başlangıcı `scrollLeft: 7200` olarak doğrulandı.

## Fidelity yüzeyleri

- Tipografi: Kaynaktaki Inter ağırlıklı hero korunuyor; sonraki editoryal sahnelerde Instrument Serif yalnızca büyük anlatı başlıklarında kullanılıyor. Küçük UI metinleri Inter ve yüksek optik ağırlıkta.
- Boşluk ve ritim: Her sahne tek viewport genişliğinde; içerik 78 px ortak header ile 48 px sabit bölüm kontrolü arasında nefes alıyor. 390/320 px’de içerik gerekiyorsa sahne içinde dikey kayıyor, belge taşmıyor.
- Renk ve tokenlar: Kaynak lacivert, elektrik mavisi, açık kâğıt ve soluk mor paleti korunuyor. Koyu sahnelerde açıklama ve footer kontrastı düzeltildi.
- Görsel kalite: Kaynaktaki gerçek KonuKazan PNG marka varlığı kullanılıyor; ölçek, opaklık ve keskinlik uygun. Yeni raster varlık gerekmiyor.
- Metin ve içerik: Altı sahnenin her biri bağımsız, kısa ve LGS çalışma yolculuğuyla doğrudan ilgili. Oturum açık ve kapalı final kartları farklı, gerçekçi aksiyon gösteriyor.

## Etkileşim ve erişilebilirlik

- Önceki/sonraki ve doğrudan bölüm düğmeleri aktif sahneyi ve `01 / 06` sayacını güncelliyor.
- `ArrowLeft`, `ArrowRight`, `PageUp`, `PageDown`, `Home` ve `End` destekleniyor.
- SSS detayları semantik `details/summary` ile açılıyor; ikinci soru etkileşim testi geçti.
- Focus-visible göstergeleri, disabled uç düğmeleri ve reduced-motion desteği mevcut.
- 1440×900: belge `scrollWidth 1440`, `scrollHeight 900`; yatay ray `scrollWidth 8640`.
- 390×844: belge `scrollWidth 390`, `scrollHeight 844`; ray `scrollWidth 2340`.
- 320×700: belge `scrollWidth 320`, `scrollHeight 700`; ray `scrollWidth 1920`.

## Kalan test boşluğu

- Fiziksel dokunmatik cihazdaki atalet hissi emüle edilmedi; mobil tarayıcıda doğal `overflow-x`/scroll-snap davranışı ve düğmeli geçiş doğrulandı.

final result: passed
