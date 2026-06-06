import fs from "node:fs";
import path from "node:path";
import { allQuestions } from "../src/data/questions/index.js";

function answerDistribution(questions) {
  const counts = { A: 0, B: 0, C: 0, D: 0, missing: 0 };
  for (const question of questions) {
    const index = question.options?.indexOf(question.correctAnswer);
    if (index < 0) counts.missing += 1;
    else counts[["A", "B", "C", "D"][index]] += 1;
  }
  return counts;
}

function assertBalanced(counts, total) {
  const expected = total / 4;
  const tolerance = Math.max(18, total * 0.08);
  for (const key of ["A", "B", "C", "D"]) {
    if (Math.abs(counts[key] - expected) > tolerance) {
      throw new Error(`Cevap dağılımı dengesiz: ${key}=${counts[key]}, beklenen yaklaşık ${Math.round(expected)}.`);
    }
  }
  if (counts.missing) throw new Error(`Doğru cevabı seçeneklerde olmayan soru sayısı: ${counts.missing}`);
}

function chunkSummary() {
  const assetsDir = path.resolve("dist/assets");
  if (!fs.existsSync(assetsDir)) return [];
  return fs.readdirSync(assetsDir)
    .filter((file) => file.endsWith(".js"))
    .map((file) => {
      const sizeKb = fs.statSync(path.join(assetsDir, file)).size / 1024;
      return { file, sizeKb: Number(sizeKb.toFixed(1)) };
    })
    .sort((a, b) => b.sizeKb - a.sizeKb);
}

const distribution = answerDistribution(allQuestions);
assertBalanced(distribution, allQuestions.length);

const lessonCounts = allQuestions.reduce((map, question) => {
  map[question.lesson] = (map[question.lesson] || 0) + 1;
  return map;
}, {});

console.log(JSON.stringify({
  status: "ok",
  questionTotal: allQuestions.length,
  answerDistribution: distribution,
  lessonCounts,
  largestChunks: chunkSummary().slice(0, 8),
}, null, 2));
