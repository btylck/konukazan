import { subjects } from "../data/subjects";
import { topics, getTopic } from "../data/topics";
import { topicProgress } from "../utils/progress";

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function gradeMatches(item, state) {
  return !item?.grade || !state?.grade || item.grade === state.grade;
}

function subjectForTopic(topic) {
  return subjects.find((subject) => subject.id === topic?.subjectId) || subjects[0];
}

function masteryForTopic(state, topicId) {
  const topic = getTopic(topicId);
  return state?.topicMastery?.[`${state.grade}:${topic.id}`]?.mastery
    ?? state?.topicMastery?.[topic.id]?.mastery
    ?? topicProgress(state, topic.id);
}

function fallbackFocusTopic(state = {}) {
  const masteryItems = Object.values(state.topicMastery || {})
    .filter((item) => gradeMatches(item, state) && Number(item.mastery ?? 0) < 80)
    .sort((a, b) => Number(a.mastery ?? 0) - Number(b.mastery ?? 0));
  const fromMastery = masteryItems.find((item) => item.topicId);
  if (fromMastery?.topicId) return getTopic(fromMastery.topicId);
  const fromProgress = topics.find((topic) => topicProgress(state, topic.id) < 80);
  return fromProgress || topics.find((topic) => !safeArray(state.completedTopics).includes(topic.id)) || topics[0];
}

function pushScore(scores, topicId, input = {}) {
  if (!topicId) return;
  const topic = getTopic(topicId);
  const subject = subjectForTopic(topic);
  const current = scores.get(topic.id) || {
    topicId: topic.id,
    topic: topic.name,
    lesson: subject.name,
    grade: input.grade || "8. sınıf",
    wrongCount: 0,
    answered: 0,
    correct: 0,
    mastery: input.mastery ?? 50,
    reasons: [],
    score: 0,
  };
  const wrongCount = Number(input.wrongCount || 0);
  const answered = Number(input.answered || input.total || 0);
  const correct = Number(input.correct || 0);
  const mastery = input.mastery ?? current.mastery;
  const masteryPenalty = Math.max(0, 70 - mastery);
  const scoreBoost = wrongCount * 18 + masteryPenalty + Number(input.priority || 0);
  scores.set(topic.id, {
    ...current,
    wrongCount: current.wrongCount + wrongCount,
    answered: current.answered + answered,
    correct: current.correct + correct,
    mastery: Math.min(current.mastery, mastery),
    score: current.score + scoreBoost,
    reasons: [...current.reasons, input.reason].filter(Boolean),
  });
}

export function analyzeUserWeakness(state = {}) {
  const scores = new Map();

  safeArray(state.wrongs)
    .filter((wrong) => !wrong.fixed && gradeMatches(wrong, state))
    .forEach((wrong) => pushScore(scores, wrong.topicId, {
      grade: wrong.grade,
      wrongCount: 1,
      answered: 1,
      mastery: masteryForTopic(state, wrong.topicId),
      priority: 20,
      reason: "Çözülmemiş yanlış",
    }));

  safeArray(state.reviewQueue)
    .filter((item) => gradeMatches(item, state))
    .forEach((item) => pushScore(scores, item.topicId, {
      grade: item.grade,
      wrongCount: item.wrongCount || 1,
      mastery: masteryForTopic(state, item.topicId),
      priority: 12,
      reason: "Tekrar kuyruğunda",
    }));

  Object.values(state.topicMastery || {})
    .filter((item) => gradeMatches(item, state))
    .forEach((item) => pushScore(scores, item.topicId, {
      grade: item.grade,
      wrongCount: item.wrong || 0,
      answered: item.answered || 0,
      correct: item.correct || 0,
      mastery: item.mastery ?? 50,
      priority: item.mastery < 60 ? 10 : 0,
      reason: item.mastery < 60 ? "Düşük konu ustalığı" : "Konu verisi",
    }));

  safeArray(state.lastResult?.topicResults).forEach((item) => {
    const wrongCount = Math.max(0, (item.total || 0) - (item.correct || 0));
    pushScore(scores, item.topicId, {
      grade: item.grade,
      wrongCount,
      answered: item.total,
      correct: item.correct,
      mastery: masteryForTopic(state, item.topicId),
      priority: wrongCount ? 8 : 0,
      reason: wrongCount ? "Son test hatası" : "Son testte iyi",
    });
  });

  const ranked = [...scores.values()]
    .map((item) => {
      const success = item.answered ? Math.round((item.correct / item.answered) * 100) : Math.max(0, 100 - item.wrongCount * 20);
      const priority = item.wrongCount >= 3 || item.mastery < 45 ? "Yüksek" : item.wrongCount || item.mastery < 70 ? "Orta" : "Düşük";
      return {
        ...item,
        success,
        priority,
        reason: item.reasons[0] || "Kişisel çalışma rotası",
        nextAction: `/app/quiz/${item.topicId}?count=5&mode=weakness`,
      };
    })
    .filter((item) => item.mastery < 80 || item.success < 80)
    .sort((a, b) => {
      const aSeverity = Math.min(Number(a.mastery ?? 100), Number(a.success ?? 100));
      const bSeverity = Math.min(Number(b.mastery ?? 100), Number(b.success ?? 100));
      return aSeverity - bSeverity || Number(b.wrongCount || 0) - Number(a.wrongCount || 0) || Number(b.score || 0) - Number(a.score || 0);
    });

  if (ranked.length) return ranked;

  const fallbackTopic = fallbackFocusTopic(state);
  const fallbackMastery = masteryForTopic(state, fallbackTopic.id);
  return [{
    topicId: fallbackTopic.id,
    topic: fallbackTopic.name,
    lesson: subjectForTopic(fallbackTopic).name,
    grade: state.grade || "8. sınıf",
    wrongCount: 0,
    answered: 0,
    correct: 0,
    mastery: fallbackMastery,
    success: fallbackMastery,
    priority: "Orta",
    reason: "Başlangıç hedefi",
    nextAction: `/app/quiz/${fallbackTopic.id}?count=5&mode=weakness`,
  }];
}

