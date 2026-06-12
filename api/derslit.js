/* global Buffer, process */
import { bearerToken, requestProfile, SERVICE_ROLE_KEY, SUPABASE_URL, supabase } from "../server/leagueShared.js";

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_MODEL = "gpt-4o-mini";

const responseSchema = {
  type: "object",
  additionalProperties: false,
  required: ["type", "title", "message", "tasks", "actions", "confidence"],
  properties: {
    type: { type: "string", enum: ["answer", "study_plan", "test_recommendation", "explanation", "error"] },
    title: { type: "string" },
    message: { type: "string" },
    tasks: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "subject", "topic", "durationMinutes", "questionCount"],
        properties: {
          title: { type: "string" },
          subject: { type: "string" },
          topic: { type: "string" },
          durationMinutes: { type: "integer", minimum: 0, maximum: 120 },
          questionCount: { type: "integer", minimum: 0, maximum: 50 },
        },
      },
    },
    actions: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "href"],
        properties: {
          label: { type: "string" },
          href: { type: "string" },
        },
      },
    },
    confidence: { type: "string", enum: ["low", "medium", "high"] },
  },
};

function sendJson(res, status, body) {
  if (typeof res.status === "function") return res.status(status).json(body);
  res.statusCode = status;
  res.setHeader?.("Content-Type", "application/json; charset=utf-8");
  return res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body || "{}");
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const text = Buffer.concat(chunks).toString("utf8");
  return text ? JSON.parse(text) : {};
}

function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function base64UrlToBytes(value) {
  const normalized = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
  return Uint8Array.from(Buffer.from(padded, "base64"));
}

function decodeJwtPart(value) {
  const bytes = base64UrlToBytes(value);
  return JSON.parse(Buffer.from(bytes).toString("utf8"));
}

async function verifyClerkJwt(req) {
  const token = bearerToken(req);
  const [headerPart, payloadPart, signaturePart] = String(token || "").split(".");
  if (!headerPart || !payloadPart || !signaturePart) return null;
  const header = decodeJwtPart(headerPart);
  const payload = decodeJwtPart(payloadPart);
  const issuer = String(payload.iss || "").replace(/\/$/, "");
  const now = Math.floor(Date.now() / 1000);
  if (!payload.sub || !issuer || !header.kid || header.alg !== "RS256") return null;
  if (payload.exp && Number(payload.exp) < now) return null;
  if (payload.nbf && Number(payload.nbf) > now + 30) return null;

  const jwksResponse = await fetch(`${issuer}/.well-known/jwks.json`);
  if (!jwksResponse.ok) return null;
  const jwks = await jwksResponse.json();
  const jwk = safeArray(jwks.keys).find((key) => key.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const data = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
  const signature = base64UrlToBytes(signaturePart);
  const verified = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, signature, data);
  return verified ? payload : null;
}

async function safeSupabase(path) {
  return supabase(path).catch(() => []);
}

function normalizeText(value, fallback = "") {
  return String(value || fallback || "").trim();
}

function sanitizeHref(value) {
  const href = normalizeText(value);
  if (!href.startsWith("/app/")) return "/app/tests";
  return href.replace(/[\r\n]/g, "");
}

function normalizeDerslitResponse(raw, fallback) {
  const data = raw && typeof raw === "object" ? raw : fallback;
  const tasks = safeArray(data.tasks).slice(0, 5).map((task) => ({
    title: normalizeText(task.title, "Çalışma görevi").slice(0, 120),
    subject: normalizeText(task.subject, "Genel").slice(0, 60),
    topic: normalizeText(task.topic, "Konu tekrarı").slice(0, 80),
    durationMinutes: Math.max(0, Math.min(120, Number.parseInt(task.durationMinutes, 10) || 0)),
    questionCount: Math.max(0, Math.min(50, Number.parseInt(task.questionCount, 10) || 0)),
  }));
  const actions = safeArray(data.actions).slice(0, 3).map((action) => ({
    label: normalizeText(action.label, "Aç").slice(0, 50),
    href: sanitizeHref(action.href),
  }));
  return {
    type: ["answer", "study_plan", "test_recommendation", "explanation", "error"].includes(data.type) ? data.type : fallback.type,
    title: normalizeText(data.title, fallback.title).slice(0, 100),
    message: normalizeText(data.message || data.answer || data.text, fallback.message).slice(0, 1800),
    tasks,
    actions,
    confidence: ["low", "medium", "high"].includes(data.confidence) ? data.confidence : fallback.confidence,
  };
}

