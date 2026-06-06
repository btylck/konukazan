import { topics } from "../topics.js";
import { difficultyForIndex, makeQuestion } from "./helpers.js";

const grades = ["5. sınıf", "6. sınıf", "7. sınıf", "9. sınıf", "10. sınıf"];

const lessonBySubject = {
  turkce: "Türkçe",
  matematik: "Matematik",
  fen: "Fen Bilimleri",
  inkilap: "İnkılap Tarihi",
  ingilizce: "İngilizce",
  din: "Din Kültürü",
};

const gradeNotes = {
  "5. sınıf": {
    turkce: "temel anlam ve okuduğunu anlama",
    matematik: "doğal sayılar, kesirler ve temel problem",
    fen: "canlılar, kuvvet ve madde",
    inkilap: "sosyal bilgiler ve temel vatandaşlık",
    ingilizce: "basic words and daily expressions",
    din: "temel değerler ve günlük hayat",
  },
  "6. sınıf": {
    turkce: "paragraf, sözcük ve cümle yorumu",
    matematik: "oran, kesir, ondalık gösterim ve problem",
    fen: "sistemler, kuvvet ve madde",
    inkilap: "sosyal bilgiler ve kültür",
    ingilizce: "daily life, food and routines",
    din: "yardımlaşma, sorumluluk ve ahlak",
  },
  "7. sınıf": {
    turkce: "anlam, paragraf ve dil bilgisi",
    matematik: "rasyonel sayılar, oran ve cebir",
    fen: "hücre, kuvvet, enerji ve karışımlar",
    inkilap: "sosyal bilgiler, iletişim ve ekonomi",
    ingilizce: "biographies, environment and public buildings",
    din: "inanç, ibadet ve güzel ahlak",
  },
  "9. sınıf": {
    turkce: "edebiyat, metin türleri ve dil bilgisi",
    matematik: "mantık, kümeler, denklem ve fonksiyon temeli",
    fen: "fizik, kimya ve biyoloji temel kavramları",
    inkilap: "tarih bilimi ve uygarlıklar",
    ingilizce: "high school vocabulary and dialogues",
    din: "inanç ve değer yorumlama",
  },
  "10. sınıf": {
    turkce: "edebi dönem, anlatım ve yorum",
    matematik: "polinom, ikinci derece denklem ve geometri",
    fen: "basınç, karışımlar, kalıtım ve enerji",
    inkilap: "Osmanlı, dünya tarihi ve yorum",
    ingilizce: "travel, plans and comparative language",
    din: "ahlak, ibadet ve toplum ilişkisi",
  },
};

function subjectPrompt(topic, grade, number) {
  const note = gradeNotes[grade][topic.subjectId];
  const base = `${grade} ${lessonBySubject[topic.subjectId]} - ${topic.name}`;
  const variant = number % 5;

  if (topic.subjectId === "matematik") {
    const a = number + grade.charCodeAt(0);
    const b = (number % 9) + 3;
    const correct = String(a + b);
    return {
      questionText: `${base}: Bir öğrenci ${a} sayısına ${b} ekliyor. Bu ${note} kazanımına göre sonuç kaçtır?`,
      options: [correct, String(a - b), String(a * b), String(a + b + 2)],
      correctAnswer: correct,
      explanation: `${a} + ${b} = ${correct}. Bu soru ${grade} düzeyinde işlem ve problem okuma becerisini ölçer.`,
    };
  }

  if (topic.subjectId === "fen") {
    const correct = variant < 2 ? "Gözlem yapıp kanıtla açıklamak" : "Değişkenleri karşılaştırmak";
    return {
      questionText: `${base}: ${note} konusunda güvenilir sonuca ulaşmak isteyen öğrenci ne yapmalıdır?`,
      options: [correct, "Tahminini kanıtsız doğru kabul etmek", "Sadece tek örneğe bakmak", "Sonucu konu dışı bilgiyle seçmek"],
      correctAnswer: correct,
      explanation: `Fen sorularında doğru sonuç, gözlem, kanıt ve değişken kontrolüyle bulunur. Bu kazanım ${grade} seviyesine uygundur.`,
    };
  }

  if (topic.subjectId === "ingilizce") {
    const correct = variant < 2 ? "Can you repeat that, please?" : "I agree with you.";
    return {
      questionText: `${base}: Which sentence is suitable for a polite classroom dialogue about ${note}?`,
      options: [correct, "Give me your password.", "I never listen to you.", "This table is dangerous."],
      correctAnswer: correct,
      explanation: `The correct option is polite and meaningful in a classroom dialogue. It matches ${grade} English level.`,
    };
  }

  if (topic.subjectId === "din") {
    const correct = variant < 3 ? "Verilen mesajı günlük hayatla ilişkilendirmek" : "Kavramı örnekteki davranışla açıklamak";
    return {
      questionText: `${base}: ${note} konulu bir soruda öğrenciden hangi beceri beklenir?`,
      options: [correct, "Metindeki tek kelimeye bakarak karar vermek", "Soruda verilmeyen bir hükmü cevap saymak", "En uzun seçeneği doğru kabul etmek"],
      correctAnswer: correct,
      explanation: `Din Kültürü sorularında doğru cevap, verilen mesajın günlük hayat ve değerlerle ilişkisinden çıkarılır.`,
    };
  }

  if (topic.subjectId === "inkilap") {
    const correct = variant < 3 ? "Neden-sonuç ilişkisi kurmak" : "Kaynağı dikkatle yorumlamak";
    return {
      questionText: `${base}: ${note} konulu bir soruda öğrenciden sadece ezber değil hangi beceri beklenir?`,
      options: [correct, "Tarihi olayları rastgele sıralamak", "Kaynakları yok saymak", "Soruyu okumadan cevaplamak"],
      correctAnswer: correct,
      explanation: `Sosyal bilgiler ve tarih sorularında olaylar arasında bağlantı kurmak ve kaynağı yorumlamak önemlidir.`,
    };
  }

  const correct = variant < 2 ? "Metinden kanıt bulmak" : "Ana düşünceyi belirlemek";
  return {
    questionText: `${base}: ${note} becerisini ölçen bir paragraf sorusunda ilk yapılması gereken nedir?`,
    options: [correct, "Seçenekleri okumadan işaretlemek", "Metindeki tüm kelimeleri ezberlemek", "Sadece en uzun seçeneği seçmek"],
    correctAnswer: correct,
    explanation: `Türkçe sorularında cevap, metindeki ipuçları ve soru kökü birlikte değerlendirilerek bulunur.`,
  };
}

export function buildGradeQuestions(minimumPerTopic = 100) {
  const questions = [];
  grades.forEach((grade) => {
    topics.forEach((topic) => {
      for (let index = 0; index < minimumPerTopic; index += 1) {
        const number = index + 1;
        const prompt = subjectPrompt(topic, grade, number);
        questions.push(makeQuestion({
          id: `grade-${grade.replace(/\D/g, "")}-${topic.id}-${String(number).padStart(3, "0")}`,
          grade,
          lesson: lessonBySubject[topic.subjectId],
          topicId: topic.id,
          topic: topic.name,
          difficulty: difficultyForIndex(index),
          questionText: `${prompt.questionText} (${number})`,
          options: prompt.options,
          correctAnswer: prompt.correctAnswer,
          explanation: prompt.explanation,
        }));
      }
    });
  });
  return questions;
}
