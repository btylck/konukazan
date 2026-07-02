import { getCourseReviewTopicContent } from "./courseReviews";
import { getTopicContent } from "./topicContents";
import { topics } from "./topics";

function fallbackExample(content) {
  return {
    caseText: content.exampleBox || content.summary || content.intro || content.topic,
    explanation: content.lgsTip || "",
  };
}

function cardsFromTopicContent(topic) {
  const content = getCourseReviewTopicContent(topic) || getTopicContent(topic.id);
  const examples = content.examples?.length ? content.examples : [fallbackExample(content)];
  const firstExample = examples[0];
  const secondExample = examples[1] || firstExample;
  const firstCheck = content.quickCheckQuestions?.[0] || content.quickCheck || {
    question: `${content.topic} konusunda en önemli nokta nedir?`,
    answer: content.keyRules?.[0] || content.summary || "Konu özetindeki ana kuralı uygulamak.",
  };
  const keyRules = content.keyRules?.length ? content.keyRules : content.keyPoints || [];

  return [
    {
      type: "lesson",
      title: content.title || `${content.topic} konu tekrarı`,
      text: content.summary || content.intro,
      example: firstExample.caseText,
      note: firstExample.explanation,
    },
    {
      type: "lesson",
      title: "Kısa anlatım",
      text: content.definition || content.summary || content.intro,
      example: secondExample.caseText,
      note: secondExample.explanation,
    },
    ...keyRules.slice(0, 3).map((rule, index) => ({
      type: "lesson",
      title: `Madde ${index + 1}`,
      text: rule,
      example: examples[index % examples.length].caseText,
      note: examples[index % examples.length].explanation,
    })),
    {
      type: "lesson",
      title: "Örnek kutusu",
      text: content.exampleBox || firstExample.caseText,
      example: content.lgsTip || "LGS sorusunda örneği soru köküyle birlikte değerlendir.",
      note: content.commonMistake ? `Yaygın hata: ${content.commonMistake}` : "",
    },
    {
      type: "lesson",
      title: "LGS ipucu",
      text: content.lgsTip || content.examTips?.[0] || "Doğru seçenek kadar çeldiricilerin neden yanlış olduğunu da kontrol et.",
      example: content.commonMistake ? `Yaygın hata: ${content.commonMistake}` : "",
      note: "İpucunu uyguladıktan sonra mini kontrol sorusuna geç.",
    },
    {
      type: "question",
      title: "Mini kontrol",
      text: firstCheck.question,
      example: content.topic,
      options: [firstCheck.answer, "Sadece ilk seçeneğe bakmak"],
      correctAnswer: firstCheck.answer,
      explanation: firstCheck.answer,
    },
    {
      type: "summary",
      title: "Mini özet",
      text: content.miniSummary || content.summary,
    },
    {
      type: "startQuiz",
      title: "Teste geçiş önerisi",
      text: `${content.topic} için önce 5 soruluk hızlı testi çöz. Sonra zor ve LGS tarzı sorularla konuyu pekiştir.`,
    },
  ];
}

export const lessons = Object.fromEntries(
  topics.map((topic) => [
    topic.id,
    {
      id: `${topic.id}-lesson`,
      topicId: topic.id,
      title: topic.name,
      cards: cardsFromTopicContent(topic),
    },
  ]),
);

export const topicTasks = [
  { id: "mini-anlatim", title: "Mini anlatım", description: "Konuyu kart kart öğren.", xp: 20, minutes: 4 },
  { id: "orneklerle-ogren", title: "Örneklerle öğren", description: "3 örnek üzerinden pekiştir.", xp: 25, minutes: 5 },
  { id: "kolay-test", title: "Seçici test", description: "Isınma yerine doğrudan LGS tarzı sorular çöz.", xp: 35, minutes: 6 },
  { id: "orta-test", title: "Yeni nesil test", description: "Kazanımı yorum gerektiren sorularla pekiştir.", xp: 50, minutes: 8 },
  { id: "zor-test", title: "Zor final testi", description: "Dikkat isteyen seçici sorular.", xp: 75, minutes: 10 },
  { id: "yanlis-avi", title: "Yanlış avı", description: "Eski yanlışlarını temizle.", xp: 45, minutes: 6 },
  { id: "konu-finali", title: "Konu finali", description: "Konuyu tamamla, rozet aç.", xp: 150, minutes: 15 },
];
