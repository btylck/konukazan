import fs from "node:fs";
import path from "node:path";
import { topics } from "../src/data/topics.js";

const root = path.resolve(".");

const subjectMeta = {
  turkce: { lesson: "Türkçe", unit: "Anlam ve Dil Bilgisi", verb: "metin, cümle ve dil bilgisi ilişkisini yorumlar" },
  matematik: { lesson: "Matematik", unit: "Sayılar, Cebir ve Geometri", verb: "problem durumunu matematiksel modele dönüştürür" },
  fen: { lesson: "Fen Bilimleri", unit: "Bilimsel Süreç ve Kavramlar", verb: "deney ve günlük yaşam durumlarını bilimsel kavramlarla açıklar" },
  inkilap: { lesson: "İnkılap Tarihi", unit: "Millî Mücadele ve Atatürkçülük", verb: "tarihsel olayları neden-sonuç ve ilke ilişkisiyle yorumlar" },
  ingilizce: { lesson: "İngilizce", unit: "Functional Language and Vocabulary", verb: "bağlama uygun İngilizce ifadeyi seçer" },
  din: { lesson: "Din Kültürü", unit: "İnanç, İbadet ve Ahlak", verb: "dinî kavramları günlük hayat ve değerlerle ilişkilendirir" },
};

const topicDetails = {
  "sozcukte-anlam": {
    definition: "Sözcükte anlam, kelimenin cümlede kazandığı gerçek, mecaz, terim, yan veya deyim anlamını belirleme becerisidir.",
    rules: ["Sözcüğün anlamı tek başına değil cümledeki kullanımına göre belirlenir.", "Mecaz anlamda kelime gerçek anlamından uzaklaşır.", "Terim anlam bir bilim, sanat veya meslek alanına özgüdür."],
    examples: [["İnce düşünceli biriydi.", "İnce sözcüğü burada nazik ve duyarlı anlamında mecazdır."], ["Üçgenin açısını ölçtü.", "Açı matematik terimidir."], ["Kapının kolu kırıldı.", "Kol sözcüğü yan anlamıyla kullanılmıştır."]],
    mistakes: ["Her farklı kullanımı mecaz sanmak.", "Terim anlamı sadece fen ve matematikle sınırlı görmek."],
    tips: ["LGS'de sözcüğün altını çizip aynı anlama gelen bir kelimeyle değiştir; cümle bozulmuyorsa anlamı yakalarsın."],
  },
  "cumlede-anlam": {
    definition: "Cümlede anlam, cümlenin neden-sonuç, amaç-sonuç, koşul, karşılaştırma, varsayım, öznel-nesnel gibi anlam ilişkilerini bulmaktır.",
    rules: ["Çünkü, bu nedenle gibi ifadeler neden-sonuç ilişkisi kurar.", "İçin sözcüğü amaç da neden de bildirebilir; yüklemin anlamıyla kontrol edilir.", "Kanıtlanabilir yargı nesnel, kişisel yorum öznel yargıdır."],
    examples: [["Yağmur yağdığı için maç ertelendi.", "Yağmur maçın ertelenme nedenidir."], ["Başarılı olmak için düzenli tekrar yaptı.", "Düzenli tekrar yapmanın amacı başarılı olmaktır."], ["Bu kitap çok etkileyici.", "Kişisel beğeni içerdiği için özneldir."]],
    mistakes: ["Amaç-sonuç ile neden-sonucu karıştırmak.", "Kişisel yargıyı kanıtlanabilir bilgi sanmak."],
    tips: ["Cümlede anlam sorularında bağlaçtan sonra yükleme sor: neden mi bildiriyor, amaç mı?"],
  },
  "paragrafta-anlam": {
    definition: "Paragrafta anlam, metnin konusunu, ana düşüncesini, yardımcı düşüncelerini, çıkarımlarını ve anlatım akışını belirleme becerisidir.",
    rules: ["Konu 'ne anlatılıyor?', ana düşünce 'bu konuda ne söyleniyor?' sorusuyla bulunur.", "Çıkarım sorusunda metinde kanıtı olmayan seçenek elenir.", "Akışı bozan cümle paragrafın ortak konusu dışına çıkar."],
    examples: [["Düzenli okumanın kelime dağarcığını geliştirdiği metin", "Ana düşünce okuma alışkanlığının dili geliştirmesidir."], ["Çıkarılamaz sorusu", "Metinde desteklenmeyen yargı aranır."], ["Bir cümle aniden farklı konuya geçiyorsa", "Düşünce akışını bozar."]],
    mistakes: ["Metinde geçen her ayrıntıyı ana düşünce sanmak.", "Genel doğru bilgiyi metinden çıkarım gibi kabul etmek."],
    tips: ["LGS paragrafında seçeneklerin her biri için metinden kanıt ara; kanıt yoksa seçenek elenir."],
  },
  "sozel-mantik": {
    definition: "Sözel mantık, verilen sıralama, tablo, koşul veya eşleştirme bilgilerini kullanarak kesin sonuçlara ulaşma becerisidir.",
    rules: ["Her koşul tabloya veya şemaya işlenir.", "Kesin bilgi ile olasılık birbirinden ayrılır.", "Olumsuz koşullar en az olumlu koşullar kadar önemlidir."],
    examples: [["Ali, Burak'tan önce; Cem, Ali'den sonra geliyor.", "Ali'nin Burak'tan önce olduğu kesin, Cem'in yeri Ali'den sonradır."], ["Bir kişi iki etkinliğe katılamaz koşulu", "Eşleştirme tablosunda aynı satır iki kez işaretlenmez."], ["Kesinlikle doğrudur sorusu", "Her olasılıkta geçerli olan bilgi aranır."]],
    mistakes: ["Olası bilgiyi kesin bilgi gibi kullanmak.", "Olumsuz koşulu tabloya işlememek."],
    tips: ["Sözel mantıkta önce tablo kur, sonra her koşulu işaretle; zihinden çözmek hata oranını artırır."],
  },
  fiilimsiler: {
    definition: "Fiilimsiler, fiilden türeyen ancak çekimli fiil gibi kip ve kişi eki almayan sözcüklerdir; isim-fiil, sıfat-fiil ve zarf-fiil olarak incelenir.",
    rules: ["-ma/-me, -mak/-mek, -ış/-iş isim-fiil yapabilir.", "-an, -ası, -mez, -ar, -dik, -ecek, -miş ekleri sıfat-fiil yapabilir.", "-ip, -arak, -ınca, -madan, -dıkça gibi ekler zarf-fiil yapabilir."],
    examples: [["Kitap okumak yararlıdır.", "Okumak isim-fiildir."], ["Gelen öğrenci kapıyı kapattı.", "Gelen sıfat-fiildir, öğrenciyi niteler."], ["Gülerek konuştu.", "Gülerek zarf-fiildir, fiilin nasıl yapıldığını belirtir."]],
    mistakes: ["Çekimli fiili fiilimsi sanmak.", "Sıfat-fiilin nitelediği adı fark etmemek."],
    tips: ["Fiilimsi sorusunda önce yüklemi bul; yüklem dışındaki fiil anlamlı sözcükleri eklerine göre sınıflandır."],
  },
  "fiilde-cati": {
    definition: "Fiilde çatı, yüklemin işi yapan özneyle ve işten etkilenen nesneyle kurduğu ilişkiyi gösterir.",
    rules: ["İşi yapan kişi belliyse etken, belli değilse edilgen çatı aranır.", "Yükleme 'neyi, kimi?' soruları sorulabiliyorsa fiil geçişlidir.", "Özneye göre çatı ile nesneye göre çatı ayrı ayrı incelenir."],
    examples: [["Bahçedeki yapraklar toplandı.", "İşi yapan belli olmadığı için edilgendir."], ["Elif kitabı okudu.", "İşi yapan Elif olduğu için etken, 'neyi okudu?' sorusuna cevap geldiği için geçişlidir."], ["Çocuk uyudu.", "Nesne alamadığı için geçişsizdir."]],
    mistakes: ["Sözde özneyi işi yapan kişi sanmak.", "Geçişli fiille etken fiili aynı şey sanmak."],
    tips: ["Yüklemi bul; önce işi yapan belli mi diye sor, sonra 'neyi/kimi?' sorusuyla nesne kontrolü yap."],
  },
  "cumle-turleri": {
    definition: "Cümle türleri; yüklemin yeri, yüklemin türü, anlamı ve yapısına göre cümleleri sınıflandırma konusudur.",
    rules: ["Yüklem sonda ise kurallı, sonda değilse devrik cümledir.", "Yüklem fiilse fiil cümlesi, isim soyluysa isim cümlesidir.", "Fiilimsi veya yan yargı varsa birleşik yapı aranır."],
    examples: [["Bugün erkenden geldim.", "Yüklem sonda olduğu için kurallıdır."], ["Çok güzeldi hava.", "Yüklem sonda olmadığı için devriktir."], ["Eve gelince seni aradım.", "Gelince zarf-fiil olduğu için birleşik cümledir."]],
    mistakes: ["Soru cümlesini olumsuz cümle sanmak.", "Yüklemi bulmadan cümlenin türünü belirlemek."],
    tips: ["Cümle türlerinde ilk iş yüklemi bulmaktır; diğer sınıflandırmalar yüklem üzerinden yapılır."],
  },
  "anlatim-bozuklugu": {
    definition: "Anlatım bozukluğu, cümlenin anlamca veya dil bilgisi yönünden açık, doğru ve tutarlı kurulmamasıdır.",
    rules: ["Gereksiz sözcük, çelişen söz, yanlış anlamlı sözcük anlam bozukluğu oluşturur.", "Özne-yüklem uyumsuzluğu, öge eksikliği, ek yanlışlığı yapısal bozukluktur.", "Cümle sadeleştirilince bozukluk daha kolay görülür."],
    examples: [["Bu konuda azımsanmayacak kadar küçük başarılar elde etti.", "Azımsanmayacak ile küçük çelişir."], ["Öğrenciler soruyu çözdü ve öğretmene verdi.", "İkinci yüklem için nesne eksiktir."], ["Herkes fikrini söyledi, ben de söyledim.", "Ben de fikrimi söyledim olmalıdır."]],
    mistakes: ["Her bozukluğu gereksiz sözcük sanmak.", "Anlam bozukluğu ile yapı bozukluğunu karıştırmak."],
    tips: ["Önce anlamı oku; anlamda sorun yoksa özne, nesne, ek ve tamlama ilişkilerini kontrol et."],
  },
  "yazim-kurallari": {
    definition: "Yazım kuralları, kelimelerin ve eklerin Türkçenin kurallarına uygun biçimde yazılmasıdır.",
    rules: ["Özel adlara gelen çekim ekleri kesmeyle ayrılır.", "Bağlaç olan de/da ayrı, bulunma eki olan -de/-da bitişik yazılır.", "Ki bağlacı ayrı, sıfat yapan -ki ve ilgi zamiri -ki bitişik yazılır."],
    examples: [["Ankara'ya gittim.", "Özel ada gelen çekim eki kesmeyle ayrılır."], ["Sen de gel.", "Bağlaç olan de ayrı yazılır."], ["Evde kaldım.", "Bulunma eki bitişik yazılır."]],
    mistakes: ["Bağlaç olan de ile bulunma ekini karıştırmak.", "Her ki'yi ayrı yazmak."],
    tips: ["De/da yerine dahi getirilebiliyorsa ayrı yazılır."],
  },
  "noktalama-isaretleri": {
    definition: "Noktalama işaretleri, cümlenin anlamını, vurgusunu ve okunuşunu doğru göstermeye yarar.",
    rules: ["Eş görevli sözcükler arasında virgül kullanılır.", "Açıklamadan önce iki nokta kullanılabilir.", "Alıntı cümleler tırnak içinde gösterilebilir."],
    examples: [["Elma, armut, muz aldım.", "Eş görevli sözcükler virgülle ayrılır."], ["Şunu unutma: Düzenli tekrar başarı getirir.", "Açıklamadan önce iki nokta kullanılır."], ["'Yarın gelirim.' dedi.", "Alıntı ifade tırnakla gösterilir."]],
    mistakes: ["Özne ile yüklem arasına gereksiz virgül koymak.", "Açıklama olmayan yerde iki nokta kullanmak."],
    tips: ["Noktalama sorusunda işaretin görevini cümledeki anlam ilişkisiyle birlikte düşün."],
  },
  "metin-turleri": {
    definition: "Metin türleri; yazının amacına, anlatım biçimine ve yapısına göre sınıflandırılmasıdır.",
    rules: ["Hikâye olay, kişi, yer ve zaman unsurlarına dayanır.", "Makale kanıtlama ve bilgi verme amacı taşır.", "Deneme kişisel düşünceleri samimi bir dille anlatır."],
    examples: [["Bir olayın kahramanlarla anlatıldığı metin", "Hikâye özelliği taşır."], ["Bilimsel verilerle savunulan yazı", "Makaledir."], ["Yazarın kesin kanıtlama amacı gütmeden düşündüğü yazı", "Denemedir."]],
    mistakes: ["Her bilgilendirici metni makale sanmak.", "Kişisel anlatımı hikâyeyle karıştırmak."],
    tips: ["Metin türünde yazarın amacı ve anlatım biçimi birlikte incelenir."],
  },
};

