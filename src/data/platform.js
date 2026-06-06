export const platformRoles = [
  { id: "student", name: "Öğrenci", permissions: ["quiz.solve", "report.view", "coach.use"] },
  { id: "teacher", name: "Öğretmen", permissions: ["class.manage", "assignment.create", "student.report"] },
  { id: "parent", name: "Veli", permissions: ["child.report", "weekly.summary"] },
  { id: "institution", name: "Kurum", permissions: ["institution.report", "teacher.manage", "class.report"] },
  { id: "admin", name: "Admin/Editör", permissions: ["content.review", "exam.create", "quality.approve"] },
];

export const trustCards = [
  ["Kazanım odaklı soru sistemi", "Her soru bir kazanıma, zorluk seviyesine ve ölçme verisine bağlıdır."],
  ["Editör onaylı içerik akışı", "Sorular taslak, kontrol bekliyor, onaylandı ve yayında durumlarından geçer."],
  ["Detaylı gelişim raporu", "Yanlışlar konu ve kazanım bazında takip edilir; tekrar planına dönüşür."],
  ["Sınav ayarında deneme mantığı", "Net, konu analizi, kazanım analizi ve zayıf konu önerileri birlikte gösterilir."],
];

export const mockClasses = [
  {
    id: "8a",
    name: "8/A LGS Grubu",
    teacher: "Ayşe Öğretmen",
    students: 28,
    averageAccuracy: 68,
    homeworkCompletion: 74,
    weakTopics: ["Kareköklü İfadeler", "Paragrafta Anlam", "Basınç"],
  },
  {
    id: "8b",
    name: "8/B Hafta Sonu",
    teacher: "Mert Öğretmen",
    students: 21,
    averageAccuracy: 61,
    homeworkCompletion: 63,
    weakTopics: ["Olasılık", "Fiilde Çatı", "DNA ve Genetik Kod"],
  },
];

export const mockStudents = [
  { id: "s1", name: "Ece", grade: "8. sınıf", xp: 1840, accuracy: 81, solved: 220, weakTopic: "Kareköklü İfadeler", homework: 88 },
  { id: "s2", name: "Deniz", grade: "8. sınıf", xp: 1320, accuracy: 67, solved: 176, weakTopic: "Basınç", homework: 71 },
  { id: "s3", name: "Arda", grade: "8. sınıf", xp: 980, accuracy: 59, solved: 144, weakTopic: "Paragrafta Anlam", homework: 54 },
  { id: "s4", name: "Zeynep", grade: "8. sınıf", xp: 1510, accuracy: 74, solved: 201, weakTopic: "Fiilde Çatı", homework: 79 },
];

export const mockAssignments = [
  { id: "a1", title: "Kareköklü İfadeler Güçlendirme", className: "8/A LGS Grubu", questions: 20, due: "Cuma 20:00", completion: 72 },
  { id: "a2", title: "Türkçe Paragraf Mini Deneme", className: "8/B Hafta Sonu", questions: 15, due: "Pazar 18:00", completion: 58 },
  { id: "a3", title: "Fen Basınç Tekrarı", className: "8/A LGS Grubu", questions: 10, due: "Bugün 21:00", completion: 84 },
];

export const institutionSummary = {
  teachers: 12,
  classes: 18,
  students: 426,
  averageNet: 62.4,
  weeklySolved: 18420,
  trialGrowth: 7.8,
};

export const contentPipeline = [
  { id: "c1", title: "Kareköklü İfadeler yeni nesil problem", type: "Soru", status: "Kontrol bekliyor", editor: "Matematik editörü", quality: 86 },
  { id: "c2", title: "Fiilde Çatı konu anlatımı", type: "Konu anlatımı", status: "Onaylandı", editor: "Türkçe editörü", quality: 92 },
  { id: "c3", title: "LGS Fen 20 soru deneme", type: "Deneme", status: "Taslak", editor: "Fen editörü", quality: 74 },
  { id: "c4", title: "Basit Olasılık zor soru", type: "Soru", status: "Hatalı bildirildi", editor: "Ölçme değerlendirme", quality: 61 },
  { id: "c5", title: "Paragrafta Anlam final testi", type: "Test", status: "Yayında", editor: "Türkçe editörü", quality: 89 },
];

export const trialHistory = [
  { name: "Deneme 1", net: 48.25, classAverage: 43.1, countryRank: 18420 },
  { name: "Deneme 2", net: 52.5, classAverage: 45.8, countryRank: 15310 },
  { name: "Deneme 3", net: 57.75, classAverage: 49.2, countryRank: 11240 },
  { name: "Deneme 4", net: 61.0, classAverage: 51.7, countryRank: 8420 },
];

export const contentStatuses = ["Taslak", "Kontrol bekliyor", "Onaylandı", "Yayında", "Hatalı bildirildi"];
