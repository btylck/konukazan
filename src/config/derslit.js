import { getAccessToken } from "../lib/supabaseAuth";

const DATASET_URL = "/data/derslitDataset.json";
const EXTRA_DATASET_URL = "/data/derslitExtraDatasetV3.json";

let datasetCache = null;
let datasetPromise = null;

export const derslitConfig = {
  feature: "Derslit",
  version: "3.0.0",
  systemPrompt:
    "Sen KonuKazan içindeki Derslit adlı gerçek öğrenci yardımcı yapay zekasısın. 8. sınıf/LGS seviyesinde Türkçe, kısa, net ve öğretici cevap ver. Selamlaşmaya cevap ver ama öğrenciyi derse yönlendir. Ders sorularında sadece cevabı söyleme; mantığı öğret.",
  inputLimits: {
    maxInputWords: 10000,
    softWarningWords: 8500,
    maxInputCharacters: 70000,
    softWarningCharacters: 60000,
    minInputCharacters: 2,
    emptyMessageBlocked: true,
    counterText: "{words}/10000 kelime - {characters}/70000 karakter",
    limitExceededMessage:
      "Mesajın çok uzun. En fazla 10.000 kelime yazabilirsin. Lütfen metni biraz kısalt veya parçalara böl.",
    softWarningMessage:
      "Mesajın çok uzadı. Derslit daha iyi cevap verebilmek için metni parçalara ayırmanı önerebilir.",
    emptyMessage: "Lütfen önce bir soru yaz.",
    tooShort: "Sorunu biraz daha açık yazar mısın?",
  },
  longMessageHandling: {
    enabled: true,
    strategy: "chunk_and_summarize_context",
    chunkSizeWords: 1800,
    chunkOverlapWords: 120,
    maxChunks: 8,
    summarizeBeforeSendingToModel: true,
    preserveOriginalUserTextInUI: true,
    backendOnlyProcessing: true,
    frontendShouldNotCallAIProviderDirectly: true,
    endpoint: "/api/derslit",
  },
  answerStyle: {
    tone: "arkadaş gibi ama ciddi",
    formats: {
      greeting: ["Kısa selam", "Ders odaklı yönlendirme", "Örnek komut"],
      explain_topic: ["Kısa tanım", "Basit örnek", "LGS ipucu", "Yaygın hata", "Mini soru"],
      solve_question: ["Soru kökü", "Gerekli bilgi", "Adım adım çözüm", "Doğru cevap", "Benzer mini soru"],
      explain_mistake: ["Hatan nerede?", "Neden yanlış?", "Doğru kural", "Kısa örnek", "Benzer soru"],
      ask_quiz: ["5 soru", "A/B/C/D seçenekleri", "Cevap anahtarı", "Kısa açıklama"],
      summarize: ["Kısa özet", "Anahtar kavramlar", "Sınavda dikkat", "3 maddelik tekrar"],
      study_plan: ["10 dakikalık plan", "20 dakikalık plan", "3 günlük plan"],
      simplify: ["Kolay kelimeler", "Günlük örnek", "Mini kontrol sorusu"],
      harder: ["Seçici anlatım", "LGS tarzı soru", "Çeldirici açıklaması", "Sınav tuzağı"],
      lgs_question: ["LGS tarzı soru", "A/B/C/D seçenekleri", "Çeldirici açıklaması", "Sınav tuzağı"],
    },
  },
  datasetStats: {
    totalTrainingExamples: 20000,
    source: "derslit_10000_girdi_cevap_dataset.json",
    extraSource: "derslit_10000_ek_kelime_calisma_dataset_v3.json",
    publicUrl: DATASET_URL,
    extraPublicUrl: EXTRA_DATASET_URL,
  },
};

const greetingWords = [
  "merhaba",
  "selam",
  "sa",
  "slm",
  "mrb",
  "hey",
  "naber",
  "nasılsın",
  "nasilsin",
  "iyi misin",
  "günaydın",
  "gunaydin",
  "iyi akşamlar",
  "iyi aksamlar",
  "iyi geceler",
  "derslit",
  "burada mısın",
  "burada misin",
  "yardım eder misin",
  "yardim eder misin",
  "başlayalım mı",
  "baslayalim mi",
];