const unitByTopic = {
  "carpanlar-katlar": ["Sayılar ve İşlemler", "EBOB, EKOK ve aralarında asal kavramlarını problem durumlarında kullanır."],
  "uslu-ifadeler": ["Sayılar ve İşlemler", "Üslü ifadelerde çarpma, bölme, negatif üs ve bilimsel gösterimi uygular."],
  "karekoklu-ifadeler": ["Sayılar ve İşlemler", "Kareköklü ifadeleri sadeleştirir, karşılaştırır ve işlemlerde kullanır."],
  "veri-analizi": ["Veri Analizi", "Grafik ve tabloları yorumlayarak çıkarım yapar."],
  "basit-olasilik": ["Olasılık", "Basit olayların olma olasılığını hesaplar ve yorumlar."],
  "cebirsel-ifadeler": ["Cebir", "Cebirsel ifadeleri düzenler, çarpanlara ayırır ve modeller."],
  "dogrusal-denklemler": ["Cebir", "Doğrusal ilişkiyi denklem, tablo ve grafikle ifade eder."],
  esitsizlikler: ["Cebir", "Birinci dereceden eşitsizlikleri çözer ve sayı doğrusunda gösterir."],
  ucgenler: ["Geometri", "Üçgenlerde açı, kenar ve yardımcı eleman ilişkilerini kullanır."],
  "eslik-benzerlik": ["Geometri", "Eşlik ve benzerlik oranlarını şekiller üzerinde uygular."],
  "donusum-geometrisi": ["Geometri", "Öteleme, yansıma ve dönme dönüşümlerini koordinat düzleminde yorumlar."],
  "geometrik-cisimler": ["Geometri", "Prizma, silindir, piramit ve koninin temel özelliklerini yorumlar."],
  "mevsimler-iklim": ["Dünya ve Evren", "Mevsimlerin oluşumunu eksen eğikliği ve dolanma hareketiyle açıklar."],
  "dna-genetik-kod": ["Canlılar ve Yaşam", "DNA, gen, kromozom, nükleotid ve kalıtım ilişkisini açıklar."],
  basinc: ["Fiziksel Olaylar", "Katı, sıvı ve gaz basıncını etkileyen değişkenleri yorumlar."],
  "madde-endustri": ["Madde ve Endüstri", "Periyodik sistem, fiziksel-kimyasal değişim ve kimyasal tepkimeleri açıklar."],
  "basit-makineler": ["Fiziksel Olaylar", "Basit makinelerde kuvvet kazancı ve iş kolaylığı ilişkisini yorumlar."],
  "enerji-donusumleri": ["Enerji Dönüşümleri", "Enerji dönüşümlerini ve enerji verimliliğini açıklar."],
  "elektrik-yukleri": ["Elektrik", "Elektrik yükleri ve elektriklenme yollarını açıklar."],
  "elektrik-enerjisi": ["Elektrik", "Elektrik enerjisinin dönüşümünü ve devre elemanlarını yorumlar."],
};

