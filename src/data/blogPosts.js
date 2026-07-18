export const blogCategories = ["Duyuru", "LGS", "2026 LGS", "Çalışma Tavsiyesi", "Güncelleme", "Haftalık Deneme"];

export const lgs2026Resources = [
  {
    id: "2026-lgs-sozel",
    title: "2026 LGS Sözel A kitapçığı",
    subtitle: "Türkçe, İnkılap, Din Kültürü ve İngilizce soruları",
    href: "/resources/lgs-2026/2026-lgs-sozel.pdf",
    fileName: "2026-lgs-sozel.pdf",
    size: "11 MB",
    type: "Sözel",
    accent: "blue",
  },
  {
    id: "2026-lgs-sayisal",
    title: "2026 LGS Sayısal A kitapçığı",
    subtitle: "Matematik ve Fen Bilimleri soruları",
    href: "/resources/lgs-2026/2026-lgs-sayisal.pdf",
    fileName: "2026-lgs-sayisal.pdf",
    size: "13 MB",
    type: "Sayısal",
    accent: "violet",
  },
];

export const blogPosts = [
  {
    id: "2026-lgs-sorulari-ve-cevaplari",
    category: "2026 LGS",
    title: "2026 LGS soruları: Sözel ve Sayısal kitapçıklar",
    description:
      "2026 LGS A kitapçığı Sözel ve Sayısal PDF dosyalarını tek ekranda açabilir, ardından KonuKazan içinde benzer kazanım testleriyle tekrar yapabilirsin.",
    date: "13 Haziran 2026",
    publishedAt: "2026-06-13",
    readTime: "5 dk",
    featured: true,
    resources: lgs2026Resources.map((resource) => resource.id),
    sections: [
      {
        heading: "2026 LGS kitapçıklarına nasıl çalışılmalı?",
        paragraphs: [
          "Sınav kitapçığını yalnızca puan hesaplamak için kullanmak yerine her soruyu ilgili kazanımla eşleştir. Doğru yaptığın fakat uzun sürede çözdüğün soruları da tekrar listene ekle.",
          "Sözel ve sayısal oturumları ayrı zamanlarda çözmek, her bölüm için gerçekçi bir süre ve dikkat değerlendirmesi yapmanı kolaylaştırır.",
        ],
      },
      {
        heading: "Sonuçtan çalışma rotasına geç",
        paragraphs: [
          "Yanlış ve boş sorularını ders, konu ve hata nedeni başlıklarıyla ayır. Bilgi eksiği, işlem hatası ve süre problemi için aynı tekrar yöntemi kullanılmamalıdır.",
          "KonuKazan'da ilgili mini testlere geçerek aynı kazanımı farklı sorularla yeniden ölçebilir, ilerlemeni günlük çalışma rotana bağlayabilirsin.",
        ],
      },
    ],
  },
  {
    id: "haftalik-lgs-denemeleri-basladi",
    category: "Haftalık Deneme",
    title: "Haftalık LGS denemeleri başladı",
    description:
      "KonuKazan resmi haftalık deneme akışı açıldı. Öğrenciler sonuçlarını, netlerini ve sıralamasını tek ekranda takip edebilir.",
    date: "6 Haziran 2026",
    publishedAt: "2026-06-06",
    readTime: "3 dk",
    sections: [
      {
        heading: "Haftalık deneme neden önemlidir?",
        paragraphs: [
          "Haftalık deneme, yalnızca netini değil çalışma planının işe yarayıp yaramadığını da gösterir. Aynı gün ve benzer koşullarda yapılan ölçümler değişimi daha anlaşılır hale getirir.",
          "Her denemeden sonra en fazla üç öncelikli konu seçmek, uzun ve uygulanması zor eksik listeleri yerine tamamlanabilir bir rota oluşturur.",
        ],
      },
      {
        heading: "Sonuçları nasıl değerlendirmelisin?",
        paragraphs: [
          "Ders bazındaki doğru, yanlış ve boş sayılarını önceki haftayla karşılaştır. Net artmasa bile boş sayısının azalması veya belirli bir konuda hata tekrarının düşmesi ilerleme göstergesidir.",
        ],
      },
    ],
  },
  {
    id: "lgs-net-takibi",
    category: "LGS",
    title: "Net takibi çalışma planını nasıl değiştirir?",
    description:
      "Doğru, yanlış ve boş sayıları sadece sonuç değildir; hangi konuya geri döneceğini gösteren güçlü bir sinyaldir.",
    date: "5 Haziran 2026",
    publishedAt: "2026-06-05",
    readTime: "4 dk",
    sections: [
      {
        heading: "Net sayısı tek başına yeterli değildir",
        paragraphs: [
          "Aynı net, farklı öğrenciler için farklı ihtiyaçlar gösterebilir. Yanlışların hangi konularda toplandığı ve sorulara ayrılan süre, toplam net kadar değerlidir.",
          "Net takibini ders ve konu düzeyinde yapmak, bir sonraki çalışma oturumunda neye öncelik vereceğini belirlemene yardımcı olur.",
        ],
      },
      {
        heading: "Veriyi haftalık plana dönüştür",
        paragraphs: [
          "En zayıf iki konu için kısa anlatım, mini test ve yanlış kontrolünden oluşan küçük bloklar planla. Sonraki denemede aynı konuların hata oranını yeniden karşılaştır.",
        ],
      },
    ],
  },
  {
    id: "yanlis-defteri",
    category: "Çalışma Tavsiyesi",
    title: "Yanlış defteriyle tekrar rutini kur",
    description:
      "Her yanlış soruyu kısa not, konu etiketi ve tekrar tarihiyle saklamak uzun vadeli kalıcılığı artırır.",
    date: "4 Haziran 2026",
    publishedAt: "2026-06-04",
    readTime: "2 dk",
    sections: [
      {
        heading: "Yanlışı kaydetmek neden işe yarar?",
        paragraphs: [
          "Bir sorunun yalnızca doğru cevabını yazmak yerine neden yanıldığını kaydetmek aynı hata kalıbını fark etmeyi kolaylaştırır. Kısa bir konu etiketi ve tek cümlelik hata notu çoğu zaman yeterlidir.",
        ],
      },
      {
        heading: "Basit bir tekrar düzeni kur",
        paragraphs: [
          "Yanlış soruya aynı gün kısa bir dönüş yap, birkaç gün sonra benzer bir soruyla yeniden ölç ve haftalık denemede kazanımın durumunu kontrol et. Çözülen hataları arşivlemek ilerlemeyi görünür kılar.",
        ],
      },
    ],
  },
  {
    id: "notlar-yenilendi",
    category: "Güncelleme",
    title: "Notlar sayfası yenilendi",
    description:
      "Öğrenciler artık kendi konu notlarını daha düzenli oluşturabilir, favorileyebilir ve hızlı şablonlarla çalışabilir.",
    date: "3 Haziran 2026",
    publishedAt: "2026-06-03",
    readTime: "2 dk",
    sections: [
      {
        heading: "Konu notunu kısa ve kullanılabilir tut",
        paragraphs: [
          "Uzun metinleri kopyalamak yerine ana kuralı, sık yapılan hatayı ve bir örnek çözüm adımını yaz. Tekrar sırasında hızlı okunabilen notlar daha işlevseldir.",
        ],
      },
      {
        heading: "Notları çalışma akışına bağla",
        paragraphs: [
          "Mini testten önce konu notunu gözden geçir, testten sonra yeni fark ettiğin noktayı ekle. Böylece not sayfası pasif bir arşiv yerine gelişen bir tekrar aracına dönüşür.",
        ],
      },
    ],
  },
  {
    id: "platform-duyurusu",
    category: "Duyuru",
    title: "KonuKazan geliştirme notları",
    description:
      "Soru havuzu, konu anlatımları ve rapor ekranları canlı kullanıma daha uygun hale getirilmeye devam ediyor.",
    date: "2 Haziran 2026",
    publishedAt: "2026-06-02",
    readTime: "3 dk",
    sections: [
      {
        heading: "KonuKazan neyi sadeleştiriyor?",
        paragraphs: [
          "KonuKazan; konu anlatımı, mini test, yanlış analizi ve günlük çalışma rotasını aynı akışta birleştiren LGS odaklı bir eğitim platformudur.",
          "Amaç çok sayıda ekran göstermek değil, öğrencinin bugün hangi konuya dönmesi gerektiğini anlaşılır hale getirmektir.",
        ],
      },
      {
        heading: "Geliştirme yaklaşımı",
        paragraphs: [
          "Soru havuzu ve raporlar öğrencinin eksiklerini daha açık gösterecek şekilde geliştiriliyor. Yeni özellikler çalışma akışına katkısı ve mobil kullanım kolaylığı üzerinden değerlendiriliyor.",
        ],
      },
    ],
  },
];
