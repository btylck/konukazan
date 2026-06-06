export const xpByDifficulty = {
  Kolay: 10,
  Orta: 20,
  Zor: 35,
  LGS: 45,
};

export function difficultyForIndex(index) {
  if (index < 35) return "Kolay";
  if (index < 75) return "Orta";
  return "Zor";
}

function qualityProfile({ id, lesson, topic, difficulty, correctAnswer, options }) {
  const seed = seedToNumber(id);
  const difficultyScore = difficulty === "Kolay" ? 0.42 : difficulty === "Orta" ? 0.58 : 0.74;
  const distractors = options.filter((option) => option !== correctAnswer);
  const mostSelectedWrong = distractors[seed % Math.max(1, distractors.length)] || distractors[0] || "Çeldirici yok";
  return {
    learningOutcome: `${lesson} · ${topic} kazanımını ölçer.`,
    discriminativeScore: Number((difficultyScore + ((seed % 17) / 100)).toFixed(2)),
    estimatedCorrectRate: difficulty === "Kolay" ? 0.72 : difficulty === "Orta" ? 0.54 : 0.36,
    averageSolveTimeSec: difficulty === "Kolay" ? 55 + (seed % 20) : difficulty === "Orta" ? 85 + (seed % 30) : 125 + (seed % 45),
    mostSelectedWrong,
    editorStatus: "Onaylandı",
    contentStatus: "Yayında",
    examTip: "Önce soru kökünü işaretle, sonra seçenekleri kanıtla ele.",
    wrongOptionAnalysis: Object.fromEntries(
      distractors.map((option, index) => [
        option,
        index === 0 ? "Sık seçilen çeldirici; konu kavramı karıştırıldığında işaretlenir." : "Bu seçenek soru kökündeki bilgiyi tam karşılamaz.",
      ])
    ),
  };
}

export function makeQuestion({ id, lesson, topicId, topic, difficulty, questionText, options, correctAnswer, explanation, grade = "8. sınıf", quality }) {
  const normalizedOptions = Array.from(new Set([correctAnswer, ...options.filter((option) => option !== correctAnswer)]));
  const fallbackOptions = ["Bu bilgiyle çıkarılamaz", "Yalnız I", "I ve II", "Hepsi"];
  for (const option of fallbackOptions) {
    if (normalizedOptions.length >= 4) break;
    if (!normalizedOptions.includes(option)) normalizedOptions.push(option);
  }
  const normalizedFirstFour = normalizedOptions.slice(0, 4);
  const shuffledOptions = seededShuffle(normalizedFirstFour, id);
  const qualityData = quality || qualityProfile({ id, lesson, topic, difficulty, correctAnswer, options: normalizedFirstFour });
  return {
    id,
    lesson,
    topicId,
    topic,
    grade,
    difficulty,
    questionText,
    options: shuffledOptions,
    correctAnswer,
    explanation,
    detailedSolution: explanation,
    learningOutcome: qualityData.learningOutcome,
    discriminativeScore: qualityData.discriminativeScore,
    estimatedCorrectRate: qualityData.estimatedCorrectRate,
    averageSolveTimeSec: qualityData.averageSolveTimeSec,
    mostSelectedWrong: qualityData.mostSelectedWrong,
    editorStatus: qualityData.editorStatus,
    contentStatus: qualityData.contentStatus,
    examTip: qualityData.examTip,
    wrongOptionAnalysis: qualityData.wrongOptionAnalysis,
    optionExplanations: Object.fromEntries(
      normalizedFirstFour.map((option) => [
        option,
        option === correctAnswer ? "Doğru seçenek; soru kökündeki kazanımı tam karşılar." : qualityData.wrongOptionAnalysis?.[option] || "Bu seçenek soru kökündeki bilgiyi tam karşılamaz.",
      ])
    ),
    sourceType: "legacy_practice",
    isOriginal: true,
    estimatedTime: qualityData.averageSolveTimeSec,
    skillTags: [lesson, topic, difficulty],
    xpReward: xpByDifficulty[difficulty],
  };
}

function seedToNumber(seed) {
  const text = String(seed ?? Date.now());
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) || 1;
}

export function seededShuffle(items, seed = Date.now()) {
  const shuffled = [...items];
  let value = seedToNumber(seed);
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    value = (value * 9301 + 49297) % 233280;
    const target = Math.floor((value / 233280) * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

export function uniqueById(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}
