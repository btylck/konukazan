import { createClient } from "@supabase/supabase-js";

const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const email = process.env.KONUKAZAN_TEST_EMAIL;
const password = process.env.KONUKAZAN_TEST_PASSWORD;

const required = [];
if (!url || url.includes("YOUR_PROJECT_ID")) required.push("VITE_SUPABASE_URL veya SUPABASE_URL");
if (!anonKey || anonKey.includes("YOUR_SUPABASE_ANON_KEY")) required.push("VITE_SUPABASE_ANON_KEY veya SUPABASE_ANON_KEY");
if (!email) required.push("KONUKAZAN_TEST_EMAIL");
if (!password) required.push("KONUKAZAN_TEST_PASSWORD");

if (required.length) {
  console.error(`Eksik production doğrulama env değerleri: ${required.join(", ")}`);
  console.error("Örnek PowerShell:");
  console.error("$env:VITE_SUPABASE_URL='https://xxx.supabase.co'");
  console.error("$env:VITE_SUPABASE_ANON_KEY='...'");
  console.error("$env:KONUKAZAN_TEST_EMAIL='ogrenci@example.com'");
  console.error("$env:KONUKAZAN_TEST_PASSWORD='...'");
  console.error("npm run supabase:verify");
  process.exit(1);
}

const supabase = createClient(url, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function assertOk(condition, message) {
  if (!condition) throw new Error(message);
}

const examId = `konukazan-production-smoke-${Date.now()}`;
const questionIds = Array.from({ length: 90 }, (_, index) => `smoke-question-${index + 1}`);

const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
if (authError) throw new Error(`Test kullanıcı girişi başarısız: ${authError.message}`);
assertOk(authData?.user?.id, "Auth user id alınamadı.");

const { error: profileError } = await supabase
  .from("profiles")
  .upsert({
    id: authData.user.id,
    user_id: authData.user.id,
    email,
    username: `smoke_${authData.user.id.slice(0, 8)}`,
    display_name: "KonuKazan Smoke",
    name: "KonuKazan Smoke",
    role: "student",
    grade: "8. sınıf",
    profile_completed: true,
  }, { onConflict: "id" });
if (profileError) throw new Error(`Profil upsert başarısız: ${profileError.message}`);

const { data: ensuredExam, error: ensureError } = await supabase.rpc("ensure_weekly_exam_record", {
  p_exam_id: examId,
  p_title: "KonuKazan Production Smoke",
  p_description: "Production smoke test",
  p_status: "open",
  p_start_at: new Date(Date.now() - 60_000).toISOString(),
  p_end_at: new Date(Date.now() + 3_600_000).toISOString(),
  p_duration_verbal: 4500,
  p_duration_numeric: 4800,
  p_total_questions: 90,
  p_question_version: "smoke-v1",
  p_scoring_version: "kk-lgs-estimate-v1",
  p_question_ids: questionIds,
});
if (ensureError) throw new Error(`ensure_weekly_exam_record RPC başarısız: ${ensureError.message}`);
assertOk(ensuredExam?.id === examId, "ensure_weekly_exam_record exam id döndürmedi.");
assertOk(Array.isArray(ensuredExam?.question_ids) && ensuredExam.question_ids.length === 90, "Soru kilidi question_ids eksik.");

const { data: attemptRows, error: attemptError } = await supabase
  .from("exam_attempts")
  .insert({
    user_id: authData.user.id,
    exam_id: examId,
    grade: "8. sınıf",
    lesson: "LGS",
    total: 90,
    correct: 80,
    wrong: 6,
    blank: 4,
    net: 78,
    status: "submitted",
    started_at: new Date(Date.now() - 3600_000).toISOString(),
    submitted_at: new Date().toISOString(),
    duration_used: 3600,
    session_type: "full",
    question_version: "smoke-v1",
    scoring_version: "kk-lgs-estimate-v1",
    score_estimated: 470,
    total_correct: 80,
    total_wrong: 6,
    total_blank: 4,
    total_net: 78,
    topic_scores: {},
    question_ids: questionIds,
  })
  .select("*")
  .single();
if (attemptError) throw new Error(`exam_attempts insert başarısız: ${attemptError.message}`);

const { error: rankingError } = await supabase
  .from("exam_rankings")
  .insert({
    exam_id: examId,
    user_id: authData.user.id,
    attempt_id: attemptRows.id,
    display_name: "KonuKazan Smoke",
    username: `smoke_${authData.user.id.slice(0, 8)}`,
    final_score: 470,
    total_net: 78,
    duration_used: 3600,
    rank: 1,
  });
if (rankingError) throw new Error(`exam_rankings insert başarısız: ${rankingError.message}`);

const { data: rankingRows, error: finalizeError } = await supabase.rpc("finalize_exam_rankings", { p_exam_id: examId });
if (finalizeError) throw new Error(`finalize_exam_rankings RPC başarısız: ${finalizeError.message}`);
assertOk(Array.isArray(rankingRows) && rankingRows.length >= 1, "Final ranking satırı dönmedi.");
assertOk(rankingRows.some((row) => row.user_id === authData.user.id && row.rank === 1), "Kullanıcının final rank satırı doğrulanamadı.");

const { data: ownAttempt, error: readOwnError } = await supabase
  .from("exam_attempts")
  .select("id,exam_id,status,rank_final,total_net")
  .eq("id", attemptRows.id)
  .single();
if (readOwnError) throw new Error(`Kendi attempt okuma başarısız: ${readOwnError.message}`);
assertOk(ownAttempt?.rank_final === 1, "rank_final attempt üzerine yazılmadı.");

console.log(JSON.stringify({
  status: "ok",
  userId: authData.user.id,
  examId,
  lockedQuestions: ensuredExam.question_ids.length,
  finalRank: rankingRows.find((row) => row.user_id === authData.user.id)?.rank,
  attemptRankFinal: ownAttempt.rank_final,
}, null, 2));
