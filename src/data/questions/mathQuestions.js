import { difficultyForIndex, makeQuestion } from "./helpers.js";

const topicPlan = [
  ["carpanlar-katlar", "Çarpanlar ve Katlar", 9],
  ["uslu-ifadeler", "Üslü İfadeler", 9],
  ["karekoklu-ifadeler", "Kareköklü İfadeler", 9],
  ["veri-analizi", "Veri Analizi", 9],
  ["basit-olasilik", "Basit Olasılık", 9],
  ["cebirsel-ifadeler", "Cebirsel İfadeler", 9],
  ["esitsizlikler", "Eşitsizlikler", 9],
  ["dogrusal-denklemler", "Doğrusal Denklemler", 9],
  ["ucgenler", "Üçgenler", 9],
  ["donusum-geometrisi", "Dönüşüm Geometrisi", 10],
  ["geometrik-cisimler", "Geometrik Cisimler", 9],
];

function distractors(correct) {
  return [correct, correct + 1, Math.max(0, correct - 1), correct + 3].map(String);
}

function buildMathQuestion(topicId, topic, localIndex, globalIndex) {
  const n = localIndex + 2;
  const difficulty = difficultyForIndex(globalIndex);
  const base = {
    id: `matematik-${String(globalIndex + 1).padStart(3, "0")}`,
    lesson: "Matematik",
    topicId,
    topic,
    difficulty,
  };

  if (topic === "Çarpanlar ve Katlar") {
    const a = 18 + n;
    const b = 24 + n * 2;
    const ebob = n % 3 === 0 ? 6 : n % 2 === 0 ? 4 : 3;
    return makeQuestion({ ...base, questionText: `${a} ve ${b} sayıları için ortak bölenlerle ilgili verilenlerden hangisi doğrudur?`, options: [`En büyük ortak bölen ${ebob} olabilir.`, "İki sayı aralarında asaldır.", "Ortak bölenleri yoktur.", "EBOB her zaman büyük sayıdır."], correctAnswer: `En büyük ortak bölen ${ebob} olabilir.`, explanation: "Ortak bölenler iki sayıyı da kalansız bölen sayılardır; EBOB ortak bölenlerin en büyüğüdür." });
  }
  if (topic === "Üslü İfadeler") {
    const exponent = localIndex + 2;
    const value = 2 ** exponent;
    return makeQuestion({ ...base, questionText: `2^${exponent} işleminin sonucu kaçtır?`, options: distractors(value), correctAnswer: String(value), explanation: `2^${exponent}, ${exponent} tane 2'nin çarpımıdır ve sonuç ${value} olur.` });
  }
  if (topic === "Kareköklü İfadeler") {
    const root = n + 3;
    return makeQuestion({ ...base, questionText: `√${root * root} işleminin sonucu kaçtır?`, options: distractors(root), correctAnswer: String(root), explanation: `${root} x ${root} = ${root * root} olduğu için karekök ${root} olur.` });
  }
  if (topic === "Veri Analizi") {
    const values = [n + 3, n + 5, n + 7, n + 9];
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    return makeQuestion({ ...base, questionText: `${values.join(", ")} veri grubunun aritmetik ortalaması kaçtır?`, options: distractors(average), correctAnswer: String(average), explanation: `Veriler toplanıp veri sayısına bölünür: ${values.reduce((s, v) => s + v, 0)} / 4 = ${average}.` });
  }
  if (topic === "Basit Olasılık") {
    const red = n;
    const blue = n + 3;
    const total = red + blue;
    return makeQuestion({ ...base, questionText: `Bir torbada ${red} kırmızı ve ${blue} mavi bilye vardır. Rastgele seçilen bilyenin kırmızı olma olasılığı nedir?`, options: [`${red}/${total}`, `${blue}/${total}`, `1/${total}`, `${total}/${red}`], correctAnswer: `${red}/${total}`, explanation: `İstenen durum ${red}, tüm durum ${total} olduğu için olasılık ${red}/${total} olur.` });
  }
  if (topic === "Cebirsel İfadeler") {
    const x = n;
    const result = 3 * x + 5;
    return makeQuestion({ ...base, questionText: `x = ${x} için 3x + 5 ifadesinin değeri kaçtır?`, options: distractors(result), correctAnswer: String(result), explanation: `3.${x} + 5 = ${3 * x} + 5 = ${result}.` });
  }
  if (topic === "Eşitsizlikler") {
    const limit = n + 5;
    return makeQuestion({ ...base, questionText: `x < ${limit} eşitsizliğini sağlayan en büyük tam sayı kaçtır?`, options: [String(limit - 1), String(limit), String(limit + 1), "0"], correctAnswer: String(limit - 1), explanation: `${limit}'ten küçük en büyük tam sayı ${limit - 1}'dir.` });
  }
  if (topic === "Doğrusal Denklemler") {
    const x = n + 1;
    const constant = n;
    const result = 2 * x + constant;
    return makeQuestion({ ...base, questionText: `2x + ${constant} = ${result} denkleminde x kaçtır?`, options: distractors(x), correctAnswer: String(x), explanation: `Önce ${constant} çıkarılır: 2x = ${2 * x}. İkiye bölünür: x = ${x}.` });
  }
  if (topic === "Üçgenler") {
    const a = n + 3;
    const b = n + 4;
    const c = n + 5;
    return makeQuestion({ ...base, questionText: `Kenar uzunlukları ${a}, ${b}, ${c} cm olan üçgenin çevresi kaç cm'dir?`, options: distractors(a + b + c), correctAnswer: String(a + b + c), explanation: `Üçgende çevre tüm kenarların toplamıdır: ${a}+${b}+${c}=${a + b + c}.` });
  }
  if (topic === "Dönüşüm Geometrisi") {
    return makeQuestion({ ...base, questionText: `A(${n}, ${n + 2}) noktası x eksenine göre yansıtılırsa yeni nokta hangisidir?`, options: [`A'(${n}, -${n + 2})`, `A'(-${n}, ${n + 2})`, `A'(-${n}, -${n + 2})`, `A'(${n + 2}, ${n})`], correctAnswer: `A'(${n}, -${n + 2})`, explanation: "x eksenine göre yansımada x aynı kalır, y işaret değiştirir." });
  }
  const edge = n + 2;
  return makeQuestion({ ...base, questionText: `Bir küpün bir ayrıtı ${edge} cm ise hacmi kaç cm³'tür?`, options: distractors(edge ** 3), correctAnswer: String(edge ** 3), explanation: `Küpün hacmi ayrıtın küpüdür: ${edge}³ = ${edge ** 3}.` });
}

let globalIndex = 0;
export const mathQuestions = topicPlan.flatMap(([topicId, topic, count]) =>
  Array.from({ length: count }, (_, localIndex) => buildMathQuestion(topicId, topic, localIndex, globalIndex++)),
);