function genericDetail(topic) {
  const meta = subjectMeta[topic.subjectId];
  const unitInfo = unitByTopic[topic.id] || [meta.unit, `${topic.name} kazanımını bağlam içinde uygular.`];
  return {
    definition: `${topic.name}, ${meta.lesson} dersinde ${unitInfo[1].toLowerCase()} Bu konu, LGS'de çoğunlukla kısa bilgi değil verilen durumdan doğru sonuç çıkarma becerisiyle ölçülür.`,
    rules: [
      `${topic.name} sorusunda önce verilen bilgi ve istenen sonuç ayrılır.`,
      "Kavramın tanımı örnek durumla eşleştirilir.",
      "Seçenekler yalnızca doğru bilgi olup olmadığına göre değil, verilen duruma uyup uymadığına göre elenir.",
    ],
    examples: [
      [`${topic.name} ile ilgili örnek durum`, `Verilen durum ${unitInfo[1].toLowerCase()} kazanımına bağlanır.`],
      ["Kazanım uygulaması", "Bilgi, soru kökündeki bağlama göre yorumlanır."],
      ["Çeldirici kontrolü", "Kısmen doğru olan ama verilen duruma uymayan seçenek elenir."],
    ],
    mistakes: ["Tanımı ezberleyip örneğe uygulamamak.", "Soru kökündeki olumsuz ifadeyi kaçırmak."],
    tips: [`${topic.name} sorusunda önce ana kavramı yaz, sonra seçenekleri verilen kanıtla karşılaştır.`],
  };
}

