import { allQuestions, selectQuestions } from "./questions/index.js";

export const weeklyExamQuestionVersion = "lgs-weekly-v1";
export const weeklyExamScoringVersion = "kk-lgs-meb-standard-v2";

export const lgsExamLessons = [
  { lesson: "Türkçe", session: "verbal", label: "Türkçe", count: 20, coefficient: 4 },
  { lesson: "İnkılap Tarihi", session: "verbal", label: "T.C. İnkılap Tarihi", count: 10, coefficient: 1 },
  { lesson: "Din Kültürü", session: "verbal", label: "Din Kültürü", count: 10, coefficient: 1 },
  { lesson: "İngilizce", session: "verbal", label: "İngilizce", count: 10, coefficient: 1 },
  { lesson: "Matematik", session: "numeric", label: "Matematik", count: 20, coefficient: 4 },
  { lesson: "Fen Bilimleri", session: "numeric", label: "Fen Bilimleri", count: 20, coefficient: 4 },
];

export const lgsScoreSettings = {
  year: 2026,
  minScore: 100,
  maxScore: 500,
  standardScoreMean: 50,
  standardScoreDeviation: 10,
  scoringVersion: weeklyExamScoringVersion,
  officialFormula: true,
  calibrationSource: "MEB LGS standart puan formülü",
  note: "Net, standart puan, ağırlıklı standart puan ve 100-500 dönüşümü MEB kılavuzundaki yöntemle hesaplanır. Ortalama/standart sapma değerleri sınav yılına göre bu tabloda güncellenir.",
  lessons: {
    Türkçe: { mean: 11.82, standardDeviation: 4.31 },
    "İnkılap Tarihi": { mean: 6.08, standardDeviation: 2.37 },
    "Din Kültürü": { mean: 7.12, standardDeviation: 2.29 },
    İngilizce: { mean: 5.71, standardDeviation: 3.04 },
    Matematik: { mean: 5.42, standardDeviation: 4.54 },
    "Fen Bilimleri": { mean: 8.94, standardDeviation: 4.38 },
  },
};

export const lgsSessions = {
  full: { id: "full", label: "Tam LGS Denemesi", totalQuestions: 90, durationSeconds: 155 * 60, official: true },
  verbal: { id: "verbal", label: "Sözel Oturum", totalQuestions: 50, durationSeconds: 75 * 60, official: false },
  numeric: { id: "numeric", label: "Sayısal Oturum", totalQuestions: 40, durationSeconds: 80 * 60, official: false },
};

function pad(value) {
  return String(value).padStart(2, "0");
}

export function getWeeklyExamWindow(date = new Date()) {
  const cursor = new Date(date);
  const day = (cursor.getDay() + 6) % 7;
  const start = new Date(cursor);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  const year = start.getFullYear();
  const firstDay = new Date(year, 0, 1);
  const week = Math.ceil((((start - firstDay) / 86400000) + firstDay.getDay() + 1) / 7);
  return {
    id: `konukazan-lgs-${year}-${pad(week)}`,
    week,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    startDate: start,
    endDate: end,
  };
}

export function getActiveWeeklyExam(date = new Date()) {
  const window = getWeeklyExamWindow(date);
  return {
    id: window.id,
    title: `KonuKazan LGS Denemesi #${window.week}`,
    description: "Haftalık MEB tarzı KonuKazan LGS denemesi.",
    type: "weekly_lgs",
    status: date >= window.startDate && date <= window.endDate ? "open" : "closed",
    startAt: window.startAt,
    endAt: window.endAt,
    durationVerbal: lgsSessions.verbal.durationSeconds,
    durationNumeric: lgsSessions.numeric.durationSeconds,
    durationFull: lgsSessions.full.durationSeconds,
    totalQuestions: lgsSessions.full.totalQuestions,
    questionVersion: weeklyExamQuestionVersion,
    scoringVersion: weeklyExamScoringVersion,
    participantCount: 128 + window.week * 7,
  };
}

export function getPastWeeklyExams(count = 4, date = new Date()) {
  return Array.from({ length: count }, (_, index) => {
    const cursor = new Date(date);
    cursor.setDate(cursor.getDate() - (index + 1) * 7);
    const exam = getActiveWeeklyExam(cursor);
    return { ...exam, status: "closed", participantCount: Math.max(35, exam.participantCount - index * 9) };
  });
}

export function buildWeeklyExamQuestions(examId, sessionType = "full", grade = "8. sınıf", lockedQuestionIds = []) {
  const allowedLessons = lgsExamLessons.filter((item) => sessionType === "full" || item.session === sessionType);
  const questionById = new Map(allQuestions.map((question) => [question.id, question]));
  const lessonMeta = new Map(lgsExamLessons.map((item) => [item.lesson, item]));
  if (Array.isArray(lockedQuestionIds) && lockedQuestionIds.length) {
    return lockedQuestionIds
      .map((id) => questionById.get(id))
      .filter(Boolean)
      .filter((question) => sessionType === "full" || lessonMeta.get(question.lesson)?.session === sessionType)
      .map((question, index) => ({
        ...question,
        examOrder: index + 1,
        sessionType: lessonMeta.get(question.lesson)?.session || "full",
        lessonLabel: lessonMeta.get(question.lesson)?.label || question.lesson,
      }));
  }
  return allowedLessons.flatMap((item) => {
    const selection = selectQuestions({
      grade,
      lesson: item.lesson,
      count: item.count,
      difficulty: "all",
      seed: `${examId}-${sessionType}-${item.lesson}`,
    });
    return selection.questions.slice(0, item.count).map((question, index) => ({
      ...question,
      examOrder: index + 1,
      sessionType: item.session,
      lessonLabel: item.label,
    }));
  });
}