function fallbackDerslitResponse({ mode, student }) {
  const weak = student.weakTopics?.[0];
  const recent = student.recentTests?.[0];
  const subject = weak?.subject || recent?.subject || student.focus?.subject || "Matematik";
  const topic = weak?.topic || recent?.topic || student.focus?.topic || "zayıf konu tekrarı";
  const wrongCount = Number(weak?.wrong_count || recent?.wrong_count || 0);
  const success = Number(weak?.success_percent || recent?.score_percent || 0);

  if (mode === "explain") {
    return {
      type: "explanation",
      title: `${topic} açıklaması`,
      message: `${student.name}, bu konuda en çok soru kökünü ve temel kuralı eşleştirmeye odaklanmalısın. Önce kavramı 5-8 dakika tekrar et, sonra aynı kazanımdan kısa bir test çöz. ${wrongCount ? `Kayıtlarda bu başlıkta ${wrongCount} yanlış görünüyor.` : "Yeni yanlış kaydı geldikçe daha net analiz yapacağım."}`,
      tasks: [
        { title: `${topic} kısa tekrar`, subject, topic, durationMinutes: 8, questionCount: 0 },
        { title: `${topic} benzer soru`, subject, topic, durationMinutes: 12, questionCount: 10 },
      ],
      actions: [{ label: "Mini Teste Başla", href: `/app/tests?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}` }],
      confidence: weak || recent ? "medium" : "low",
    };
  }

  if (mode === "test_recommendation") {
    return {
      type: "test_recommendation",
      title: "Önerilen mini test",
      message: `${student.name}, şu an en mantıklı test ${subject} dersinde ${topic}. Hedefin 10-15 soru çözüp yanlışlarını hemen incelemek olmalı.`,
      tasks: [{ title: `${topic} mini test`, subject, topic, durationMinutes: 15, questionCount: 15 }],
      actions: [{ label: "Önerilen Teste Başla", href: `/app/tests?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}` }],
      confidence: weak ? "high" : "medium",
    };
  }

  const type = mode === "study_plan" ? "study_plan" : "answer";
  return {
    type,
    title: type === "study_plan" ? "Bugünkü çalışma planın" : "Derslit önerisi",
    message: `${student.name}, bugün ${subject} - ${topic} odağıyla ilerlemen daha mantıklı. ${success ? `Bu başlıkta son başarı/veri oranı %${success}.` : "Verilerin arttıkça planı daha kişisel hale getireceğim."} Önce kısa tekrar, sonra mini test ve yanlış analizi yap.`,
    tasks: [
      { title: `${topic} hızlı tekrar`, subject, topic, durationMinutes: 8, questionCount: 0 },
      { title: `${topic} mini test`, subject, topic, durationMinutes: 15, questionCount: 15 },
      { title: "Yanlışları kapat", subject, topic, durationMinutes: 10, questionCount: 0 },
    ],
    actions: [
      { label: "Önerilen Teste Başla", href: `/app/tests?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(topic)}` },
      { label: "Yanlışlarımı Aç", href: "/app/wrongs" },
    ],
    confidence: weak || recent ? "high" : "medium",
  };
}

async function loadStudentContext(profile, payload) {
  const profileId = profile.id;
  const [
    profileRows,
    statsRows,
    weakTopics,
    recentTests,
    wrongAnswers,
    subjectProgress,
    dailyActivity,
  ] = await Promise.all([
    safeSupabase(`profiles?id=eq.${encodeURIComponent(profileId)}&select=id,email,username,display_name,name,full_name,avatar_url,grade,goal,role,xp,coins,streak,streak_count,last_active_at,last_active_date&limit=1`),
    safeSupabase(`user_stats?profile_id=eq.${encodeURIComponent(profileId)}&select=*&limit=1`),
    safeSupabase(`weak_topics?profile_id=eq.${encodeURIComponent(profileId)}&select=subject,topic,topic_id,success_percent,wrong_count,reason,updated_at&order=success_percent.asc,updated_at.desc&limit=8`),
    safeSupabase(`test_results?profile_id=eq.${encodeURIComponent(profileId)}&select=subject,topic,topic_id,total_questions,correct_count,wrong_count,score_percent,earned_xp,earned_coins,created_at&order=created_at.desc&limit=5`),
    safeSupabase(`wrong_answers?user_id=eq.${encodeURIComponent(profileId)}&fixed=eq.false&select=lesson,topic,topic_id,difficulty,question_text,selected_answer,correct_answer,explanation,learning_outcome,created_at&order=created_at.desc&limit=5`),
    safeSupabase(`subject_progress?profile_id=eq.${encodeURIComponent(profileId)}&select=subject,last_topic,last_topic_id,completion_percent,solved_count,correct_count,wrong_count,updated_at&order=updated_at.desc&limit=12`),
    safeSupabase(`daily_activity?user_id=eq.${encodeURIComponent(profileId)}&select=activity_date,solved_questions,earned_xp,completed_goal&order=activity_date.desc&limit=7`),
  ]);

  const row = profileRows?.[0] || profile;
  const stats = statsRows?.[0] || {};
  return {
    profileId,
    name: row.display_name || row.full_name || row.name || row.username || "Öğrenci",
    email: row.email || profile.email || "",
    username: row.username || "",
    grade: row.grade || payload?.context?.grade || "8. sınıf",
    role: row.role || profile.role || "student",
    xp: Number(stats.total_xp ?? row.xp ?? profile.xp ?? 0),
    coins: Number(stats.coins ?? row.coins ?? profile.coins ?? 0),
    dailyGoal: Number(stats.daily_goal || 40),
    solvedToday: Number(stats.solved_today || 0),
    streak: Number(stats.current_streak ?? row.streak_count ?? row.streak ?? 0),
    focus: {
      subject: payload?.subject || payload?.context?.lesson || payload?.context?.detectedLesson || "",
      topic: payload?.topic || payload?.context?.topic || payload?.context?.detectedTopic || "",
      intent: payload?.context?.detectedIntent || payload?.mode || "coach",
    },
    weakTopics: safeArray(weakTopics),
    recentTests: safeArray(recentTests),
    wrongAnswers: safeArray(wrongAnswers),
    subjectProgress: safeArray(subjectProgress),
    dailyActivity: safeArray(dailyActivity).reverse(),
  };
}

