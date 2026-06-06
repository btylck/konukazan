import { getAccessToken, SUPABASE_ANON_KEY, SUPABASE_URL, supabaseReady } from "./supabaseAuth";

const RATE_LIMIT_KEY = "konukazan-feedback-rate";
const LOCAL_FEEDBACK_KEY = "konukazan-feedback-outbox";
const MAX_PER_WINDOW = 3;
const WINDOW_MS = 5 * 60 * 1000;
const MAX_LOCAL_FEEDBACK = 50;

export const feedbackTypes = [
  { value: "wrong_answer", label: "Yanlış cevap" },
  { value: "bad_explanation", label: "Açıklama yetersiz / hatalı" },
  { value: "typo", label: "Yazım hatası" },
  { value: "off_topic", label: "Konu dışı içerik" },
  { value: "lesson_content_error", label: "Konu anlatımı hatası" },
  { value: "difficulty_error", label: "Zorluk hatalı" },
  { value: "lgs_quality", label: "LGS tarzı değil" },
  { value: "option_error", label: "Seçeneklerde hata var" },
  { value: "ui_bug", label: "Görsel / tasarım hatası" },
  { value: "technical", label: "Teknik problem" },
  { value: "other", label: "Diğer" },
];

export function sanitizeFeedbackText(value, max = 1200) {
  return String(value || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}

function rateLimitOk() {
  const now = Date.now();
  const current = JSON.parse(localStorage.getItem(RATE_LIMIT_KEY) || "[]").filter((time) => now - time < WINDOW_MS);
  if (current.length >= MAX_PER_WINDOW) return false;
  current.push(now);
  localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(current));
  return true;
}

function readLocalFeedbackOutbox() {
  try {
    const parsed = JSON.parse(localStorage.getItem(LOCAL_FEEDBACK_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function optionsForQuestion(question) {
  if (!question) return {};
  return Array.isArray(question.options)
    ? Object.fromEntries(question.options.map((option, index) => [String.fromCharCode(65 + index), option]))
    : question.options || {};
}

export function buildFeedbackPayload({ type, message, userSuggestion, question, content, test, user, theme }) {
  return {
    type,
    message: sanitizeFeedbackText(message),
    userSuggestion: sanitizeFeedbackText(userSuggestion, 500),
    question: question
      ? {
          id: question.id,
          lesson: question.lesson,
          unit: question.unit || "",
          topic: question.topic,
          topicId: question.topicId || "",
          learningOutcome: question.learningOutcome || "",
          difficulty: question.difficulty,
          questionText: question.questionText,
          options: optionsForQuestion(question),
          correctAnswer: question.correctAnswer,
          explanation: question.explanation,
          isLgsStyle: Boolean(question.isLgsStyle || question.lgsStyle || question.examTip),
          approvalStatus: question.approvalStatus || "published",
          reportCount: question.reportCount || 0,
        }
      : null,
    content: content
      ? {
          id: content.id || content.topicId || "",
          kind: content.kind || "lesson",
          lesson: content.lesson || "",
          topic: content.topic || "",
          topicId: content.topicId || "",
          summary: sanitizeFeedbackText(content.summary || content.definition || "", 500),
          keyPoints: content.keyPoints || content.keyRules || [],
          example: content.example || "",
          lgsTip: content.lgsTip || "",
          commonMistake: content.commonMistake || "",
          quickCheck: content.quickCheck || "",
        }
      : null,
    test,
    user: {
      userId: user?.userId || "",
      email: user?.email || "",
      username: user?.username || "",
      displayName: user?.displayName || user?.name || "",
    },
    page: {
      url: window.location.href,
      userAgent: navigator.userAgent,
      theme: theme === "gece" ? "dark" : "light",
      screenWidth: window.innerWidth,
      screenHeight: window.innerHeight,
    },
    routing: {
      emailTo: "konukazan@gmail.com",
      storeInBackend: true,
    },
    createdAt: new Date().toISOString(),
  };
}

export async function sendFeedback(payload) {
  if (!payload.message || payload.message.length < 10) {
    throw new Error(payload.message ? "Geri bildirim en az 10 karakter olmalı." : "Lütfen sorunu kısaca açıkla.");
  }
  if (!rateLimitOk()) {
    throw new Error("Kısa sürede çok fazla geri bildirim gönderdin. Lütfen birkaç dakika sonra tekrar dene.");
  }
  if (!supabaseReady) {
    const current = readLocalFeedbackOutbox();
    const next = [{ ...payload, status: "local_saved" }, ...current].slice(0, MAX_LOCAL_FEEDBACK);
    localStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(next));
    return { ok: true, local: true, message: "Geri bildirimin kaydedildi." };
  }

  const token = getAccessToken();
  const response = await fetch(`${SUPABASE_URL}/functions/v1/send-feedback`, {
    method: "POST",
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: token ? `Bearer ${token}` : `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || "Geri bildirim gönderilemedi. Lütfen daha sonra tekrar dene.");
  }
  return result;
}
