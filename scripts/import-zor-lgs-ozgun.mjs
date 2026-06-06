import fs from "node:fs";
import { topics } from "../src/data/topics.js";

const sourcePath = "C:/Users/batuy/Downloads/konukazan_8sinif_lgs_zor_ozgun_600_soru.json";
const outputPath = "src/data/questions/zorLgsOzgunQuestions.js";
const source = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
const raw = source.questions || [];

const normalizeKey = (value) => String(value || "")
  .toLocaleLowerCase("tr")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/\u0131/g, "i")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");

const topicMap = new Map(topics.map((topic) => [normalizeKey(topic.name), topic]));
const topicAliases = {
  "paragrafta-yapi": "paragrafta-anlam",
  "cumlenin-ogeleri": "cumle-turleri",
  "basit-olaylarin-olasiligi": "basit-olasilik",
  kalitim: "dna-genetik-kod",
  "mutasyon-modifikasyon-adaptasyon": "dna-genetik-kod",
  "periyodik-sistem": "madde-endustri",
  "fiziksel-ve-kimyasal-degisimler": "madde-endustri",
  "kimyasal-tepkimeler": "madde-endustri",
  "asitler-ve-bazlar": "madde-endustri",
  "kurtulus-savasi-cepheleri": "milli-mucadele",
  "cagdas-turkiye-yolunda-adimlar": "ataturkculuk",
  "demokratiklesme-cabalari": "demokratiklesme",
  "ataturk-ilkeleri": "ataturkculuk",
  "ataturk-donemi-dis-politika": "dis-politika",
  "ataturk-un-olumu-ve-sonrasi": "ataturkun-olumu",
  tevekkul: "kader-inanci",
  "irade-ve-sorumluluk": "kader-inanci",
  "paylasma-ve-yardimlasma": "zekat-sadaka",
};

const lessonUnit = {
  "Türkçe": "8. Sınıf Türkçe",
  "Matematik": "8. Sınıf Matematik",
  "Fen Bilimleri": "8. Sınıf Fen Bilimleri",
  "T.C. İnkılap Tarihi": "8. Sınıf T.C. İnkılap Tarihi",
  "İngilizce": "8. Sınıf İngilizce",
  "Din Kültürü": "8. Sınıf Din Kültürü",
};

function topicFor(question) {
  const slug = normalizeKey(question.topic);
  const matched = topicMap.get(slug);
  if (matched) return matched;
  const aliasId = topicAliases[slug];
  return topics.find((topic) => topic.id === aliasId) || null;
}

function optionText(option) {
  return typeof option === "string" ? option : String(option?.text || "");
}

function correctText(question, options) {
  if (question.correctText) return question.correctText;
  if (Number.isInteger(question.answerIndex) && options[question.answerIndex]) return options[question.answerIndex];
  const byKey = (question.options || []).find((option) => option?.key === question.answer);
  if (byKey) return optionText(byKey);
  return options[0] || "";
}

const normalized = raw.map((question, index) => {
  const topic = topicFor(question);
  const options = (question.options || []).map(optionText);
  const correctAnswer = correctText(question, options);
  const correctAnswerLabel = question.answer || String.fromCharCode(65 + Math.max(0, options.indexOf(correctAnswer)));
  const explanation = question.explanation || "Doğru cevaba ulaşmak için soru kökündeki kazanımı seçeneklerle karşılaştır.";
  const optionExplanations = Object.fromEntries(options.map((option) => [
    option,
    option === correctAnswer ? `Doğru cevap. ${explanation}` : "Yanlış. Bu seçenek soru kökündeki bilgiyle uyumlu değildir.",
  ]));

  return {
    id: `zor_lgs_ozgun-${question.id || String(index + 1).padStart(3, "0")}`,
    packageId: "zor_lgs_ozgun",
    grade: "8. sınıf",
    lesson: question.lesson,
    unit: lessonUnit[question.lesson] || "8. Sınıf LGS",
    topic: question.topic,
    topicId: topic?.id || normalizeKey(question.topic),
    kazanım: `${question.topic} konusunda zor LGS tarzı çıkarım yapar.`,
    learningOutcome: `${question.topic} konusunda zor LGS tarzı çıkarım yapar.`,
    difficulty: "zor",
    difficultyLabel: "Zor",
    questionText: question.question,
    question: question.question,
    options,
    answer: question.answer,
    answerIndex: Number.isInteger(question.answerIndex) ? question.answerIndex : Math.max(0, options.indexOf(correctAnswer)),
    correctAnswer,
    correctAnswerLabel,
    explanation,
    detailedSolution: explanation,
    optionExplanations,
    estimatedTime: 90,
    averageSolveTimeSec: 90,
    xpReward: 30,
    skillTags: Array.from(new Set([...(question.tags || []), "zor_lgs_ozgun", "original_lgs_style", "zor"])),
    tags: Array.from(new Set([...(question.tags || []), "zor_lgs_ozgun"])),
    sourceType: "original_lgs_style",
    sourcePackage: "zor_lgs_ozgun",
    isOriginal: true,
    examFocus: question.examFocus || "LGS",
    editorStatus: "Onaylandı",
    contentStatus: "Yayında",
    examTip: "Zor LGS tarzı sorularda önce soru kökünü netleştir, sonra çeldiricileri kanıtla ele.",
  };
});

const body = `// Auto-generated from konukazan_8sinif_lgs_zor_ozgun_600_soru.json.\n// Package: zor_lgs_ozgun\n\nexport const zorLgsOzgunQuestions = ${JSON.stringify(normalized, null, 2)};\n\nexport const zorLgsOzgunQuestionStats = ${JSON.stringify(source.stats || {}, null, 2)};\n`;
fs.writeFileSync(outputPath, body, "utf8");

const perLesson = normalized.reduce((acc, question) => {
  acc[question.lesson] = (acc[question.lesson] || 0) + 1;
  return acc;
}, {});

console.log(JSON.stringify({
  outputPath,
  total: normalized.length,
  perLesson,
  unmatchedTopicIds: normalized.filter((question) => !topics.some((topic) => topic.id === question.topicId)).length,
}, null, 2));
