const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const FEEDBACK_EMAIL = Deno.env.get("FEEDBACK_TO_EMAIL") || "konukazan@gmail.com";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

function sanitize(value: unknown, max = 1200) {
  return String(value || "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, max);
}

function safeJson(data: unknown) {
  return JSON.stringify(data, null, 2);
}

function subjectFor(payload: any) {
  const target = payload?.question || payload?.content || {};
  const lesson = target.lesson || "Genel";
  const topic = target.topic || "İçerik";
  const type = payload?.type || "other";
  return `KonuKazan Geri Bildirimi - ${lesson} / ${topic} / ${type}`;
}

function htmlFor(payload: any) {
  const q = payload.question || {};
  const content = payload.content || {};
  const page = payload.page || {};
  const user = payload.user || {};
  const test = payload.test || {};
  const options = q.options || {};
  return `
    <h2>KonuKazan Geri Bildirimi</h2>
    <p><b>Sorun türü:</b> ${sanitize(payload.type, 80)}</p>
    <p><b>Kullanıcı mesajı:</b><br>${sanitize(payload.message).replace(/\n/g, "<br>")}</p>
    <p><b>Kullanıcı önerisi:</b><br>${sanitize(payload.userSuggestion, 500).replace(/\n/g, "<br>")}</p>
    <hr>
    <h3>Soru Bilgisi</h3>
    <p><b>Ders:</b> ${sanitize(q.lesson, 120)}</p>
    <p><b>Konu:</b> ${sanitize(q.topic, 120)}</p>
    <p><b>Kazanım:</b> ${sanitize(q.learningOutcome, 240)}</p>
    <p><b>Zorluk:</b> ${sanitize(q.difficulty, 80)}</p>
    <p><b>Soru ID:</b> ${sanitize(q.id, 120)}</p>
    <p><b>LGS tarzı mı:</b> ${q.isLgsStyle ? "Evet" : "Hayır / bilinmiyor"}</p>
    <p><b>Onay durumu:</b> ${sanitize(q.approvalStatus, 80)}</p>
    <p><b>Bildirim sayısı:</b> ${Number(q.reportCount || 0)}</p>
    <p><b>Soru metni:</b><br>${sanitize(q.questionText, 3000).replace(/\n/g, "<br>")}</p>
    <p><b>Şıklar:</b></p>
    <ul>
      ${Object.entries(options).map(([key, value]) => `<li><b>${sanitize(key, 4)}:</b> ${sanitize(value, 1000)}</li>`).join("")}
    </ul>
    <p><b>Sistemdeki doğru cevap:</b> ${sanitize(q.correctAnswer, 1000)}</p>
    <p><b>Açıklama:</b><br>${sanitize(q.explanation, 3000).replace(/\n/g, "<br>")}</p>
    <hr>
    <h3>Konu Anlatımı / İçerik</h3>
    <p><b>İçerik türü:</b> ${sanitize(content.kind, 80)}</p>
    <p><b>Ders:</b> ${sanitize(content.lesson, 120)}</p>
    <p><b>Konu:</b> ${sanitize(content.topic, 120)}</p>
    <p><b>Özet:</b><br>${sanitize(content.summary, 1000).replace(/\n/g, "<br>")}</p>
    <p><b>Önemli noktalar:</b> ${sanitize(safeJson(content.keyPoints || []), 2000)}</p>
    <p><b>Örnek:</b> ${sanitize(content.example, 1000)}</p>
    <p><b>LGS ipucu:</b> ${sanitize(content.lgsTip, 1000)}</p>
    <p><b>Yaygın hata:</b> ${sanitize(content.commonMistake, 1000)}</p>
    <p><b>Mini kontrol:</b> ${sanitize(content.quickCheck, 1000)}</p>
    <hr>
    <p><b>Test türü:</b> ${sanitize(test.testType, 120)}</p>
    <p><b>Soru sırası:</b> ${Number(test.currentQuestionIndex || 0) + 1} / ${Number(test.totalQuestions || 0)}</p>
    <p><b>Kullanıcı:</b> ${sanitize(user.displayName || user.username, 120)} (${sanitize(user.email, 160)}) - ${sanitize(user.userId, 160)}</p>
    <p><b>Sayfa:</b> ${sanitize(page.url, 500)}</p>
    <p><b>Tema:</b> ${sanitize(page.theme, 40)}</p>
    <p><b>Ekran:</b> ${Number(page.screenWidth || 0)}x${Number(page.screenHeight || 0)}</p>
    <p><b>Tarih:</b> ${sanitize(payload.createdAt, 80)}</p>
    <details><summary>Payload JSON</summary><pre>${sanitize(safeJson(payload), 12000)}</pre></details>
  `;
}

async function saveReport(payload: any) {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return false;
  const q = payload.question || {};
  const content = payload.content || {};
  const user = payload.user || {};
  const page = payload.page || {};
  const test = payload.test || {};
  await fetch(`${SUPABASE_URL}/rest/v1/feedback_reports`, {
    method: "POST",
    headers: {
      apikey: SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      user_id: user.userId || null,
      user_email: user.email || null,
      type: payload.type,
      message: payload.message,
      user_suggestion: payload.userSuggestion || null,
      lesson: q.lesson || content.lesson || null,
      topic: q.topic || content.topic || null,
      question_id: q.id || null,
      question_text: q.questionText || content.summary || null,
      correct_answer: q.correctAnswer || null,
      test_type: test.testType || content.kind || null,
      page_url: page.url || null,
      theme: page.theme || null,
      screen_width: page.screenWidth || null,
      screen_height: page.screenHeight || null,
      status: "new",
    }),
  }).catch(() => null);
  return true;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });
  }

  try {
    const payload = await request.json();
    payload.message = sanitize(payload.message);
    payload.userSuggestion = sanitize(payload.userSuggestion, 500);

    if (!payload.message) {
      return Response.json({ error: "Lütfen sorunu kısaca açıkla." }, { status: 400, headers: corsHeaders });
    }
    if (payload.message.length < 10) {
      return Response.json({ error: "Geri bildirim en az 10 karakter olmalı." }, { status: 400, headers: corsHeaders });
    }
    if (payload.message.length > 1200) {
      return Response.json({ error: "Geri bildirim çok uzun." }, { status: 400, headers: corsHeaders });
    }

    const stored = await saveReport(payload);

    if (!RESEND_API_KEY) {
      return Response.json({ ok: true, stored, mailed: false }, { headers: corsHeaders });
    }

    const mailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: Deno.env.get("FEEDBACK_FROM_EMAIL") || "KonuKazan <onboarding@resend.dev>",
        to: [FEEDBACK_EMAIL],
        subject: subjectFor(payload),
        html: htmlFor(payload),
      }),
    });

    if (!mailResponse.ok) {
      return Response.json({ ok: true, stored, mailed: false }, { headers: corsHeaders });
    }

    return Response.json({ ok: true, stored, mailed: true }, { headers: corsHeaders });
  } catch (error) {
    return Response.json({ error: error?.message || "Geri bildirim gönderilemedi." }, { status: 500, headers: corsHeaders });
  }
});