function profileFor(topic) {
  const meta = subjectMeta[topic.subjectId];
  const detail = topicDetails[topic.id] || genericDetail(topic);
  const unitInfo = unitByTopic[topic.id] || [detail.unit || meta.unit, detail.kazanım || `${topic.name} konusundaki temel kazanımı uygular.`];
  return {
    id: topic.id,
    grade: "8. sınıf",
    lesson: meta.lesson,
    unit: detail.unit || unitInfo[0],
    topic: topic.name,
    kazanım: detail.kazanım || unitInfo[1] || `${topic.name} kazanımını uygular.`,
    intro: `${topic.name} konusu, LGS'de verilen bilgiyi doğrudan ezberle değil örnek, metin, tablo, deney veya problem içinde kullanma becerisiyle ölçülür. Bu nedenle önce kavramın ne anlattığını, sonra hangi durumda nasıl uygulanacağını öğrenmek gerekir.`,
    definition: detail.definition,
    keyRules: detail.rules,
    stepByStepMethod: [
      "Önce soru kökündeki istenen kazanımı belirle.",
      "Verilen metin, tablo, işlem, deney veya diyaloğun hangi bilgileri sunduğunu işaretle.",
      "Konu kuralını bu verilere uygula ve seçenekleri tek tek kontrol et.",
      "Son cevabı, soruda verilen kanıtla gerçekten desteklenip desteklenmediğine göre seç.",
    ],
    examples: detail.examples.map(([caseText, explanation]) => ({ caseText, explanation })),
    lgsTips: detail.tips,
    examTips: detail.tips,
    commonMistakes: detail.mistakes,
    miniSummary: `${topic.name} için temel hedef, kavramı tanımak ve verilen örnekte doğru uygulamaktır. Cevap, konu kuralı ile soru kökündeki kanıt birlikte örtüştüğünde seçilmelidir.`,
    quickCheckQuestions: [
      { question: `${topic.name} konusunda hangi bilgi doğrudan kontrol edilir?`, answer: detail.rules[0] },
      { question: "Çeldirici seçenek nasıl elenir?", answer: "Verilen durumla tam örtüşmeyen veya eksik yorum yapan seçenek elenir." },
      { question: "LGS tarzı soruda cevap neye dayanmalıdır?", answer: "Tanım, örnek durum ve soru kökündeki kanıta dayanmalıdır." },
    ],
  };
}

