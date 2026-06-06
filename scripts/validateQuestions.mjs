import { allQuestions } from "../src/data/questions/index.js";

const expectedLessons = ["Türkçe", "Matematik", "Fen Bilimleri", "İnkılap Tarihi", "İngilizce", "Din Kültürü"];
const validDifficulty = new Set(["Kolay", "Orta", "Zor", "LGS", "kolay", "orta", "zor", "easy", "medium", "hard", "lgs"]);
const errors = [];
const warnings = [];

const byId = new Map();
const byText = new Map();
const byLesson = new Map();
const quality = {
  lgsStyle: 0,
  withLearningOutcome: 0,
  withExamTip: 0,
  withWrongOptionAnalysis: 0,
};

for (const question of allQuestions) {
  byLesson.set(question.lesson, (byLesson.get(question.lesson) || 0) + 1);
  if (byId.has(question.id)) errors.push(`Duplicate id: ${question.id}`);
  byId.set(question.id, question);
  const textKey = question.sourcePackage || question.packageId ? `${question.sourcePackage || question.packageId}:${question.id}` : question.questionText;
  if (byText.has(textKey)) warnings.push(`Duplicate questionText: ${question.questionText}`);
  byText.set(textKey, question);
  if (!Array.isArray(question.options) || question.options.length !== 4) errors.push(`Missing four options: ${question.id}`);
  if (!question.options?.includes(question.correctAnswer)) errors.push(`Correct answer not in options: ${question.id}`);
  if (!question.explanation?.trim()) errors.push(`Missing explanation: ${question.id}`);
  if (!validDifficulty.has(question.difficulty)) errors.push(`Invalid difficulty: ${question.id}`);
  if (!Number.isFinite(question.xpReward) || question.xpReward < 5) errors.push(`Invalid XP: ${question.id}`);
  if (!question.topicId || !question.topic) errors.push(`Missing topic metadata: ${question.id}`);
  if (question.isLgsStyle || question.examTip) quality.lgsStyle += 1;
  if (question.learningOutcome) quality.withLearningOutcome += 1;
  if (question.examTip) quality.withExamTip += 1;
  if (question.wrongOptionAnalysis || question.optionExplanations || question.optionExplanationsByText) quality.withWrongOptionAnalysis += 1;
}

for (const lesson of expectedLessons) {
  const count = byLesson.get(lesson) || 0;
  if (count < 75) errors.push(`${lesson} has ${count} questions`);
  if (count < 100) warnings.push(`${lesson} has ${count} questions; hedef 100+.`);
}

if (allQuestions.length < 500) errors.push(`Total question count is ${allQuestions.length}`);
if (quality.withLearningOutcome < allQuestions.length * 0.6) warnings.push("Learning outcome coverage is below 60%.");
if (quality.withExamTip < allQuestions.length * 0.25) warnings.push("Exam tip coverage is below 25%.");
if (quality.withWrongOptionAnalysis < allQuestions.length * 0.7) warnings.push("Wrong option analysis coverage is below 70%.");

const summary = {
  status: errors.length ? "failed" : "ok",
  total: allQuestions.length,
  lessons: Object.fromEntries(expectedLessons.map((lesson) => [lesson, byLesson.get(lesson) || 0])),
  duplicateIds: allQuestions.length - byId.size,
  duplicateTexts: allQuestions.length - byText.size,
  quality,
  warnings,
  errors,
};

console.log(JSON.stringify(summary, null, 2));

if (errors.length) {
  process.exitCode = 1;
}
