import { allQuestions, selectQuestions } from "../src/data/questions/index.js";
import { buildWeeklyExamQuestions } from "../src/data/exams.js";

const packageId = "zor_lgs_ozgun_ek_2";
const packageQuestions = allQuestions.filter((question) => question.sourcePackage === packageId);
const otherQuestions = allQuestions.filter((question) => question.sourcePackage !== packageId);
const normalizeText = (value) => String(value || "").trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
const otherTexts = new Set(otherQuestions.map((question) => normalizeText(question.questionText || question.question)));
const packageTexts = new Set();
const duplicateTexts = [];
const perLesson = {};

for (const question of packageQuestions) {
  perLesson[question.lesson] = (perLesson[question.lesson] || 0) + 1;
  const text = normalizeText(question.questionText || question.question);
  if (packageTexts.has(text) || otherTexts.has(text)) duplicateTexts.push(question.id);
  packageTexts.add(text);
}

const topicSample = selectQuestions({
  topicId: "sozcukte-anlam",
  difficulty: "zor",
  count: 20,
  seed: "zor-package-ek2-topic-check",
}).questions;

const lessonSample = selectQuestions({
  lesson: "Fen Bilimleri",
  difficulty: "zor",
  count: 20,
  seed: "zor-package-ek2-lesson-check",
}).questions;

const examQuestions = buildWeeklyExamQuestions("zor-package-ek2-exam-check");

const result = {
  totalAll: allQuestions.length,
  packageTotal: packageQuestions.length,
  perLesson,
  topicSampleCount: topicSample.length,
  topicSamplePackageCount: topicSample.filter((question) => question.sourcePackage === packageId).length,
  lessonSampleCount: lessonSample.length,
  lessonSamplePackageCount: lessonSample.filter((question) => question.sourcePackage === packageId).length,
  examTotal: examQuestions.length,
  examPackageCount: examQuestions.filter((question) => question.sourcePackage === packageId).length,
  invalidAnswers: packageQuestions.filter((question) => !question.options.includes(question.correctAnswer)).length,
  duplicateIds: packageQuestions.length - new Set(packageQuestions.map((question) => question.id)).size,
  duplicateTexts: duplicateTexts.length,
  missingTopicIds: packageQuestions.filter((question) => !question.topicId).length,
};

console.log(JSON.stringify(result, null, 2));

const expectedLessons = ["Türkçe", "Matematik", "Fen Bilimleri", "T.C. İnkılap Tarihi", "İngilizce", "Din Kültürü"];
const valid =
  result.packageTotal === 600 &&
  expectedLessons.every((lesson) => result.perLesson[lesson] === 100) &&
  result.invalidAnswers === 0 &&
  result.duplicateIds === 0 &&
  result.duplicateTexts === 0 &&
  result.missingTopicIds === 0 &&
  result.topicSamplePackageCount > 0 &&
  result.lessonSamplePackageCount > 0 &&
  result.examPackageCount > 0;

if (!valid) process.exitCode = 1;
