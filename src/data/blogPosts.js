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
    readTime: "5 dk",
    featured: true,
    resources: lgs2026Resources.map((resource) => resource.id),
  },
  {
    id: "haftalik-lgs-denemeleri-basladi",
    category: "Haftalık Deneme",
    title: "Haftalık LGS denemeleri başladı",
    description:
      "KonuKazan resmi haftalık deneme akışı açıldı. Öğrenciler sonuçlarını, netlerini ve sıralamasını tek ekranda takip edebilir.",
    date: "6 Haziran 2026",
    readTime: "3 dk",
  },
  {
    id: "lgs-net-takibi",
    category: "LGS",
    title: "Net takibi çalışma planını nasıl değiştirir?",
    description:
      "Doğru, yanlış ve boş sayıları sadece sonuç değildir; hangi konuya geri döneceğini gösteren güçlü bir sinyaldir.",
    date: "5 Haziran 2026",
    readTime: "4 dk",
  },
  {
    id: "yanlis-defteri",
    category: "Çalışma Tavsiyesi",
    title: "Yanlış defteriyle tekrar rutini kur",
    description:
      "Her yanlış soruyu kısa not, konu etiketi ve tekrar tarihiyle saklamak uzun vadeli kalıcılığı artırır.",
    date: "4 Haziran 2026",
    readTime: "2 dk",
  },
  {
    id: "notlar-yenilendi",
    category: "Güncelleme",
    title: "Notlar sayfası yenilendi",
    description:
      "Öğrenciler artık kendi konu notlarını daha düzenli oluşturabilir, favorileyebilir ve hızlı şablonlarla çalışabilir.",
    date: "3 Haziran 2026",
    readTime: "2 dk",
  },
  {
    id: "platform-duyurusu",
    category: "Duyuru",
    title: "KonuKazan geliştirme notları",
    description:
      "Soru havuzu, konu anlatımları ve rapor ekranları canlı kullanıma daha uygun hale getirilmeye devam ediyor.",
    date: "2 Haziran 2026",
    readTime: "3 dk",
  },
];