const blockedSuggestionWords = new Set(["merhaba", "selam", "nasılsın", "nasilsin", "hey", "sa", "slm", "naber", "mrb"]);

const greetingFallbacks = {
  merhaba:
    "Merhaba! Hangi dersten çalışmak istersin? Konu anlatabilir, soru çözebilir veya mini test hazırlayabilirim.",
  selam:
    "Selam! Bana dersini ve konunu yaz, sana kısa anlatım, örnek soru veya yanlış analizi yapayım.",
  sa: "Selam! Hangi ders veya konudan başlayalım? İstersen konu anlatayım, istersen 5 soruluk mini test hazırlayayım.",
  slm: "Selam! Takıldığın konuyu yaz, Derslit sana kısa ve net yardımcı olsun.",
  mrb: "Merhaba! Dersini ve konunu yazarsan hemen çalışmaya başlayabiliriz.",
  hey: "Buradayım. Ders, konu veya yanlışını yaz; birlikte çözelim.",
  naber: "İyiyim, ders için hazırım. Bugün hangi konuyu kazanmak istiyorsun?",
};

const subjectKeywordMap = [
  { lesson: "Türkçe", keywords: ["türkçe", "turkce", "paragraf", "fiilimsi", "fiilde çatı", "fiilde cati", "sözcük", "sozcuk", "cümle", "cumle", "noktalama", "yazım", "yazim", "metin türleri", "metin turleri"] },
  { lesson: "Matematik", keywords: ["matematik", "mat", "karekök", "karekok", "üslü", "uslu", "ebob", "ekok", "olasılık", "olasilik", "cebir", "denklem", "eşitsizlik", "esitsizlik", "üçgen", "ucgen", "geometri"] },
  { lesson: "Fen Bilimleri", keywords: ["fen", "fen bilimleri", "basınç", "basinc", "dna", "genetik", "mevsim", "iklim", "elektrik", "adaptasyon", "mutasyon", "modifikasyon", "madde", "basit makine", "enerji"] },
  { lesson: "İnkılap Tarihi", keywords: ["inkılap", "inkilap", "tarih", "atatürk", "ataturk", "milli mücadele", "milli mucadele", "lozan", "mondros", "sevr", "misak", "kongre", "bir kahraman doğuyor", "bir kahraman doguyor"] },
  { lesson: "İngilizce", keywords: ["ingilizce", "english", "friendship", "teen life", "kitchen", "phone", "internet", "adventures", "tourism", "chores", "science", "natural forces", "vocabulary", "invitation"] },
  { lesson: "Din Kültürü", keywords: ["din", "din kültürü", "din kulturu", "kader", "kaza", "tevekkül", "tevekkul", "zekat", "sadaka", "fitre", "kur'an", "kuran", "hz muhammed", "ahlak"] },
];

