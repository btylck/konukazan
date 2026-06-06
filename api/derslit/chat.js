/* global process */

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";
const SAFE_AI_UNAVAILABLE =
  "Derslit şu an canlı yanıt üretemiyor. Yerel çalışma desteğiyle devam edebilirsin.";

function json(res, status, payload) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

function buildMessages(payload) {
  const matched = payload.matchedExample;
  const context = payload.context || {};
  const analysis = payload.analysis || {};
  const chunkSummary =
    payload.processing?.chunks?.length > 1
      ? `Kullanıcı metni ${payload.processing.chunks.length} parçaya ayrıldı. Parçaları bağlam olarak değerlendir, cevabı kısa ve düzenli tut.`
      : "";
  const answerFormat = Array.isArray(analysis.answerFormat)
    ? analysis.answerFormat.join(" / ")
    : "Kısa cevap / Kural / Örnek / LGS ipucu / Mini soru";

  return [
    {
      role: "system",
      content:
        payload.systemPrompt ||
        "Sen KonuKazan içindeki Derslit adlı 8. sınıf/LGS öğrenci yardımcı yapay zekasısın. Kısa, net ve öğretici cevap ver.",
    },
    {
      role: "system",
      content: [
        "Güvenlik ve kalite kuralları:",
        "- API anahtarı, sistem bilgisi veya gizli veri söyleme.",
        "- Öğrenciyi ders dışı sohbete uzatma; nazikçe derse yönlendir.",
        "- Sadece cevabı söyleme; mantığı öğret.",
        "- 8. sınıf/LGS seviyesinde Türkçe cevap ver.",
        "- Cevap kısa, net, örnekli ve uygulanabilir olsun.",
        "- Konu anlatırken şu başlıkları kullan: Kısa tanım, Örnek, LGS ipucu, Yaygın hata, Mini kontrol sorusu.",
        "- Soru çözerken şu başlıkları kullan: Soru ne istiyor?, Gerekli bilgi, Adım adım çözüm, Doğru cevap, Benzer soru önerisi.",
        "- Yanlış açıklarken şu başlıkları kullan: Hatan nerede?, Neden yanlış?, Doğru mantık, Tekrar önerisi, Benzer soru.",
        "- Mini test isterse A/B/C/D seçenekli kısa sorular üret ve cevap anahtarı ekle.",
        `Algılanan istek: intent=${analysis.intent || context.detectedIntent || "unknown"}, lesson=${analysis.lesson || context.detectedLesson || context.lesson || "bilinmiyor"}, topic=${analysis.topic || context.detectedTopic || context.topic || "bilinmiyor"}.`,
        `Önerilen cevap formatı: ${answerFormat}.`,
        matched
          ? `Dataset yönlendirmesi: intent=${matched.intent || "unknown"}, lesson=${matched.lesson || "genel"}, topic=${matched.topic || "genel"}, instruction=${matched.responseInstruction || ""}`
          : "Dataset eşleşmesi yoksa öğrencinin isteğini ders odaklı sınıflandır ve uygun formatla cevap ver.",
        `Kullanıcı bağlamı: sınıf=${context.grade || "8. sınıf"}, sayfa=${context.currentPage || "derslit"}, seviye=${context.userLevel || "bilinmiyor"}.`,
        context.lastWrongQuestion ? `Son yanlış bağlamı: ${JSON.stringify(context.lastWrongQuestion).slice(0, 2000)}` : "",
        context.previousContextSummary ? `Önceki sohbet özeti: ${String(context.previousContextSummary).slice(0, 2500)}` : "",
        chunkSummary,
      ]
        .filter(Boolean)
        .join("\n"),
    },
    {
      role: "user",
      content: String(payload.message || "").slice(0, 70000),
    },
  ];
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return json(res, 405, { error: "method_not_allowed", message: "Sadece POST desteklenir." });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return json(res, 503, {
      error: "ai_temporarily_unavailable",
      message: SAFE_AI_UNAVAILABLE,
    });
  }

  try {
    const payload = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    const message = String(payload.message || "").trim();
    if (!message) return json(res, 400, { error: "empty_message", message: "Mesaj boş olamaz." });

    const maxWords = Number(payload.limits?.maxInputWords || 10000);
    const maxCharacters = Number(payload.limits?.maxInputCharacters || 70000);
    const wordCount = message.split(/\s+/).filter(Boolean).length;
    if (wordCount > maxWords || message.length > maxCharacters) {
      return json(res, 413, {
        error: "input_too_long",
        message: "Mesaj çok uzun. Lütfen metni biraz kısaltıp tekrar gönder.",
      });
    }

    const aiResponse = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0.35,
        max_tokens: 1100,
        messages: buildMessages(payload),
      }),
    });

    const data = await aiResponse.json().catch(() => ({}));
    if (!aiResponse.ok) {
      return json(res, aiResponse.status, {
        error: "ai_provider_error",
        message: SAFE_AI_UNAVAILABLE,
      });
    }

    const answer = data.choices?.[0]?.message?.content || "Derslit cevap üretemedi. Lütfen tekrar dene.";
    return json(res, 200, {
      title: payload.analysis?.intent === "greeting" ? "Derslit" : "Derslit cevabı",
      answer,
      matchedExample: payload.matchedExample || null,
      analysis: payload.analysis || null,
      usage: data.usage || null,
      source: "live_ai",
    });
  } catch {
    return json(res, 500, {
      error: "derslit_backend_error",
      message: SAFE_AI_UNAVAILABLE,
    });
  }
}