function buildSystemPrompt() {
  return [
    "Sen KonuKazan uygulamasındaki Derslit adlı gerçek AI öğrenci koçusun.",
    "Hedef kitle 8. sınıf LGS öğrencileri. Türkçe, kısa, net ve veriye dayalı cevap ver.",
    "Öğrencinin Supabase verilerini yorumla; veri yoksa bunu sakince söyle ve uygulanabilir plan ver.",
    "Boş motivasyon verme. XP, yanlışlar, zayıf konular, son testler ve günlük aktiviteye göre öneri üret.",
    "Cevabın sadece verilen JSON şemasına uygun olsun. Markdown veya ek metin yazma.",
    "Aksiyon href değerleri yalnızca /app/ ile başlayan uygulama içi bağlantılar olsun.",
  ].join("\n");
}

async function callOpenAI({ apiKey, payload, student, fallback }) {
  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || DEFAULT_MODEL,
      temperature: 0.25,
      max_tokens: 1200,
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "derslit_response",
          strict: true,
          schema: responseSchema,
        },
      },
      messages: [
        { role: "system", content: buildSystemPrompt() },
        {
          role: "user",
          content: JSON.stringify({
            message: payload.message,
            mode: payload.mode || "coach",
            subject: payload.subject || payload.context?.detectedLesson || payload.context?.lesson,
            topic: payload.topic || payload.context?.detectedTopic || payload.context?.topic,
            questionId: payload.questionId || null,
            student,
          }),
        },
      ],
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error?.message || "OpenAI request failed");
  const content = data?.choices?.[0]?.message?.content || "";
  return normalizeDerslitResponse(JSON.parse(content), fallback);
}

async function saveDerslitMessages(profileId, userMessage, assistantResponse) {
  await supabase("derslit_messages", {
    method: "POST",
    prefer: "return=minimal",
    body: [
      { profile_id: profileId, role: "user", content: userMessage, response_type: null },
      { profile_id: profileId, role: "assistant", content: JSON.stringify(assistantResponse), response_type: assistantResponse.type },
    ],
  }).catch(() => null);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "method_not_allowed", message: "Derslit endpoint sadece POST kabul eder." });
  }

  const verifiedJwt = await verifyClerkJwt(req).catch(() => null);
  if (!verifiedJwt?.sub) {
    return sendJson(res, 401, { error: "unauthorized", message: "Derslit için giriş yapmalısın." });
  }

  const profile = await requestProfile(req).catch(() => null);
  if (!profile?.id) {
    return sendJson(res, 401, { error: "unauthorized", message: "Derslit için giriş yapmalısın." });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return sendJson(res, 500, { error: "server_not_configured", message: "Supabase server ortam değişkenleri eksik." });
  }

  let payload;
  try {
    payload = await readBody(req);
  } catch {
    return sendJson(res, 400, { error: "invalid_json", message: "Geçerli bir Derslit isteği gönderilmedi." });
  }

  const message = normalizeText(payload.message);
  if (message.length < 2) {
    return sendJson(res, 400, { error: "empty_message", message: "Lütfen önce bir soru yaz." });
  }

  const student = await loadStudentContext(profile, payload);
  const fallback = fallbackDerslitResponse({ mode: payload.mode || "coach", student });
  const apiKey = process.env.OPENAI_API_KEY;

  let result = fallback;
  let source = "fallback";
  if (apiKey) {
    try {
      result = await callOpenAI({ apiKey, payload: { ...payload, message }, student, fallback });
      source = "live_ai";
    } catch (error) {
      console.error("Derslit AI provider failed", error);
    }
  }

  await saveDerslitMessages(student.profileId, message, result);
  return sendJson(res, 200, {
    ...result,
    answer: result.message,
    source,
    profileContext: {
      profileId: student.profileId,
      weakTopicCount: student.weakTopics.length,
      recentTestCount: student.recentTests.length,
      wrongAnswerCount: student.wrongAnswers.length,
    },
  });
}