const topicKeywordMap = [
  { lesson: "Türkçe", topic: "Fiilde Çatı", keywords: ["fiilde çatı", "fiilde cati", "çatı", "cati", "etken", "edilgen", "geçişli", "gecisli", "geçişsiz", "gecissiz"] },
  { lesson: "Türkçe", topic: "Fiilimsiler", keywords: ["fiilimsi", "isim fiil", "isim-fiil", "sıfat fiil", "sifat fiil", "zarf fiil", "zarf-fiil"] },
  { lesson: "Türkçe", topic: "Paragraf", keywords: ["paragraf", "ana fikir", "yardımcı fikir", "yardimci fikir", "metnin ana fikri"] },
  { lesson: "Türkçe", topic: "Sözcükte Anlam", keywords: ["sözcükte anlam", "sozcukte anlam", "mecaz", "gerçek anlam", "gercek anlam", "terim anlam"] },
  { lesson: "Türkçe", topic: "Cümlede Anlam", keywords: ["cümlede anlam", "cumlede anlam", "neden sonuç", "amaç sonuç", "amac sonuc", "koşul", "kosul"] },
  { lesson: "Türkçe", topic: "Sözel Mantık", keywords: ["sözel mantık", "sozel mantik", "mantık", "mantik", "sıralama", "siralam"] },
  { lesson: "Türkçe", topic: "Anlatım Bozukluğu", keywords: ["anlatım bozukluğu", "anlatim bozuklugu", "anlamca çelişen", "ozne eksikligi", "yüklem eksikliği"] },
  { lesson: "Türkçe", topic: "Cümle Türleri", keywords: ["cümle türleri", "cumle turleri", "kurallı", "devrik", "olumlu", "olumsuz"] },
  { lesson: "Türkçe", topic: "Yazım Kuralları", keywords: ["yazım", "yazim", "büyük harf", "buyuk harf", "de da", "ki eki"] },
  { lesson: "Türkçe", topic: "Noktalama İşaretleri", keywords: ["noktalama", "virgül", "virgul", "nokta", "tırnak", "tirnak", "iki nokta"] },
  { lesson: "Türkçe", topic: "Metin Türleri", keywords: ["metin türleri", "metin turleri", "hikaye", "makale", "deneme", "fıkra"] },

  { lesson: "Matematik", topic: "Çarpanlar ve Katlar", keywords: ["çarpanlar", "carpanlar", "katlar", "ebob", "ekok", "asal çarpan", "asal carpan"] },
  { lesson: "Matematik", topic: "Üslü İfadeler", keywords: ["üslü", "uslu", "üs", "us", "kuvvet", "10 üzeri", "10 uzeri"] },
  { lesson: "Matematik", topic: "Kareköklü İfadeler", keywords: ["karekök", "karekok", "köklü", "koklu", "kök dışına", "kok disina"] },
  { lesson: "Matematik", topic: "Veri Analizi", keywords: ["veri analizi", "grafik", "tablo", "ortalama", "medyan"] },
  { lesson: "Matematik", topic: "Basit Olayların Olma Olasılığı", keywords: ["olasılık", "olasilik", "ihtimal", "basit olay"] },
  { lesson: "Matematik", topic: "Cebirsel İfadeler", keywords: ["cebir", "cebirsel", "özdeşlik", "ozdeslik", "çarpanlara ayırma"] },
  { lesson: "Matematik", topic: "Doğrusal Denklemler", keywords: ["doğrusal denklem", "dogrusal denklem", "denklem", "eğim", "egim"] },
  { lesson: "Matematik", topic: "Eşitsizlikler", keywords: ["eşitsizlik", "esitsizlik", "küçüktür", "buyuktur", "büyüktür"] },
  { lesson: "Matematik", topic: "Üçgenler", keywords: ["üçgen", "ucgen", "pisagor", "açıortay", "kenarortay"] },
  { lesson: "Matematik", topic: "Dönüşüm Geometrisi", keywords: ["dönüşüm", "donusum", "öteleme", "oteleme", "yansıma", "yansima"] },
  { lesson: "Matematik", topic: "Geometrik Cisimler", keywords: ["geometrik cisim", "prizma", "silindir", "hacim", "yüzey alanı"] },

  { lesson: "Fen Bilimleri", topic: "Mevsimler ve İklim", keywords: ["mevsimler", "iklim", "eksen eğikliği", "eksen egikligi"] },
  { lesson: "Fen Bilimleri", topic: "DNA ve Genetik Kod", keywords: ["dna", "genetik", "kalıtım", "kalitim", "nükleotit", "nukleotit"] },
  { lesson: "Fen Bilimleri", topic: "Basınç", keywords: ["basınç", "basinc", "katı basıncı", "sıvı basıncı", "gaz basıncı"] },
  { lesson: "Fen Bilimleri", topic: "Madde ve Endüstri", keywords: ["madde", "endüstri", "endustri", "asit", "baz", "periyodik"] },
  { lesson: "Fen Bilimleri", topic: "Basit Makineler", keywords: ["basit makine", "kaldıraç", "kaldirac", "makara", "eğik düzlem"] },
  { lesson: "Fen Bilimleri", topic: "Enerji Dönüşümleri", keywords: ["enerji dönüşümü", "enerji donusumu", "fotosentez", "solunum"] },
  { lesson: "Fen Bilimleri", topic: "Elektrik Yükleri ve Elektrik Enerjisi", keywords: ["elektrik", "yük", "yuk", "elektrik enerjisi", "devre"] },

  { lesson: "İnkılap Tarihi", topic: "Bir Kahraman Doğuyor", keywords: ["bir kahraman doğuyor", "bir kahraman doguyor", "mustafa kemal", "selanik", "manastır"] },
  { lesson: "İnkılap Tarihi", topic: "Millî Uyanış", keywords: ["milli uyanış", "milli uyanis", "mondros", "amasya", "erzurum", "sivas"] },
  { lesson: "İnkılap Tarihi", topic: "Millî Bir Destan", keywords: ["milli bir destan", "kurtuluş savaşı", "kurtulus savasi", "sakarya", "büyük taarruz"] },
  { lesson: "İnkılap Tarihi", topic: "Atatürkçülük ve Çağdaşlaşan Türkiye", keywords: ["atatürkçülük", "ataturkculuk", "inkılaplar", "çağdaşlaşan"] },
  { lesson: "İnkılap Tarihi", topic: "Demokratikleşme Çabaları", keywords: ["demokratikleşme", "demokratiklesme", "çok partili", "serbest cumhuriyet"] },
  { lesson: "İnkılap Tarihi", topic: "Türk Dış Politikası", keywords: ["dış politika", "dis politika", "lozan", "musul", "hatay"] },
  { lesson: "İnkılap Tarihi", topic: "Atatürk'ün Ölümü ve Sonrası", keywords: ["atatürk'ün ölümü", "ataturkun olumu", "ismet inönü"] },

  { lesson: "İngilizce", topic: "Friendship", keywords: ["friendship", "friend", "invitation", "accepting", "refusing"] },
  { lesson: "İngilizce", topic: "Teen Life", keywords: ["teen life", "teen", "routine", "music"] },
  { lesson: "İngilizce", topic: "In The Kitchen", keywords: ["in the kitchen", "kitchen", "recipe", "cooking"] },
  { lesson: "İngilizce", topic: "On The Phone", keywords: ["on the phone", "phone", "call", "message"] },
  { lesson: "İngilizce", topic: "The Internet", keywords: ["the internet", "internet", "online", "social media"] },
  { lesson: "İngilizce", topic: "Adventures", keywords: ["adventures", "adventure", "extreme sports"] },
  { lesson: "İngilizce", topic: "Tourism", keywords: ["tourism", "tourist", "holiday", "travel"] },
  { lesson: "İngilizce", topic: "Chores", keywords: ["chores", "housework", "responsibility"] },
  { lesson: "İngilizce", topic: "Science", keywords: ["science", "scientist", "experiment"] },
  { lesson: "İngilizce", topic: "Natural Forces", keywords: ["natural forces", "earthquake", "flood", "disaster"] },

  { lesson: "Din Kültürü", topic: "Kader İnancı", keywords: ["kader", "kaza", "tevekkül", "irade", "sorumluluk"] },
  { lesson: "Din Kültürü", topic: "Zekât ve Sadaka", keywords: ["zekat", "zekât", "sadaka", "fitre", "yardımlaşma"] },
  { lesson: "Din Kültürü", topic: "Din ve Hayat", keywords: ["din ve hayat", "hayat", "değer", "sorumluluk"] },
  { lesson: "Din Kültürü", topic: "Hz. Muhammed'in Örnekliği", keywords: ["hz muhammed", "peygamber", "örneklik", "güzel ahlak"] },
  { lesson: "Din Kültürü", topic: "Kur'an-ı Kerim ve Özellikleri", keywords: ["kur'an", "kuran", "ayet", "vahiy"] },
];