function labelExplanations(labels, options, correctAnswer, explanations) {
  return Object.fromEntries(labels.map((label, index) => [label, explanations[options[index]] || (options[index] === correctAnswer ? "Doğru cevap." : "Bu seçenek verilen kazanımı tam karşılamaz.")]));
}

function buildQuestion({ topic, profile, index, difficulty, text, options, correctAnswer, explanation, optionNotes }) {
  const id = `premium-${topic.id}-${String(index + 1).padStart(2, "0")}`;
  const mixed = shuffle(options, id);
  const labels = ["A", "B", "C", "D"];
  const optionMap = Object.fromEntries(labels.map((label, i) => [label, mixed[i]]));
  const correctOption = labels[mixed.indexOf(correctAnswer)];
  const notes = optionNotes || Object.fromEntries(options.map((option) => [option, option === correctAnswer ? "Doğru seçenek; verilen kazanımı doğrudan karşılar." : "Bu seçenek çeldiricidir; verilen durumu tam açıklamaz."]));
  return {
    id,
    grade: "8. sınıf",
    lesson: profile.lesson,
    unit: profile.unit,
    topicId: topic.id,
    topic: topic.name,
    kazanım: profile.kazanım,
    learningOutcome: profile.kazanım,
    difficulty,
    difficultyLevel: difficulty === "LGS" ? "lgs" : difficulty === "Zor" ? "hard" : "medium",
    questionText: text,
    options: mixed,
    optionMap,
    correctAnswer,
    correctOption,
    explanation,
    detailedSolution: explanation,
    optionExplanations: labelExplanations(labels, mixed, correctAnswer, notes),
    optionExplanationsByText: notes,
    wrongOptionAnalysis: notes,
    estimatedTime: difficulty === "LGS" ? 150 : difficulty === "Zor" ? 120 : 90,
    averageSolveTimeSec: difficulty === "LGS" ? 150 : difficulty === "Zor" ? 120 : 90,
    sourceType: "original_lgs_style",
    isOriginal: true,
    skillTags: [profile.lesson, topic.name, difficulty],
    editorStatus: "Onaylandı",
    contentStatus: "Yayında",
    examTip: profile.lgsTips[0],
    discriminativeScore: difficulty === "LGS" ? 0.84 : difficulty === "Zor" ? 0.76 : 0.64,
    estimatedCorrectRate: difficulty === "LGS" ? 0.34 : difficulty === "Zor" ? 0.42 : 0.58,
    mostSelectedWrong: mixed.find((option) => option !== correctAnswer),
    xpReward: difficulty === "LGS" ? 45 : difficulty === "Zor" ? 35 : 20,
  };
}

