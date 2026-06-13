import { lgsExamLessons, lgsScoreSettings, lgsSessions } from "../data/exams.js";

const lessonMap = new Map(lgsExamLessons.map((item) => [item.lesson, item]));

function round(value, digits = 2) {
  return Number((Number(value) || 0).toFixed(digits));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

function getLessonCalibration(lesson, settings) {
  const meta = settings.lessons?.[lesson.lesson] || settings.lessons?.[lesson.label] || {};
  return {
    mean: Number.isFinite(meta.mean) ? meta.mean : lesson.count / 2,
    standardDeviation: Number.isFinite(meta.standardDeviation) && meta.standardDeviation > 0 ? meta.standardDeviation : Math.max(1, lesson.count / 4),
  };
}

function lessonStandardScore(net, lesson, settings) {
  const calibration = getLessonCalibration(lesson, settings);
  return settings.standardScoreMean + settings.standardScoreDeviation * ((net - calibration.mean) / calibration.standardDeviation);
}

export function calculateLgsPlacementScore(inputScores = {}, settings = lgsScoreSettings) {
  const lessons = lgsExamLessons.map((lesson) => {
    const input = inputScores[lesson.lesson] || inputScores[lesson.label] || {};
    const correct = clamp(input.correct, 0, lesson.count);
    const wrong = clamp(input.wrong, 0, lesson.count - correct);
    const blank = clamp(input.blank ?? lesson.count - correct - wrong, 0, lesson.count - correct - wrong);
    const net = round(clamp(correct - wrong / 3, 0, lesson.count));
    const standardScore = round(lessonStandardScore(net, lesson, settings), 4);
    const weightedStandardScore = round(standardScore * lesson.coefficient, 4);

    return {
      ...lesson,
      correct,
      wrong,
      blank,
      net,
      standardScore,
      weightedStandardScore,
      successRate: lesson.count ? Math.round((correct / lesson.count) * 100) : 0,
    };
  });

  const minWeightedStandardScore = lessons.reduce((sum, lesson) => {
    return sum + lessonStandardScore(0, lesson, settings) * lesson.coefficient;
  }, 0);
  const maxWeightedStandardScore = lessons.reduce((sum, lesson) => {
    return sum + lessonStandardScore(lesson.count, lesson, settings) * lesson.coefficient;
  }, 0);
  const totalWeightedStandardScore = lessons.reduce((sum, lesson) => sum + lesson.weightedStandardScore, 0);
  const scoreRange = Math.max(1, maxWeightedStandardScore - minWeightedStandardScore);
  const score = settings.minScore + ((totalWeightedStandardScore - minWeightedStandardScore) / scoreRange) * (settings.maxScore - settings.minScore);

  return {
    score: round(clamp(score, settings.minScore, settings.maxScore), 3),
    totalNet: round(lessons.reduce((sum, lesson) => sum + lesson.net, 0)),
    totalWeightedStandardScore: round(totalWeightedStandardScore, 4),
    minWeightedStandardScore: round(minWeightedStandardScore, 4),
    maxWeightedStandardScore: round(maxWeightedStandardScore, 4),
    lessons,
    settings: {
      year: settings.year,
      scoringVersion: settings.scoringVersion,
      calibrationSource: settings.calibrationSource,
      note: settings.note,
    },
  };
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
  const lgsScore = calculateLgsPlacementScore(Object.fromEntries(byLesson.map((item) => [item.lesson, item])));
  const scoreEstimated = lgsScore.score;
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
    scoringVersion: lgsScore.settings.scoringVersion,
    scoreModel: lgsScore,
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
    message: "Bu puan MEB LGS standart puan mantığıyla hesaplanır. Final sıralama sınav kapanınca netleşir.",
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
