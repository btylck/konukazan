import { allQuestions, selectQuestions } from "../src/data/questions/index.js";
import { buildWeeklyExamQuestions } from "../src/data/exams.js";

const packageQuestions = allQuestions.filter((question) => question.sourcePackage === "zor_lgs_ozgun");
const perLesson = {};

for (const question of packageQuestions) {
  perLesson[question.lesson] = (perLesson[question.lesson] || 0) + 1;
}

const topicSample = selectQuestions({
  topicId: "sozcukte-anlam",
  difficulty: "zor",
  count: 20,
  seed: "zor-package-topic-check",
}).questions;

const lessonSample = selectQuestions({
  lesson: "Matematik",
  difficulty: "zor",
  count: 20,
  seed: "zor-package-lesson-check",
}).questions;

const examQuestions = buildWeeklyExamQuestions("zor-package-exam-check");

const result = {
  totalAll: allQuestions.length,
  packageTotal: packageQuestions.length,
  perLesson,
  topicSampleCount: topicSample.length,
  topicSamplePackageCount: topicSample.filter((question) => question.sourcePackage === "zor_lgs_ozgun").length,
  lessonSampleCount: lessonSample.length,
  lessonSamplePackageCount: lessonSample.filter((question) => question.sourcePackage === "zor_lgs_ozgun").length,
  examTotal: examQuestions.length,
  examPackageCount: examQuestions.filter((question) => question.sourcePackage === "zor_lgs_ozgun").length,
  invalidAnswers: packageQuestions.filter((question) => !question.options.includes(question.correctAnswer)).length,
  duplicateIds: packageQuestions.length - new Set(packageQuestions.map((question) => question.id)).size,
  missingTopicIds: packageQuestions.filter((question) => !question.topicId).length,
};

console.log(JSON.stringify(result, null, 2));

const expectedLessons = ["Türkçe", "Matematik", "Fen Bilimleri", "T.C. İnkılap Tarihi", "İngilizce", "Din Kültürü"];
const valid =
  result.packageTotal === 600 &&
  expectedLessons.every((lesson) => result.perLesson[lesson] === 100) &&
  result.invalidAnswers === 0 &&
  result.duplicateIds === 0 &&
  result.missingTopicIds === 0 &&
  result.topicSamplePackageCount > 0 &&
  result.lessonSamplePackageCount > 0 &&
  result.examPackageCount > 0;

if (!valid) process.exitCode = 1;