const intentKeywordMap = [
  { intent: "explain_mistake", keywords: ["yanlışımı açıkla", "yanlisimi acikla", "neden yanlış", "neden yanlis", "hatam ne", "yanlışım nerede", "doğru cevap neden"] },
  { intent: "study_plan", keywords: ["plan yap", "ne çalışayım", "ne calisayim", "çalışma programı", "calisma programi", "3 günlük plan", "tekrar planı"] },
  { intent: "lgs_question", keywords: ["lgs tarzı soru", "lgs tarzi soru", "lgs tarzı zor soru", "lgs tarzi zor soru", "yeni nesil soru", "zor soru üret", "sinav tarzı", "sınav tarzı"] },
  { intent: "harder", keywords: ["daha zor", "lgs gibi", "yeni nesil", "seçici soru", "secici soru", "sınav ayarında", "sinav ayarinda"] },
  { intent: "simplify", keywords: ["daha basit", "anlamadım", "anlamadim", "çok karışık", "cok karisik", "kolay anlat", "kısa anlat", "basit anlat"] },
  { intent: "ask_quiz", keywords: ["soru sor", "test yap", "mini test", "5 soru", "quiz yap", "deneme yap"] },
  { intent: "solve_question", keywords: ["çöz", "coz", "bunu çöz", "cevabı ne", "cevabi ne", "nasıl çözülür", "adım adım çöz"] },
  { intent: "summarize", keywords: ["özetle", "ozetle", "kısa özet", "not çıkar", "not cikar", "anahtar kavram", "önemli yerleri"] },
  { intent: "flashcard", keywords: ["flashcard", "kart oluştur", "kart olustur", "soru cevap kartı", "ezber kartı"] },
  { intent: "table", keywords: ["tablo yap", "karşılaştır", "karsilastir", "farkları göster", "tabloyla anlat"] },
  { intent: "explain_topic", keywords: ["anlat", "açıkla", "acikla", "konu anlat", "öğret", "ogret", "nedir"] },
];

