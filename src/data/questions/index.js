import { turkishQuestionBank } from "./turkishQuestionBank.js";
import { seededShuffle, uniqueById } from "./helpers.js";
import { mathQuestionBank } from "./mathQuestionBank.js";
import { scienceQuestionBank } from "./scienceQuestionBank.js";
import { revolutionQuestionBank } from "./revolutionQuestionBank.js";
import { englishQuestionBank } from "./englishQuestionBank.js";
import { religionQuestionBank } from "./religionQuestionBank.js";
import { religionSupplementQuestions } from "./religionSupplementQuestions.js";
import { zorLgsOzgunEk2Questions } from "./zorLgsOzgunEk2Questions.js";
import { zorLgsOzgunEk3Questions } from "./zorLgsOzgunEk3Questions.js";
import { zorLgsOzgunQuestions } from "./zorLgsOzgunQuestions.js";

export const supplementalQuestions = [];
export const gradeQuestions = [];

const rawQuestions = [
  ...turkishQuestionBank,
  ...mathQuestionBank,
  ...scienceQuestionBank,
  ...revolutionQuestionBank,
  ...englishQuestionBank,
  ...religionQuestionBank,
  ...religionSupplementQuestions,
  ...zorLgsOzgunQuestions,
  ...zorLgsOzgunEk2Questions,
  ...zorLgsOzgunEk3Questions,
];

function normalizeAnswerOrder(question) {
  if (!Array.isArray(question.options) || question.options.length !== 4 || !question.correctAnswer) return question;
  const uniqueOptions = uniqueById(question.options.map((option) => ({ id: String(option), value: option }))).map((item) => item.value);
  if (uniqueOptions.length !== 4 || !uniqueOptions.includes(question.correctAnswer)) return question;
  return {
    ...question,
    options: seededShuffle(uniqueOptions, `${question.id}-answer-order-v2`),
  };
}

function uniqueByQuestionText(items) {
  const seen = new Set();
  return items.filter((item) => {
    const explicitPackage = item.sourcePackage || item.packageId;
    const key = explicitPackage
      ? `${explicitPackage}:${item.id}`
      : String(item.questionText || "").trim().toLocaleLowerCase("tr");
    if (!key) return true;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export const allQuestions = uniqueByQuestionText(rawQuestions.map(normalizeAnswerOrder));

export const questions = allQuestions;

const blockedQuestionPatterns = [
  /çözüm stratejisi/i,
  /strateji aşağıdakilerden/i,
  /ilk yapılması gereken/i,
  /en güvenilir çözüm yaklaşımı/i,
  /çalışırken ilk bakman/i,
  /sayfa numarası/i,
  /placeholder/i,
  /fake/i,
];

const difficultyAliases = {
  kolay: "kolay",
  easy: "kolay",
  orta: "orta",
  medium: "orta",
  zor: "zor",
  hard: "zor",
  lgs: "lgs",
};

function normalizeDifficulty(value) {
  if (!value) return "";
  return difficultyAliases[String(value).trim().toLowerCase()] || String(value).trim().toLowerCase();
}

function isChallengeDifficulty(question) {
  const difficulty = normalizeDifficulty(question?.difficulty);
  const level = normalizeDifficulty(question?.difficultyLevel);
  return ["zor", "hard", "lgs"].includes(difficulty) || ["zor", "hard", "lgs"].includes(level);
}

function normalizeLesson(value) {
  if (!value) return "";
  const text = String(value).trim().toLowerCase();
  const simplified = text
    .replace(/ü/g, "u")
    .replace(/ç/g, "c")
    .replace(/ı/g, "i")
    .replace(/i̇|İ/g, "i")
    .replace(/ö/g, "o")
    .replace(/ş/g, "s")
    .replace(/ğ/g, "g")
    .replace(/\?/g, "");
  if (simplified.includes("matematik")) return "matematik";
  if (simplified.includes("fen")) return "fen bilimleri";
  if (simplified.includes("inkilap") || simplified.includes("nkilap") || simplified.includes("tarih")) return "inkilap tarihi";
  if (simplified.includes("ingilizce") || simplified.includes("ngilizce") || simplified.includes("english")) return "ingilizce";
  if (simplified.includes("din")) return "din kulturu";
  if (simplified.includes("turk") || simplified.includes("trk")) return "turkce";
  return simplified;
}

function getLearningOutcome(question) {
  return question.learningOutcome || question.kazanım || question.kazanim;
}

function isQualityQuestion(question, topicId) {
  if (!question) return false;
  if (question.sourceType !== "original_lgs_style" || question.isOriginal !== true) return false;
  if (!question.lesson || !question.topic || !getLearningOutcome(question) || !question.questionText) return false;
  if (topicId && topicId !== "mixed" && topicId !== "all" && topicId !== "exam" && question.topicId !== topicId && question.topic !== topicId) return false;
  if (!Array.isArray(question.options) || question.options.length !== 4) return false;
  if (!question.options.every(Boolean) || !question.correctAnswer || !question.options.includes(question.correctAnswer)) return false;
  if (!question.explanation || !question.optionExplanations) return false;
  return !blockedQuestionPatterns.some((pattern) => pattern.test(question.questionText));
}

function normalizeGrade(value) {
  if (!value) return "";
  const text = String(value).toLowerCase();
  const match = text.match(/\d+/);
  return match ? `${match[0]}. sınıf` : text;
}

export function selectQuestions({ lesson, topicId, difficulty, grade, count = 5, seed = Date.now(), excludeIds = [] } = {}) {
  const excluded = new Set(excludeIds);
  const normalizedGrade = normalizeGrade(grade);
  const normalizedDifficulty = normalizeDifficulty(difficulty);
  const shouldPreferChallenge = !normalizedDifficulty || ["all", "kolay", "orta"].includes(normalizedDifficulty);
  const baseFiltered = allQuestions.filter((question) => {
    const gradeOk = !normalizedGrade || normalizeGrade(question.grade) === normalizedGrade;
    const lessonOk = !lesson || lesson === "all" || normalizeLesson(question.lesson) === normalizeLesson(lesson);
    const topicOk = !topicId || topicId === "mixed" || topicId === "all" || topicId === "exam" || question.topicId === topicId || question.topic === topicId;
    const difficultyOk = shouldPreferChallenge || normalizeDifficulty(question.difficulty) === normalizedDifficulty || isChallengeDifficulty(question);
    return gradeOk && lessonOk && topicOk && difficultyOk && isQualityQuestion(question, topicId);
  });
  const challengeFiltered = baseFiltered.filter(isChallengeDifficulty);
  const filtered = challengeFiltered.length ? challengeFiltered : baseFiltered;

  const unique = uniqueById(filtered);
  const fresh = unique.filter((question) => !excluded.has(question.id));
  const premiumFresh = fresh.filter((question) => question.sourceType === "original_lgs_style" && question.isOriginal);
  const premiumUnique = unique.filter((question) => question.sourceType === "original_lgs_style" && question.isOriginal);
  const requested = Number(count) || 5;
  const pool = premiumFresh.length >= requested ? premiumFresh : fresh.length >= requested ? fresh : premiumUnique.length >= requested ? premiumUnique : unique;
  const selected = seededShuffle(pool, seed).slice(0, requested);

  return {
    questions: selected,
    available: pool.length,
    remainingFresh: fresh.length,
    requested,
    hasEnough: pool.length >= requested,
  };
}

export function getQuestionsForTopic(topicId, limit = 5) {
  return selectQuestions({ topicId, count: limit, seed: `${topicId}-${Date.now()}` }).questions;
}
