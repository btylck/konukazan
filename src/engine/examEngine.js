import { lgsExamLessons, lgsSessions } from "../data/exams.js";

const lessonMap = new Map(lgsExamLessons.map((item) => [item.lesson, item]));

function round(value, digits = 2) {
  return Number((Number(value) || 0).toFixed(digits));
}

function percentileScore(totalNet, totalQuestions) {
  const percent = totalQuestions ? Math.max(0, Math.min(1, totalNet / totalQuestions)) : 0;
  return round(100 + percent * 400, 1);
}

export function emptyLessonScores(sessionType = "full") {
  return lgsExamLessons
    .filter((item) => sessionType === "full" || item.session === sessionType)
    .map((item) => ({
      lesson: item.lesson,
      label: item.label,
      session: item.session,
      coefficient: item.coefficient,
      total: item.count,
      correct: 0,
      wrong: 0,
      blank: 0,
      net: 0,
      successRate: 0,
    }));
}

export function calculateExamResult({ exam, questions, answers = {}, marked = {}, startedAt, submittedAt = new Date().toISOString(), sessionType = "full", user = {} }) {
  const lessonScores = Object.fromEntries(emptyLessonScores(sessionType).map((item) => [item.lesson, item]));
  const topicScores = {};
  const wrongQuestions = [];
  let correct = 0;
  let wrong = 0;
  let blank = 0;

  questions.forEach((question) => {
    const selected = answers[question.id] || "";
    const isBlank = !selected;
    const isCorrect = selected === question.correctAnswer;
    const lesson = lessonScores[question.lesson] || lessonScores[question.lessonLabel] || {
      lesson: question.lesson,
      label: question.lesson,
      session: question.sessionType || "verbal",
      coefficient: lessonMap.get(question.lesson)?.coefficient || 1,
      total: 0,
      correct: 0,
      wrong: 0,
      blank: 0,
      net: 0,
      successRate: 0,
    };
    lesson.total = Math.max(lesson.total || 0, 0);
    if (isCorrect) {
      correct += 1;
      lesson.correct += 1;
    } else if (isBlank) {
      blank += 1;
      lesson.blank += 1;
    } else {
      wrong += 1;
      lesson.wrong += 1;
      wrongQuestions.push({
        id: `exam-${exam.id}-${question.id}`,
        questionId: question.id,
        examId: exam.id,
        examTitle: exam.title,
        grade: question.grade,
        lesson: question.lesson,
        topicId: question.topicId,
        topic: question.topic,
        difficulty: question.difficulty,
        question: question.questionText,
        yourAnswer: selected,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
        learningOutcome: question.learningOutcome || question.kazanım || question.kazanim,
        examTip: question.examTip,
        fixed: false,
        createdAt: submittedAt,
      });
    }
    lessonScores[lesson.lesson] = lesson;

    const topicKey = `${question.lesson}:${question.topic}`;
    const topic = topicScores[topicKey] || {
      topicId: question.topicId,
      topic: question.topic,
      lesson: question.lesson,
      grade: question.grade,
      correct: 0,
      total: 0,
    };
    topic.total += 1;
    if (isCorrect) topic.correct += 1;
    topicScores[topicKey] = topic;
  });

  const byLesson = Object.values(lessonScores).map((item) => {
    const net = round(item.correct - item.wrong / 3);
    return {
      ...item,
      net,
      successRate: item.total ? Math.round((item.correct / item.total) * 100) : 0,
    };
  });
  const totalNet = round(correct - wrong / 3);
  const weightedNet = round(byLesson.reduce((sum, item) => sum + Math.max(0, item.net) * item.coefficient, 0));
  const scoreEstimated = percentileScore(weightedNet, byLesson.reduce((sum, item) => sum + item.total * item.coefficient, 0));
  const durationUsed = Math.max(0, Math.round((new Date(submittedAt).getTime() - new Date(startedAt).getTime()) / 1000));
  const strongestLesson = [...byLesson].sort((a, b) => b.net - a.net)[0]?.lesson || "Henüz yok";
  const weakestLesson = [...byLesson].sort((a, b) => a.net - b.net)[0]?.lesson || "Henüz yok";
  const weakTopic = Object.values(topicScores)
    .map((item) => ({ ...item, success: item.total ? Math.round((item.correct / item.total) * 100) : 0 }))
    .sort((a, b) => a.success - b.success || b.total - a.total)[0];

  return {
    id: `attempt-${exam.id}-${Date.now()}`,
    examId: exam.id,
    examTitle: exam.title,
    sessionType,
    sessionLabel: lgsSessions[sessionType]?.label || "Tam LGS Denemesi",
    status: "submitted",
    userId: user.userId || "",
    displayName: user.displayName || user.name || "Öğrenci",
    username: user.username || "",
    startedAt,
    submittedAt,
    durationUsed,
    total: questions.length,
    correct,
    wrong,
    blank,
    net: totalNet,
    totalNet,
    weightedNet,
    scoreEstimated,
    scoreFinal: null,
    rankFinal: null,
    participantCount: exam.participantCount || 1,
    verbalNet: round(byLesson.filter((item) => item.session === "verbal").reduce((sum, item) => sum + item.net, 0)),
    numericNet: round(byLesson.filter((item) => item.session === "numeric").reduce((sum, item) => sum + item.net, 0)),
    strongestLesson,
    weakestLesson,
    weakTopic: weakTopic?.topic || weakestLesson,
    weakTopicId: weakTopic?.topicId || "",
    byLesson,
    topicScores,
    topicResults: Object.values(topicScores),
    wrongQuestions,
    questionIds: questions.map((question) => question.id),
    answers,
    marked,
    message: "Bu puan haftalık deneme içi tahmini puandır. Final sıralama sınav kapanınca netleşir.",
  };
}

export function buildExamLeaderboard(result, state = {}) {
  const rows = [
    result ? {
      name: result.displayName || state.displayName || state.name || "Sen",
      username: result.username || state.username || "sen",
      score: result.scoreFinal || result.scoreEstimated || 100,
      net: result.totalNet || result.net || 0,
      duration: result.durationUsed || 0,
      isCurrentUser: true,
    } : null,
  ].filter(Boolean);
  return rows
    .sort((a, b) => b.score - a.score || b.net - a.net || a.duration - b.duration)
    .map((item, index) => ({ ...item, rank: index + 1, badge: index < 3 ? "Haftanın derecesi" : "Katılımcı" }));
}
