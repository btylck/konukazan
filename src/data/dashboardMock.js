export const dashboardSubjects = [
  { id: "turkce", name: "Türkçe", icon: "TR", progress: 62, lastTopic: "Fiilde Çatı", topicId: "fiilde-cati" },
  { id: "matematik", name: "Matematik", icon: "MT", progress: 48, lastTopic: "Çarpanlar ve Katlar", topicId: "carpanlar-katlar" },
  { id: "fen", name: "Fen Bilimleri", icon: "FN", progress: 55, lastTopic: "DNA ve Genetik Kod", topicId: "dna-genetik-kod" },
  { id: "inkilap", name: "T.C. İnkılap Tarihi", icon: "TC", progress: 42, lastTopic: "Milli Mücadele", topicId: "milli-mucadele" },
  { id: "ingilizce", name: "İngilizce", icon: "EN", progress: 58, lastTopic: "Friendship", topicId: "friendship" },
];

export const dashboardWeakTopics = [
  { lesson: "Matematik", topic: "Çarpanlar ve Katlar", topicId: "carpanlar-katlar", success: 54, wrong: 7 },
  { lesson: "Türkçe", topic: "Fiilde Çatı", topicId: "fiilde-cati", success: 61, wrong: 5 },
  { lesson: "Fen", topic: "DNA ve Genetik Kod", topicId: "dna-genetik-kod", success: 68, wrong: 4 },
];

export const dashboardRecentTests = [
  { lesson: "Türkçe", topic: "Fiilde Çatı", correct: 15, wrong: 5, percent: 75, date: "Bugün", resultPath: "/app/results" },
  { lesson: "Matematik", topic: "EBOB-EKOK", correct: 11, wrong: 9, percent: 55, date: "Dün", resultPath: "/app/results" },
  { lesson: "Fen", topic: "DNA ve Genetik Kod", correct: 14, wrong: 6, percent: 70, date: "Bu hafta", resultPath: "/app/results" },
];

export const dashboardWeeklyQuestions = [
  { day: "Pzt", value: 20 },
  { day: "Sal", value: 35 },
  { day: "Çar", value: 10 },
  { day: "Per", value: 42 },
  { day: "Cum", value: 18 },
  { day: "Cmt", value: 0 },
  { day: "Paz", value: 0 },
];

export const dashboardStudyFlow = [
  { lesson: "Matematik", title: "Zayıf konu tekrarı", detail: "Çarpanlar ve Katlar için kısa tekrar", minutes: 8, status: "devam", path: "/app/lesson/carpanlar-katlar/mini-anlatim" },
  { lesson: "Türkçe", title: "20 soru", detail: "Fiilde Çatı odaklı mini test", minutes: 14, status: "yapilmadi", path: "/app/quiz/fiilde-cati?count=20" },
  { lesson: "Fen", title: "Kısa tekrar", detail: "DNA ve Genetik Kod özet kartları", minutes: 6, status: "yapilmadi", path: "/app/lesson/dna-genetik-kod/mini-anlatim" },
  { lesson: "Analiz", title: "Yanlışlarını incele", detail: "Son hatalarını Derslit açıklamasıyla kapat", minutes: 5, status: "tamamlandi", path: "/app/wrongs" },
];