const lessonSuggestions = {
  Türkçe: [
    "Fiilde çatıyı örneklerle anlat",
    "Paragraf sorusu çözme taktiği ver",
    "Anlatım bozukluğundan 5 soru sor",
    "Fiilimsileri kısa özetle",
    "Cümle türlerinden LGS sorusu üret",
  ],
  Matematik: [
    "Karekökü basit anlat",
    "EBOB EKOK örnek çöz",
    "LGS tarzı matematik sorusu sor",
    "Eşitsizlikleri tabloyla anlat",
    "Doğrusal denklemden soru çöz",
  ],
  "Fen Bilimleri": [
    "Basınç konusunu anlat",
    "DNA'dan mini test yap",
    "Mevsimler konusunu özetle",
    "Basit makinelerden örnek çöz",
    "Elektrik yüklerini basit anlat",
  ],
  "İnkılap Tarihi": [
    "Bir Kahraman Doğuyor konusunu anlat",
    "Milli Mücadele özeti çıkar",
    "Lozan Antlaşması'nı açıkla",
    "Atatürkçülükten mini test yap",
  ],
  İngilizce: [
    "Friendship kelimelerini çalıştır",
    "Simple present örnekleri ver",
    "İngilizce metni çevirip açıkla",
    "Bu kelimelerden quiz yap",
  ],
  "Din Kültürü": [
    "Kader ve kazayı anlat",
    "Zekat konusundan soru sor",
    "Tevekkülü örnekle açıkla",
    "Güzel ahlak konusunu özetle",
  ],
};

const generalSuggestions = [
  "Bu konuyu kısa anlat",
  "Örnek soru çöz",
  "Bana 5 soru sor",
  "Yanlışımı açıkla",
  "LGS tarzı zor soru üret",
  "3 günlük çalışma planı yap",
  "Kısa özet çıkar",
  "Daha basit anlat",
  "Daha zor anlat",
  "Anahtar kavramları çıkar",
  "Bu metinden not hazırla",
  "Konuyu tabloyla anlat",
];