export function getAdaptiveFocus(state = {}) {
  const weak = analyzeUserWeakness(state)[0];
  const topic = getTopic(weak.topicId);
  const mastery = masteryForTopic(state, topic.id);
  return {
    topic,
    mastery,
    reason: weak.reason,
    difficulty: mastery < 45 ? "Kolay" : mastery < 75 ? "Orta" : "Zor",
    weakness: weak,
  };
}

export function buildWrongReviewPlan(state = {}) {
  return analyzeUserWeakness(state)
    .filter((item) => item.mastery < 80 && (item.wrongCount > 0 || item.mastery < 70))
    .slice(0, 6)
    .map((item) => ({
      ...item,
      count: item.wrongCount,
      plan: [
        `${item.topic} için 3 dakikalık kısa tekrar`,
        "Aynı kazanımdan 5 benzer soru",
        "Yanlış şık analizini okuyup bir cümle not al",
      ],
      cta: item.wrongCount >= 3 ? "Derslit açıklaması + zor test" : "Kısa tekrar + 5 benzer soru",
    }));
}

export function buildDailyLearningRoute(state = {}) {
  const focus = getAdaptiveFocus(state);
  const weak = focus.weakness;
  return {
    focusTopic: focus.topic,
    focusLesson: subjectForTopic(focus.topic).name,
    reason: weak.reason,
    estimatedTime: weak.wrongCount >= 3 ? 14 : 10,
    todayPlan: [
      { id: "learn", title: "Kısa anlatım", detail: `${focus.topic.name} konusunu 3 dakikada toparla.`, minutes: 3, action: `/app/lesson/${focus.topic.id}/mini-anlatim` },
      { id: "practice", title: "5 benzer soru", detail: `${focus.difficulty} seviyede kişisel test çöz.`, minutes: 5, action: `/app/quiz/${focus.topic.id}?difficulty=${focus.difficulty}&count=5&mode=weakness` },
      { id: "review", title: "Yanlış avı", detail: "Yanlış şık analizini oku ve not al.", minutes: 2, action: "/app/wrongs" },
      { id: "boss", title: "Kapanış sorusu", detail: "1 zor/LGS tarzı soru ile konuyu kilitle.", minutes: 4, action: `/app/quiz/${focus.topic.id}?difficulty=Zor&count=3` },
    ],
    nextAction: `/app/quiz/${focus.topic.id}?difficulty=${focus.difficulty}&count=5&mode=weakness`,
  };
}

export function calculateReadinessScore(state = {}) {
  const masteryItems = Object.values(state.topicMastery || {}).filter((item) => gradeMatches(item, state));
  const masteryAverage = masteryItems.length
    ? Math.round(masteryItems.reduce((sum, item) => sum + (item.mastery || 0), 0) / masteryItems.length)
    : 35;
  const openWrongPenalty = Math.min(25, safeArray(state.wrongs).filter((wrong) => !wrong.fixed).length * 3);
  const activityBonus = Math.min(15, (state.streak || 0) * 2 + (state.dailyCompleted || 0) * 2);
  return Math.max(0, Math.min(100, masteryAverage - openWrongPenalty + activityBonus));
}

export function buildCoachContext(state = {}) {
  const focus = getAdaptiveFocus(state);
  const route = buildDailyLearningRoute(state);
  const weakTopics = analyzeUserWeakness(state).slice(0, 3);
  const lastWrong = safeArray(state.wrongs).find((wrong) => !wrong.fixed);
  return {
    focus,
    route,
    weakTopics,
    lastWrong,
    readinessScore: calculateReadinessScore(state),
    message: lastWrong
      ? `${lastWrong.topic} konusunda son yanlışın var. Önce neden yanlış olduğunu inceleyelim.`
      : `${focus.topic.name} bugün için en mantıklı odak konun.`,
  };
}

export function selectNextBestQuestions(state = {}, options = {}) {
  const focus = options.topicId ? { topic: getTopic(options.topicId), difficulty: options.difficulty } : getAdaptiveFocus(state);
  return {
    grade: state.grade,
    lesson: options.lesson || subjectForTopic(focus.topic).name,
    topicId: options.topicId || focus.topic.id,
    difficulty: options.difficulty || focus.difficulty,
    count: options.count || 5,
    seed: options.seed || `engine-${focus.topic.id}-${Date.now()}`,
    excludeIds: state.solvedQuestionIds || [],
  };
}

export function questionInventoryBySubject() {
  const questionCounts = {
    Türkçe: 440,
    Matematik: 180,
    "Fen Bilimleri": 105,
    "İnkılap Tarihi": 105,
    İngilizce: 150,
    "Din Kültürü": 75,
  };
  return subjects.map((subject) => ({
    ...subject,
    questionCount: questionCounts[subject.name] || questionCounts[subject.short] || 0,
    topicCount: topics.filter((topic) => topic.subjectId === subject.id).length,
  }));
}
