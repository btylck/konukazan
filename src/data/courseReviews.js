import reviewContent from "./courseReviews.json";
import { topics } from "./topics";

const lessonToSubjectId = {
  "Türkçe": "turkce",
  "Matematik": "matematik",
  "Fen Bilimleri": "fen",
  "T.C. İnkılap Tarihi": "inkilap",
  "İngilizce": "ingilizce",
  "Din Kültürü": "din",
};

function normalizeText(value = "") {
  return String(value)
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function compactKey(value = "") {
  return normalizeText(value)
    .split("-")
    .filter((part) => part && !["ve", "ile", "de", "da"].includes(part))
    .join("-");
}

function tokenScore(left = "", right = "") {
  const leftTokens = new Set(compactKey(left).split("-").filter(Boolean));
  const rightTokens = compactKey(right).split("-").filter(Boolean);
  if (!leftTokens.size || !rightTokens.length) return 0;
  const hitCount = rightTokens.filter((token) => leftTokens.has(token)).length;
  return hitCount / Math.max(leftTokens.size, rightTokens.length);
}

function reviewMatchesTopic(review, topic) {
  const reviewTopicKey = normalizeText(review?.topic);
  const reviewIdKey = normalizeText(review?.id);
  const topicKey = normalizeText(topic?.name);
  const compactReviewTopic = compactKey(review?.topic);
  const compactReviewId = compactKey(review?.id);
  const compactTopicId = compactKey(topic?.id);
  const compactTopicName = compactKey(topic?.name);
  return (
    topicKey === reviewTopicKey ||
    reviewIdKey.endsWith(topic.id) ||
    compactReviewId.endsWith(compactTopicId) ||
    compactReviewTopic === compactTopicName ||
    compactReviewTopic.includes(compactTopicName) ||
    compactReviewId.includes(compactTopicId) ||
    tokenScore(review.topic, topic.name) >= 0.66
  );
}

function parseQuickCheck(value = "") {
  const text = String(value || "").trim();
  const [question, answer] = text.split(/\s*Cevap:\s*/i);
  return {
    question: question?.trim() || text || "Bu konunun ana fikri nedir?",
    answer: answer?.trim() || text || "Kısa anlatımdaki ana kurala bak.",
  };
}

export const courseReviews = Array.isArray(reviewContent.reviews) ? reviewContent.reviews : [];

export const courseReviewStats = {
  totalReviews: reviewContent.stats?.totalReviews || courseReviews.length,
  grade: reviewContent.grade || 8,
  examFocus: reviewContent.examFocus || "LGS",
};

export function subjectIdForReview(review) {
  return lessonToSubjectId[review?.lesson] || "";
}

export function getTopicForCourseReview(review) {
  const reviewSubjectId = subjectIdForReview(review);
  return topics.find((topic) => {
    const sameSubject = !reviewSubjectId || topic.subjectId === reviewSubjectId;
    return sameSubject && reviewMatchesTopic(review, topic);
  });
}

export function getCourseReviewForTopic(topicOrId) {
  const topic = typeof topicOrId === "string" ? topics.find((item) => item.id === topicOrId) : topicOrId;
  if (!topic) return null;
  const topicKey = normalizeText(topic.name);
  return courseReviews.find((review) => {
    const sameSubject = subjectIdForReview(review) === topic.subjectId;
    const reviewIdKey = normalizeText(review.id);
    return sameSubject && (normalizeText(review.topic) === topicKey || reviewIdKey.endsWith(topic.id) || reviewIdKey.endsWith(topicKey) || reviewMatchesTopic(review, topic));
  }) || null;
}

export function courseReviewToTopicContent(review, fallbackTopic = {}) {
  if (!review) return null;
  const quickCheck = parseQuickCheck(review.quickCheck);
  return {
    id: fallbackTopic.id || review.id,
    grade: `${review.grade || 8}. sınıf`,
    lesson: review.lesson,
    unit: review.unit,
    topic: review.topic || fallbackTopic.name,
    title: review.title,
    difficulty: review.difficulty,
    durationMinutes: review.durationMinutes,
    intro: review.summary,
    definition: review.summary,
    summary: review.summary,
    keyRules: Array.isArray(review.keyPoints) ? review.keyPoints : [],
    keyPoints: Array.isArray(review.keyPoints) ? review.keyPoints : [],
    examples: review.exampleBox ? [{ caseText: review.exampleBox, explanation: "" }] : [],
    exampleBox: review.exampleBox || "",
    lgsTips: review.lgsTip ? [review.lgsTip] : [],
    lgsTip: review.lgsTip || "",
    examTips: review.lgsTip ? [review.lgsTip] : [],
    commonMistakes: review.commonMistake ? [review.commonMistake] : [],
    commonMistake: review.commonMistake || "",
    miniSummary: review.summary,
    quickCheck,
    quickCheckQuestions: [quickCheck],
    sourceReview: review,
  };
}

export function getCourseReviewTopicContent(topicOrId) {
  const topic = typeof topicOrId === "string" ? topics.find((item) => item.id === topicOrId) : topicOrId;
  return courseReviewToTopicContent(getCourseReviewForTopic(topic), topic);
}

export const courseReviewHierarchy = Object.values(
  courseReviews.reduce((lessonMap, review) => {
    const subjectId = subjectIdForReview(review);
    const lessonKey = review.lesson || "Ders";
    if (!lessonMap[lessonKey]) {
      lessonMap[lessonKey] = { lesson: lessonKey, subjectId, units: {} };
    }
    const unitKey = review.unit || "Genel";
    if (!lessonMap[lessonKey].units[unitKey]) {
      lessonMap[lessonKey].units[unitKey] = { unit: unitKey, topics: [] };
    }
    lessonMap[lessonKey].units[unitKey].topics.push({
      ...review,
      appTopic: getTopicForCourseReview(review),
    });
    return lessonMap;
  }, {}),
).map((lesson) => ({
  ...lesson,
  units: Object.values(lesson.units),
}));