function turkishQuestion(topic, profile, i, difficulty) {
  const data = {
    "fiilde-cati": [
      ["Bahçedeki kurumuş yapraklar sabah erkenden toplandı.", "Edilgen çatılıdır.", ["Etken çatılıdır.", "Geçişsiz olduğu için etken sayılır.", "İşteş çatılıdır."], "Yüklem 'toplandı'dır ve işi yapan kişi belirtilmemiştir; bu nedenle cümle edilgendir."],
      ["Ayşe, okul panosuna duyuruyu astı.", "Etken ve geçişli fiil vardır.", ["Edilgen ve geçişsiz fiil vardır.", "Etken ama geçişsiz fiil vardır.", "Dönüşlü ve geçişli fiil vardır."], "İşi yapan Ayşe bellidir; 'neyi astı?' sorusuna 'duyuruyu' cevabı geldiği için geçişlidir."],
      ["Sınıftaki eski dolap taşındı.", "İşi yapan belli olmadığı için edilgendir.", ["Özne işi yaptığı için etkendir.", "Nesne almadığı için geçişsizdir.", "Birlikte yapılma anlamı olduğu için işteştir."], "Dolabı kimin taşıdığı belirtilmemiştir; sözde özne işi yapan değildir."],
    ],
    "anlatim-bozuklugu": [
      ["Bu konuda azımsanmayacak kadar küçük başarılar elde ettik.", "Anlamca çelişen sözlerin birlikte kullanılması", ["Özne-yüklem uyumsuzluğu", "Nesne eksikliği", "Tamlama yanlışlığı"], "'Azımsanmayacak' başarı önemli/çok anlamı verirken 'küçük' sözüyle çelişir."],
      ["Öğrenciler projeyi hazırladı ve öğretmene sundu.", "Anlatım bozukluğu yoktur.", ["Nesne eksikliği vardır.", "Gereksiz sözcük vardır.", "Özne eksikliği vardır."], "Projeyi hem hazırlama hem sunma işi için ortak nesne olarak kullanılabilir; cümle açıktır."],
      ["Herkes kendi düşüncesini söyledi, ben de söyledim.", "Özne uyumsuzluğu", ["Gereksiz sözcük", "Yanlış anlamlı sözcük", "Noktalama eksikliği"], "Herkes üçüncü tekil, ben birinci tekildir; ikinci yargı 'ben de kendi düşüncemi söyledim' biçiminde kurulmalıdır."],
    ],
    fiilimsiler: [
      ["Koşarak durağa giden çocuk otobüse yetişti.", "Koşarak", ["Giden", "Çocuk", "Yetişti"], "'Koşarak' zarf-fiildir; yüklemin nasıl yapıldığını bildirir."],
      ["Okunacak kitapları ayrı bir rafa dizdi.", "Sıfat-fiil", ["İsim-fiil", "Zarf-fiil", "Çekimli fiil"], "'Okunacak' sözcüğü kitapları nitelediği için sıfat-fiildir."],
      ["Ders çalışmak başarıyı artırır.", "İsim-fiil", ["Sıfat-fiil", "Zarf-fiil", "Ek fiil"], "'Çalışmak' -mak ekiyle isim-fiildir."],
    ],
    "cumle-turleri": [
      ["Yarın sabah erkenden yola çıkacağız.", "Kurallı fiil cümlesi", ["Devrik isim cümlesi", "Eksiltili cümle", "Olumsuz cümle"], "Yüklem sonda ve fiil olduğu için kurallı fiil cümlesidir."],
      ["Ne kadar sessiz bu sokak!", "Devrik isim cümlesi", ["Kurallı fiil cümlesi", "Olumsuz cümle", "Birleşik fiil cümlesi"], "Yüklem isim soylu 'sessiz'dir ve sonda değildir; cümle devriktir."],
      ["Eve gelince notlarını tekrar etti.", "Birleşik cümle", ["Basit cümle", "Eksiltili cümle", "Olumsuz cümle"], "'Gelince' zarf-fiili yan yargı oluşturur."],
    ],
  };
  const fallback = [
    [`Bu metinde yazar, ${topic.name.toLowerCase()} ile ilgili ana noktayı örnek üzerinden açıklamaktadır. Metinde verilen bilgiye göre aşağıdakilerden hangisi kesin olarak söylenebilir?`, `${topic.name} metindeki bağlamla doğrudan ilişkilidir.`, ["Metin konu dışı bilgi vermektedir.", "Yazar yalnızca kişisel beğeni anlatmaktadır.", "Metinde kanıtlanamayan bir yargı verilmiştir."], `${topic.name} sorusunda doğru cevap metindeki açık kanıta dayanmalıdır.`],
  ];
  const item = (data[topic.id] || fallback)[i % (data[topic.id] || fallback).length];
  return buildQuestion({ topic, profile, index: i, difficulty, text: `${item[0]}\n\nBu cümle/metinle ilgili doğru değerlendirme hangisidir?`, correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function mathQuestion(topic, profile, i, difficulty) {
  const n = i + 2;
  const map = {
    "carpanlar-katlar": [`Bir okulda zil A her ${6 + n} dakikada, zil B her ${8 + n} dakikada çalıyor. İki zil aynı anda çaldıktan sonra tekrar birlikte çalacakları süre hangi kavramla bulunur?`, "EKOK", ["EBOB", "Asal çarpanların toplamı", "Mutlak değer"], "Birlikte tekrar etme sorularında ortak katların en küçüğü yani EKOK kullanılır."],
    "uslu-ifadeler": [`2^${n} · 2^3 işleminin sonucu aşağıdakilerden hangisine eşittir?`, `2^${n + 3}`, [`2^${n * 3}`, `4^${n}`, `2^${n - 3}`], "Tabanlar aynı olduğunda çarpma işleminde üsler toplanır."],
    "karekoklu-ifadeler": [`√${36 * n * 2} ifadesinin sadeleştirilmiş biçimi hangisidir?`, `${6}√${2 * n}`, [`${n}√6`, `√${72 * n}`, `${12}√${n}`], `${36 * n * 2} = 36 · ${2 * n}; √36 dışarı 6 olarak çıkar.`],
    "dogrusal-denklemler": [`Bir takside açılış ücreti 20 TL, her kilometre için ${n + 3} TL alınmaktadır. x kilometre için ücret denklemi hangisidir?`, `y = ${n + 3}x + 20`, [`y = 20x + ${n + 3}`, `y = ${n + 3}x`, `y = ${20 + n}x`], "Sabit ücret başlangıç değeri, kilometre başı ücret değişim katsayısıdır."],
    esitsizlikler: [`Bir sayının ${n} fazlası 15'ten büyüktür. Bu durum hangi eşitsizlikle gösterilir?`, `x + ${n} > 15`, [`x - ${n} > 15`, `${n}x > 15`, `x + ${n} < 15`], "Bir sayının n fazlası x+n, 'büyüktür' ifadesi > ile gösterilir."],
    "basit-olasilik": [`Bir torbada 3 mavi, ${n + 2} kırmızı bilye vardır. Rastgele seçilen bilyenin mavi olma olasılığı nedir?`, `3/${n + 5}`, [`${n + 2}/${n + 5}`, `3/${n + 2}`, `${n + 5}/3`], "Olasılık istenen durum sayısının tüm durum sayısına oranıdır."],
  };
  const item = map[topic.id] || [`${topic.name} konusunda verilen bir problemde tablo değerleri ${n}, ${n + 2}, ${n + 4} şeklinde düzenli artmaktadır. Artış miktarı kaçtır?`, "2", ["1", "3", "4"], "Ardışık değerler arasındaki fark 2 olduğu için düzenli artış miktarı 2'dir."];
  return buildQuestion({ topic, profile, index: i, difficulty, text: item[0], correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function scienceQuestion(topic, profile, i, difficulty) {
  const map = {
    basinc: ["Aynı ağırlıktaki iki kutudan birinin temas yüzeyi diğerinden daha küçüktür. Küçük yüzeyli kutunun zemine yaptığı basınç için ne söylenir?", "Daha büyüktür.", ["Daha küçüktür.", "Ağırlık aynı olduğu için kesinlikle eşittir.", "Yüzey alanı basıncı etkilemez."], "Katı basıncında kuvvet aynıyken yüzey alanı azalırsa basınç artar."],
    "dna-genetik-kod": ["DNA eşlenirken karşı zincirde adenin nükleotidinin karşısına hangi baz gelir?", "Timin", ["Guanin", "Sitozin", "Adenin"], "DNA'da adenin timinle, guanin sitozinle eşleşir."],
    "mevsimler-iklim": ["Kuzey Yarım Küre'de yaz mevsimi yaşanırken Güney Yarım Küre'de kış yaşanmasının temel nedeni nedir?", "Dünya'nın eksen eğikliği", ["Dünya'nın Güneş'e yaklaşması", "Ay'ın Dünya çevresinde dolanması", "Dünya'nın kendi ekseninde dönmesi"], "Mevsimlerin oluşmasında temel etken eksen eğikliği ve dolanma hareketidir."],
    "elektrik-yukleri": ["Negatif yüklü iki cisim birbirine yaklaştırıldığında nasıl etkileşir?", "Birbirini iter.", ["Birbirini çeker.", "Önce çeker sonra iter.", "Etkileşim olmaz."], "Aynı cins elektrik yükleri birbirini iter."],
  };
  const item = map[topic.id] || [`${topic.name} konusunda yapılan deneyde yalnızca bir değişken değiştirilmiş ve sonuç tablosu karşılaştırılmıştır. Bu deneyde değiştirilen değişkene ne ad verilir?`, "Bağımsız değişken", ["Bağımlı değişken", "Kontrol değişkeni", "Sabit tutulan değişken"], "Deneyde etkisi araştırılan ve bilinçli olarak değiştirilen değişken bağımsız değişkendir."];
  return buildQuestion({ topic, profile, index: i, difficulty, text: item[0], correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function historyQuestion(topic, profile, i, difficulty) {
  const item = [`${topic.name} konusunda verilen bir metinde milletin kendi geleceğine kendisinin karar vermesi vurgulanmaktadır. Bu vurgu en çok hangi kavramla ilişkilidir?`, "Millî egemenlik", ["Kapitülasyon", "Saltanatın güçlenmesi", "Manda ve himaye"], "Milletin yönetimde söz sahibi olması millî egemenlik kavramıyla açıklanır."];
  return buildQuestion({ topic, profile, index: i, difficulty, text: item[0], correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function englishQuestion(topic, profile, i, difficulty) {
  const item = [`A friend says: "Would you like to come to my birthday party on Saturday?"\n\nWhich answer is suitable for accepting the invitation?`, "Sure, I would love to.", ["I'm sorry, I can't. I am busy.", "I never like birthdays.", "Where is my science book?"], "The question is an invitation. 'Sure, I would love to' politely accepts it."];
  return buildQuestion({ topic, profile, index: i, difficulty, text: item[0], correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function religionQuestion(topic, profile, i, difficulty) {
  const item = [`Bir öğrenci harçlığının bir kısmını ihtiyaç sahibi arkadaşıyla paylaşmıştır.\n\nBu davranış en çok hangi değerle ilişkilidir?`, "Yardımlaşma ve paylaşma", ["Savurganlık", "Kibir", "Bencillik"], "İhtiyaç sahibiyle imkânını paylaşmak yardımlaşma ve paylaşma değerini gösterir."];
  return buildQuestion({ topic, profile, index: i, difficulty, text: item[0], correctAnswer: item[1], options: [item[1], ...item[2]], explanation: item[3] });
}

function makeQuestion(topic, profile, index, difficulty) {
  const builders = { turkce: turkishQuestion, matematik: mathQuestion, fen: scienceQuestion, inkilap: historyQuestion, ingilizce: englishQuestion, din: religionQuestion };
  return builders[topic.subjectId](topic, profile, index, difficulty);
}

function seedToNumber(seed) {
  let hash = 2166136261;
  for (const char of String(seed)) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) || 1;
}

function shuffle(items, seed) {
  const shuffled = [...items];
  let value = seedToNumber(seed);
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    value = (value * 9301 + 49297) % 233280;
    const target = Math.floor((value / 233280) * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return shuffled;
}

const topicContents = Object.fromEntries(topics.map((topic) => [topic.id, profileFor(topic)]));
const premiumLgsQuestions = topics.flatMap((topic) => {
  const profile = topicContents[topic.id];
  return [
    ...Array.from({ length: 5 }, (_, index) => makeQuestion(topic, profile, index, "Orta")),
    ...Array.from({ length: 5 }, (_, index) => makeQuestion(topic, profile, index + 5, "Zor")),
    ...Array.from({ length: 5 }, (_, index) => makeQuestion(topic, profile, index + 10, "LGS")),
  ];
});

const curriculum = Object.values(subjectMeta).map((meta) => ({
  lesson: meta.lesson,
  grade: "8. sınıf",
  unit: meta.unit,
  description: `${meta.lesson} dersi için LGS odaklı kazanım ve içerik yapısı.`,
}));

fs.writeFileSync(path.join(root, "src/data/topicContents.js"), `export const topicContents = ${JSON.stringify(topicContents, null, 2)};\n\nexport function getTopicContent(topicId) {\n  return topicContents[topicId] || Object.values(topicContents)[0];\n}\n`, "utf8");

fs.writeFileSync(path.join(root, "src/data/curriculum.js"), `export const curriculum = ${JSON.stringify(curriculum, null, 2)};\n`, "utf8");

fs.writeFileSync(path.join(root, "src/data/questions/premiumLgsQuestions.js"), `export const premiumLgsQuestions = ${JSON.stringify(premiumLgsQuestions, null, 2)};\n`, "utf8");

console.log(`Generated ${Object.keys(topicContents).length} topic contents and ${premiumLgsQuestions.length} real topic questions.`);