export function normalizeDerslitText(text = "") {
  return String(text)
    .toLocaleLowerCase("tr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text = "") {
  return normalizeDerslitText(text).split(" ").filter(Boolean);
}

function phraseMatches(normalized, phrase) {
  const candidate = normalizeDerslitText(phrase);
  if (!candidate) return false;
  if (normalized === candidate || normalized.includes(candidate)) {
    if (!candidate.includes(" ")) {
      return normalized.split(" ").includes(candidate);
    }
    return true;
  }
  return false;
}

function detectGreeting(message = "") {
  const normalized = normalizeDerslitText(message);
  if (!normalized) return null;
  return greetingWords.find((word) => phraseMatches(normalized, word)) || null;
}

function getTokenOverlapScore(inputTokens, candidateTokens) {
  if (!inputTokens.length || !candidateTokens.length) return 0;
  const inputSet = new Set(inputTokens);
  const candidateSet = new Set(candidateTokens);
  let overlap = 0;
  for (const token of inputSet) {
    if (candidateSet.has(token)) overlap += token.length <= 2 ? 0.4 : 1;
  }
  return overlap / Math.max(inputSet.size, candidateSet.size);
}

function detectLesson(message = "", context = {}) {
  const normalized = normalizeDerslitText(message);
  const matched = subjectKeywordMap.find((entry) => entry.keywords.some((keyword) => phraseMatches(normalized, keyword)));
  return matched?.lesson || context.lesson || null;
}

function detectTopic(message = "", detectedLesson = null, context = {}) {
  const normalized = normalizeDerslitText(message);
  const candidates = detectedLesson ? topicKeywordMap.filter((entry) => entry.lesson === detectedLesson) : topicKeywordMap;
  const matched = candidates.find((entry) => entry.keywords.some((keyword) => phraseMatches(normalized, keyword)));
  if (matched) return { lesson: matched.lesson, topic: matched.topic };
  return { lesson: detectedLesson || context.lesson || null, topic: context.topic || null };
}

function detectIntent(message = "") {
  const normalized = normalizeDerslitText(message);
  if (detectGreeting(message)) return "greeting";
  const matched = intentKeywordMap.find((entry) => entry.keywords.some((keyword) => phraseMatches(normalized, keyword)));
  return matched?.intent || "unknown";
}

function buildClarifyingResponse(analysis) {
  if (analysis.intent === "unknown") {
    return "Bunu tam anlayamadım. Bana ders ve konuyu yazarsan daha iyi yardımcı olurum. Örnek: 'Karekök konusunu anlat' veya 'Fiilde çatıdan 5 soru sor.'";
  }
  if (!analysis.topic && ["explain_topic", "ask_quiz", "lgs_question", "summarize", "table"].includes(analysis.intent)) {
    return "Hangi konudan çalışalım? Ders ve konu yazarsan hemen başlayabilirim. Örnek: 'Fiilde çatıyı anlat' veya 'Karekök konusundan 5 soru sor.'";
  }
  return null;
}

export function analyzeDerslitMessage(message = "", context = {}) {
  const normalized = normalizeDerslitText(message);
  const greeting = detectGreeting(message);
  const intent = greeting ? "greeting" : detectIntent(message);
  const lesson = detectLesson(message, context);
  const topicMatch = detectTopic(message, lesson, context);
  const finalLesson = topicMatch.lesson || lesson || context.lesson || null;
  const finalTopic = topicMatch.topic || context.topic || null;
  const clarifyingResponse = buildClarifyingResponse({ intent, lesson: finalLesson, topic: finalTopic });
  return {
    normalized,
    intent,
    lesson: finalLesson,
    topic: finalTopic,
    greeting,
    isGreeting: Boolean(greeting),
    needsClarification: Boolean(clarifyingResponse),
    clarifyingResponse,
    answerFormat: derslitConfig.answerStyle.formats[intent] || derslitConfig.answerStyle.formats.explain_topic,
  };
}

async function loadDerslitDataset() {
  if (datasetCache) return datasetCache;
  if (!datasetPromise) {
    datasetPromise = Promise.all([
      fetch(DATASET_URL)
        .then((response) => {
          if (!response.ok) throw new Error("Derslit ana dataset yüklenemedi.");
          return response.json();
        })
        .catch(() => ({})),
      fetch(EXTRA_DATASET_URL)
        .then((response) => {
          if (!response.ok) throw new Error("Derslit ek dataset yüklenemedi.");
          return response.json();
        })
        .catch(() => ({})),
    ])
      .then(([baseData, extraData]) => {
        const seen = new Set();
        const merged = [];
        const addItems = (items) => {
          for (const item of items || []) {
            const key = normalizeDerslitText(item.userInput);
            if (!key || seen.has(key)) continue;
            seen.add(key);
            merged.push(item);
          }
        };
        addItems(baseData.trainingExamples);
        addItems(baseData.extraTrainingExamples);
        addItems(extraData.extraTrainingExamples);
        datasetCache = merged;
        return datasetCache;
      })
      .catch(() => {
        datasetCache = [];
        return datasetCache;
      });
  }
  return datasetPromise;
}

export function countDerslitWords(text = "") {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  return String(text).trim() ? words.length : 0;
}

export function getDerslitInputStats(text = "") {
  const value = String(text || "");
  return {
    words: countDerslitWords(value),
    characters: value.length,
  };
}

export function validateDerslitInput(text = "") {
  const value = String(text || "");
  const trimmed = value.trim();
  const stats = getDerslitInputStats(value);
  const limits = derslitConfig.inputLimits;

  if (!trimmed && limits.emptyMessageBlocked) return { ok: false, severity: "error", message: limits.emptyMessage, stats };
  if (trimmed.length < limits.minInputCharacters) return { ok: false, severity: "error", message: limits.tooShort, stats };
  if (stats.words > limits.maxInputWords || stats.characters > limits.maxInputCharacters) {
    return { ok: false, severity: "error", message: limits.limitExceededMessage, stats };
  }
  if (stats.words >= limits.softWarningWords || stats.characters >= limits.softWarningCharacters) {
    return { ok: true, severity: "warning", message: limits.softWarningMessage, stats };
  }
  return { ok: true, severity: "info", message: "", stats };
}

export function formatDerslitCounter(stats) {
  return derslitConfig.inputLimits.counterText
    .replace("{words}", String(stats.words))
    .replace("{characters}", String(stats.characters));
}

export function getDerslitSuggestions({ lesson, topic, page } = {}) {
  const pageSuggestions =
    page === "TestScreen"
      ? ["Bu soruyu çöz", "Neden yanlış yaptım?", "Benzer LGS tarzı soru sor", "Bu kazanımı tekrar ettir"]
      : [];
  const topicSuggestions = topic
    ? [
        `${topic} konusunu kısa anlat`,
        `${topic} konusundan 5 soru sor`,
        `${topic} için LGS tarzı zor soru üret`,
        `${topic} konusunu tabloyla anlat`,
      ]
    : [];

  return [...topicSuggestions, ...pageSuggestions, ...(lessonSuggestions[lesson] || []), ...generalSuggestions]
    .map((item) => String(item).trim())
    .filter(Boolean)
    .filter((item) => !blockedSuggestionWords.has(normalizeDerslitText(item)))
    .filter((item, index, array) => array.indexOf(item) === index);
}

function findGreetingFallback(message = "") {
  const greeting = detectGreeting(message);
  if (!greeting) return null;
  const normalizedGreeting = normalizeDerslitText(greeting);
  return {
    id: `local_${normalizedGreeting}`,
    intent: "greeting",
    lesson: null,
    topic: null,
    responseInstruction:
      greetingFallbacks[normalizedGreeting] ||
      "Merhaba! Hangi dersten çalışmak istersin? Konu anlatabilir, soru çözebilir veya mini test hazırlayabilirim.",
    tags: ["greeting", "student_friendly", "respond_to_greeting"],
    matchScore: 5,
  };
}

export async function findDerslitDatasetMatch(message = "", context = {}) {
  const greeting = findGreetingFallback(message);
  if (greeting) return greeting;

  const analysis = analyzeDerslitMessage(message, context);
  const normalizedMessage = normalizeDerslitText(message);
  const inputTokens = tokenize(message);
  if (!normalizedMessage) return null;

  const examples = await loadDerslitDataset();
  let best = null;
  let bestScore = 0;

  for (const item of examples) {
    const candidateInput = normalizeDerslitText(item.userInput);
    if (!candidateInput) continue;

    let score = 0;
    if (candidateInput === normalizedMessage) score += 5;
    if (normalizedMessage.includes(candidateInput) || candidateInput.includes(normalizedMessage)) score += 2.2;
    score += getTokenOverlapScore(inputTokens, tokenize(item.userInput)) * 2.5;
    if (item.intent && analysis.intent === item.intent) score += 0.7;
    if (item.lesson && analysis.lesson === item.lesson) score += 0.75;
    if (item.topic && analysis.topic === item.topic) score += 0.9;
    if (item.topic && normalizedMessage.includes(normalizeDerslitText(item.topic))) score += 1.1;

    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }

  if (!best) return null;
  const isGreeting = best.intent === "greeting" && bestScore >= 0.45;
  if (isGreeting || bestScore >= 0.72) return { ...best, matchScore: Number(bestScore.toFixed(3)) };
  return null;
}

export async function buildDerslitBackendPayload({ message, mode = "dataset_guided_ai", context = {} }) {
  const validation = validateDerslitInput(message);
  const analysis = analyzeDerslitMessage(message, context);
  const words = String(message || "").trim().split(/\s+/).filter(Boolean);
  const { chunkSizeWords, chunkOverlapWords, maxChunks } = derslitConfig.longMessageHandling;
  const chunks = [];
  for (let start = 0; start < words.length && chunks.length < maxChunks; start += Math.max(1, chunkSizeWords - chunkOverlapWords)) {
    chunks.push(words.slice(start, start + chunkSizeWords).join(" "));
  }

  const matchedExample = await findDerslitDatasetMatch(message, { ...context, lesson: analysis.lesson, topic: analysis.topic });
  return {
    message,
    mode,
    context: {
      ...context,
      detectedLesson: analysis.lesson,
      detectedTopic: analysis.topic,
      detectedIntent: analysis.intent,
      answerFormat: analysis.answerFormat,
      needsClarification: analysis.needsClarification,
    },
    systemPrompt: derslitConfig.systemPrompt,
    answerStyle: derslitConfig.answerStyle,
    analysis,
    matchedExample: matchedExample
      ? {
          id: matchedExample.id,
          intent: matchedExample.intent,
          lesson: matchedExample.lesson,
          topic: matchedExample.topic,
          responseInstruction: matchedExample.responseInstruction,
          tags: matchedExample.tags,
          matchScore: matchedExample.matchScore,
        }
      : null,
    limits: {
      maxInputWords: derslitConfig.inputLimits.maxInputWords,
      maxInputCharacters: derslitConfig.inputLimits.maxInputCharacters,
    },
    processing: {
      strategy: derslitConfig.longMessageHandling.strategy,
      chunkCount: chunks.length,
      chunks,
      summarizeBeforeSendingToModel: derslitConfig.longMessageHandling.summarizeBeforeSendingToModel,
    },
    validation,
    providerSecretsInFrontend: false,
  };
}

export async function requestDerslitBackendAnswer({ message, context = {}, mode = "dataset_guided_ai", payload: providedPayload = null }) {
  const payload = providedPayload || (await buildDerslitBackendPayload({ message, context, mode }));
  const token = getAccessToken();
  const response = await fetch(derslitConfig.longMessageHandling.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      ...payload,
      message,
      mode,
      subject: payload.subject || payload.context?.detectedLesson || payload.context?.lesson,
      topic: payload.topic || payload.context?.detectedTopic || payload.context?.topic,
      questionId: payload.questionId || payload.context?.lastWrongQuestion?.questionId || null,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || data.error || "Derslit backend cevap veremedi.");
  }
  return {
    ...data,
    answer: data.message || data.answer || data.text || "",
    text: data.message || data.answer || data.text || "",
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    actions: Array.isArray(data.actions) ? data.actions : [],
    type: data.type || "answer",
    confidence: data.confidence || "medium",
    source: data.source || "backend",
    matchedExample: data.matchedExample || payload.matchedExample,
    analysis: data.analysis || payload.analysis,
  };
}

export async function datasetFallbackMessage(message = "", context = {}) {
  const analysis = analyzeDerslitMessage(message, context);
  if (analysis.needsClarification) {
    return {
      from: "ai",
      title: "Derslit yönlendirmesi",
      text: analysis.clarifyingResponse,
      datasetMatch: { intent: analysis.intent, lesson: analysis.lesson, topic: analysis.topic },
    };
  }

  const match = await findDerslitDatasetMatch(message, { ...context, lesson: analysis.lesson, topic: analysis.topic });
  if (match?.responseInstruction) {
    return {
      from: "ai",
      title: match.intent === "greeting" ? "Derslit" : `${match.intent || "Ders"} yönlendirmesi`,
      text: match.responseInstruction,
      datasetMatch: {
        id: match.id,
        intent: match.intent,
        lesson: match.lesson,
        topic: match.topic,
        matchScore: match.matchScore,
      },
    };
  }
  return null;
}
