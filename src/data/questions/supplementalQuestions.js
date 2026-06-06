import { topics } from "../topics.js";
import { difficultyForIndex, makeQuestion } from "./helpers.js";

const lessonBySubject = {
  turkce: "Türkçe",
  matematik: "Matematik",
  fen: "Fen Bilimleri",
  inkilap: "İnkılap Tarihi",
  ingilizce: "İngilizce",
};

const turkceQuestions = {
  "sozcukte-anlam": [
    ["Aşağıdaki cümlelerin hangisinde 'perde' sözcüğü mecaz anlamda kullanılmıştır?", ["Oyunun perdesi açıldı.", "Gerçeklerin üstüne perde çekti.", "Perdeyi akşam kapattı.", "Sahneye kırmızı perde takıldı."], "Gerçeklerin üstüne perde çekti.", "Burada perde, gerçeği gizleme anlamında mecazdır."],
    ["'Kök' sözcüğü hangi cümlede terim anlamıyla kullanılmıştır?", ["Bitkinin kökü kurudu.", "Sözcüğün kökünü buldu.", "Kök boya kullandı.", "Köklerine bağlı kaldı."], "Sözcüğün kökünü buldu.", "Dil bilgisinde kök, sözcüğün anlamlı en küçük parçasıdır."],
  ],
  "cumlede-anlam": [
    ["'Düzenli tekrar yaparsan konuyu unutmazsın.' cümlesinde hangi anlam ilişkisi vardır?", ["Koşul-sonuç", "Amaç-sonuç", "Karşılaştırma", "Benzetme"], "Koşul-sonuç", "Unutmama sonucu, düzenli tekrar yapma koşuluna bağlanmıştır."],
    ["Aşağıdakilerden hangisi nesnel yargıdır?", ["Bu test çok kolaydı.", "Kitap 184 sayfadır.", "En güzel ders Türkçedir.", "Film oldukça sıkıcıydı."], "Kitap 184 sayfadır.", "Sayfa sayısı kanıtlanabilir olduğu için nesneldir."],
  ],
  "paragrafta-anlam": [
    ["Bir metinde yazar, teknolojinin zamanı doğru kullanınca yararlı olduğunu vurguluyorsa ana düşünce hangisidir?", ["Teknoloji bilinçli kullanılırsa faydalıdır.", "Teknoloji tamamen zararlıdır.", "Zaman herkes için gereksizdir.", "Okumak teknolojiyi engeller."], "Teknoloji bilinçli kullanılırsa faydalıdır.", "Metnin bütünü teknolojinin bilinçli kullanımı üzerine kuruludur."],
    ["Paragrafta 'bu düşünceye ulaşılamaz' sorusunda hangi seçenek aranır?", ["Metinde dayanağı olmayan seçenek", "Metindeki ilk cümle", "Yazarın adı", "En kısa seçenek"], "Metinde dayanağı olmayan seçenek", "Çıkarılamaz sorusunda metinden kanıtlanamayan yargı bulunur."],
  ],
  fiilimsiler: [
    ["'Kitabı bitirince not çıkardı.' cümlesindeki fiilimsi hangisidir?", ["bitirince", "kitabı", "not", "çıkardı"], "bitirince", "-ince eki zarf-fiil yapmıştır."],
    ["Aşağıdaki cümlelerin hangisinde sıfat-fiil vardır?", ["Gelen misafirleri karşıladı.", "Koşarak eve gitti.", "Yüzmek faydalıdır.", "Dün erken uyudu."], "Gelen misafirleri karşıladı.", "Gelen sözcüğü misafirleri niteleyen sıfat-fiildir."],
  ],
  "fiilde-cati": [
    ["'Sorular dikkatle çözüldü.' cümlesinin çatısı için hangisi doğrudur?", ["Edilgendir çünkü işi yapan belli değildir.", "Etkendir çünkü özne işi yapar.", "Geçişsizdir çünkü nesne vardır.", "İşteştir çünkü birlikte yapılmıştır."], "Edilgendir çünkü işi yapan belli değildir.", "Çözme işini kimin yaptığı söylenmediği için edilgendir."],
    ["'Öğrenci defterini düzenledi.' cümlesi nesnesine göre nasıldır?", ["Geçişli", "Geçişsiz", "Edilgen", "Dönüşlü"], "Geçişli", "'Neyi düzenledi?' sorusuna defterini cevabı gelir."],
  ],
  "cumle-turleri": [
    ["'Akşam bütün soruları çözdüm.' cümlesi yüklemin yerine göre nasıldır?", ["Kurallı", "Devrik", "Eksiltili", "Olumsuz"], "Kurallı", "Yüklem cümlenin sonunda yer aldığı için kurallıdır."],
    ["'Ne kadar sessiz bir sınıf!' cümlesi yüklemin durumuna göre hangisidir?", ["Eksiltili", "Kurallı", "Olumsuz", "Soru"], "Eksiltili", "Yüklem kullanılmadan anlam tamamlanmıştır."],
  ],
  "anlatim-bozuklugu": [
    ["'Bu konuda azımsanmayacak kadar küçük başarılar elde etti.' cümlesindeki anlatım bozukluğu neden kaynaklanır?", ["Anlamca çelişen sözlerin birlikte kullanılmasından", "Özne eksikliğinden", "Noktalama yanlışından", "Yüklem eksikliğinden"], "Anlamca çelişen sözlerin birlikte kullanılmasından", "Azımsanmayacak ve küçük ifadeleri anlamca çelişir."],
    ["'Herkes sınava girdi, sonuçlarını bekliyor.' cümlesinde bozukluk nasıl giderilir?", ["Herkes sınava girdi, herkes sonucunu bekliyor.", "Herkes sınava girdi sonuç bekliyor.", "Sınava herkes girdi, bekledi.", "Herkes sınava sonuçlarını girdi."], "Herkes sınava girdi, herkes sonucunu bekliyor.", "İkinci yargıda özne-belirtme uyumu sağlanmalıdır."],
  ],
  "yazim-kurallari": [
    ["Aşağıdaki cümlelerin hangisinde yazım yanlışı vardır?", ["Bugün de bizimle gelecek.", "Her şey yolunda.", "Bir kaç soru çözdüm.", "Türkçe dersini seviyorum."], "Bir kaç soru çözdüm.", "Birkaç sözcüğü bitişik yazılır."],
    ["Aşağıdakilerden hangisi doğru yazılmıştır?", ["haftasonu", "pekçok", "hiçbir", "birşey"], "hiçbir", "Hiçbir sözcüğü bitişik yazılır."],
  ],
  "noktalama-isaretleri": [
    ["'Sevgili Arkadaşlar bugün yeni konuya başlıyoruz' cümlesinde seslenmeden sonra hangi işaret kullanılmalıdır?", ["Virgül", "Nokta", "İki nokta", "Kısa çizgi"], "Virgül", "Seslenme sözlerinden sonra virgül kullanılır."],
    ["Aşağıdaki cümlelerin hangisinde iki nokta doğru kullanılmıştır?", ["Şunu unutma: Düzenli tekrar başarı getirir.", "Şunu: unutma düzenli tekrar.", "Unutma düzenli: tekrar başarı.", "Düzenli: tekrar: başarı."], "Şunu unutma: Düzenli tekrar başarı getirir.", "Açıklama yapılmadan önce iki nokta kullanılabilir."],
  ],
  "metin-turleri": [
    ["Bir kişinin yaşamının başkası tarafından anlatıldığı metin türü hangisidir?", ["Biyografi", "Otobiyografi", "Deneme", "Masal"], "Biyografi", "Biyografide bir kişinin yaşamı başka biri tarafından anlatılır."],
    ["Yazarın kişisel düşüncelerini kesin kanıtlama zorunluluğu olmadan anlattığı tür hangisidir?", ["Deneme", "Haber yazısı", "Kılavuz", "Tutanak"], "Deneme", "Denemede yazar kişisel görüşlerini samimi bir dille aktarır."],
  ],
};

const mathFactories = {
  "carpanlar-katlar": (n) => {
    const a = 12 + n;
    const b = 18 + n;
    const ebob = gcd(a, b);
    return [`${a} ve ${b} sayılarının EBOB'u kaçtır?`, [String(ebob), String(ebob + 2), String(a + b), String(Math.max(a, b))], String(ebob), "EBOB, iki sayıyı da bölen en büyük doğal sayıdır."];
  },
  "uslu-ifadeler": (n) => {
    const base = 2 + (n % 4);
    const firstPower = 2 + (n % 7);
    const secondPower = 1 + (Math.floor(n / 7) % 6);
    const answer = base ** (firstPower + secondPower);
    return [`${base}^${firstPower} · ${base}^${secondPower} işleminin sonucu aşağıdakilerden hangisidir?`, [String(answer), String(base ** firstPower), String(firstPower + secondPower), String(base ** (firstPower * secondPower))], String(answer), "Tabanlar aynıysa üsler toplanır."];
  },
  "karekoklu-ifadeler": (n) => [`√${(n + 2) ** 2 * 3} ifadesinin sadeleşmiş hâli hangisidir?`, [`${n + 2}√3`, `3√${n + 2}`, `${n + 2}√2`, `${(n + 2) * 3}`], `${n + 2}√3`, "Tam kare çarpan kök dışına çıkarılır."],
  "veri-analizi": (n) => { const nums = [n + 3, n + 5, n + 7, n + 9]; const avg = nums.reduce((a, b) => a + b, 0) / nums.length; return [`${nums.join(", ")} veri grubunun aritmetik ortalaması kaçtır?`, [String(avg), String(avg + 1), String(avg - 1), String(nums[3])], String(avg), "Aritmetik ortalama, verilerin toplamının veri sayısına bölünmesiyle bulunur."]; },
  "basit-olasilik": (n) => [`Bir torbada ${n + 2} mavi, ${n + 3} kırmızı bilye vardır. Rastgele seçilen bilyenin mavi olma olasılığı nedir?`, [`${n + 2}/${2 * n + 5}`, `${n + 3}/${2 * n + 5}`, `1/${2 * n + 5}`, `${2 * n + 5}/${n + 2}`], `${n + 2}/${2 * n + 5}`, "İstenen durum sayısı tüm durum sayısına bölünür."],
  "cebirsel-ifadeler": (n) => [`${n}(x + 2) ifadesinin eşiti hangisidir?`, [`${n}x + ${2 * n}`, `${n}x + 2`, `x + ${2 * n}`, `${2 * n}x`], `${n}x + ${2 * n}`, "Çarpma işlemi parantez içindeki her terime dağıtılır."],
  esitsizlikler: (n) => [`x + ${n} > ${2 * n + 3} eşitsizliğini sağlayan x değerleri hangisidir?`, [`x > ${n + 3}`, `x < ${n + 3}`, `x > ${2 * n + 3}`, `x = ${n + 3}`], `x > ${n + 3}`, "Her iki taraftan aynı sayı çıkarılarak x yalnız bırakılır."],
  "dogrusal-denklemler": (n) => [`2x + ${n} = ${3 * n + 4} denkleminde x kaçtır?`, [String(n + 2), String(n), String(2 * n + 4), String(n + 4)], String(n + 2), "Sabit terim karşıya alınır, sonra katsayıya bölünür."],
  ucgenler: (n) => {
    const firstAngle = 32 + (n % 48);
    const secondAngle = 44 + (Math.floor(n / 2) % 42);
    const thirdAngle = 180 - firstAngle - secondAngle;
    return [`Bir üçgende iki açı ${firstAngle}° ve ${secondAngle}° ise üçüncü açı kaç derecedir?`, [String(thirdAngle), String(thirdAngle + 10), String(thirdAngle - 10), String(180 - firstAngle)], String(thirdAngle), "Üçgenin iç açıları toplamı 180°dir."];
  },
  "donusum-geometrisi": (n) => [`A(${n}, ${n + 1}) noktası 3 birim sağa, 2 birim yukarı ötelenirse yeni koordinatı nedir?`, [`(${n + 3}, ${n + 3})`, `(${n - 3}, ${n + 3})`, `(${n + 3}, ${n - 1})`, `(${n + 2}, ${n + 4})`], `(${n + 3}, ${n + 3})`, "Sağa ötelemede x, yukarı ötelemede y değeri artar."],
  "geometrik-cisimler": (n) => [`Ayrıtları ${n}, 4 ve 5 cm olan dikdörtgenler prizmasının hacmi kaç cm³tür?`, [String(n * 20), String(n + 9), String(2 * (n + 4 + 5)), String(n * 9)], String(n * 20), "Dikdörtgenler prizmasının hacmi üç ayrıtın çarpımıdır."],
};

const fenQuestions = {
  "mevsimler-iklim": ["Dünya'nın eksen eğikliği ve dolanma hareketi birlikte hangi olayı oluşturur?", ["Mevsimlerin oluşması", "Gece-gündüz oluşması", "Ay tutulması", "Gelgit"], "Mevsimlerin oluşması", "Mevsimler eksen eğikliği ve Dünya'nın Güneş etrafında dolanmasıyla oluşur."],
  "dna-genetik-kod": ["DNA'nın görev birimi olarak kabul edilen yapı hangisidir?", ["Gen", "Doku", "Organ", "Sistem"], "Gen", "Gen, belirli bir özelliği taşıyan DNA parçasıdır."],
  basinc: ["Aynı kuvvet daha küçük yüzeye uygulanırsa basınç nasıl değişir?", ["Artar", "Azalır", "Değişmez", "Sıfır olur"], "Artar", "Basınç kuvvetle doğru, yüzey alanıyla ters orantılıdır."],
  "madde-endustri": ["Kimyasal tepkimelerde toplam kütle için hangisi doğrudur?", ["Korunur", "Her zaman artar", "Her zaman azalır", "Yok olur"], "Korunur", "Kimyasal tepkimelerde kütlenin korunumu yasası geçerlidir."],
  "basit-makineler": ["Sabit makara hangi kolaylığı sağlar?", ["Kuvvetin yönünü değiştirir", "Her zaman kuvvetten kazanç sağlar", "Enerjiyi yok eder", "Yolu sıfırlar"], "Kuvvetin yönünü değiştirir", "Sabit makara kuvvetin yönünü değiştirerek kullanım kolaylığı sağlar."],
  "enerji-donusumleri": ["Bir ampulde elektrik enerjisi temel olarak hangi enerji türlerine dönüşür?", ["Işık ve ısı", "Ses ve hareket", "Kimyasal ve nükleer", "Sadece hareket"], "Işık ve ısı", "Ampulde elektrik enerjisi ışık ve ısı enerjisine dönüşür."],
  "elektrik-yukleri": ["Aynı cins elektrik yükleri birbirine nasıl etki eder?", ["Birbirini iter", "Birbirini çeker", "Etkileşmez", "Yükleri yok olur"], "Birbirini iter", "Aynı cins yükler birbirini iter."],
  "elektrik-enerjisi": ["Bir elektrik devresinde ampul parlaklığı hangi durumda genellikle artar?", ["Pil sayısı artarsa", "Anahtar açılırsa", "Devre koparsa", "Direnç çok artarsa"], "Pil sayısı artarsa", "Pil sayısının artması devredeki gerilimi artırabilir."],
};

const historyQuestions = {
  "bir-kahraman-doguyor": ["Mustafa Kemal'in farklı şehirlerde eğitim görmesi onun hangi yönünü geliştirmiştir?", ["Çok yönlü düşünmesini", "Sadece askerî rütbesini", "Tarımı öğrenmesini", "Sanattan uzaklaşmasını"], "Çok yönlü düşünmesini", "Farklı çevreler Mustafa Kemal'in fikir dünyasını zenginleştirmiştir."],
  "milli-uyanis": ["Mondros Ateşkes Antlaşması sonrasında işgallere karşı halkın örgütlenmesi neyi gösterir?", ["Millî bilincin oluştuğunu", "Teslimiyetin arttığını", "Ekonominin düzeldiğini", "Savaşın bittiğini"], "Millî bilincin oluştuğunu", "İşgallere karşı örgütlenme millî uyanışın göstergesidir."],
  "milli-mucadele": ["Erzurum ve Sivas kongrelerinin ortak yönü hangisidir?", ["Millî Mücadele'nin örgütlenmesine katkı sağlamaları", "Saltanatı güçlendirmeleri", "İşgalleri desteklemeleri", "Ekonomik antlaşma olmaları"], "Millî Mücadele'nin örgütlenmesine katkı sağlamaları", "Kongreler bağımsızlık mücadelesinin planlanmasında önemlidir."],
  ataturkculuk: ["Atatürkçülükte halkın yönetime katılması hangi ilkeyle doğrudan ilgilidir?", ["Cumhuriyetçilik", "Devletçilik", "Laiklik", "İnkılapçılık"], "Cumhuriyetçilik", "Cumhuriyetçilik, egemenliğin millete ait olmasını savunur."],
  demokratiklesme: ["Çok partili hayata geçiş denemeleri hangi gelişmeyi amaçlamıştır?", ["Demokratik katılımı artırmayı", "Tek kişinin yönetimini güçlendirmeyi", "Seçimleri kaldırmayı", "Basını kapatmayı"], "Demokratik katılımı artırmayı", "Çok partili sistem, farklı görüşlerin siyasete katılmasını sağlar."],
  "dis-politika": ["Atatürk dönemi dış politikasında temel amaçlardan biri hangisidir?", ["Yurtta ve dünyada barışı korumak", "Sürekli savaş yapmak", "Komşularla ilişkileri kesmek", "Ekonomiyi yok saymak"], "Yurtta ve dünyada barışı korumak", "Atatürk dış politikası barışçı ve bağımsızlıkçı bir çizgi izlemiştir."],
  "ataturkun-olumu": ["Atatürk'ün ölümü sonrası Türk milletinin ortak duygusu hangisidir?", ["Derin üzüntü ve bağlılık", "İşgalleri destekleme", "Eğitimi bırakma", "Cumhuriyetten vazgeçme"], "Derin üzüntü ve bağlılık", "Atatürk'ün ölümü büyük bir yas ve bağlılık duygusu oluşturmuştur."],
};

const englishQuestions = {
  friendship: ["A: I can count on Mert. He never tells my secrets. B: He is really ----.", ["trustworthy", "selfish", "lazy", "rude"], "trustworthy", "Trustworthy means reliable and honest."],
  "teen-life": ["Which sentence describes a daily routine?", ["I usually get up at seven.", "I visited Paris last year.", "There was an earthquake.", "The cake is delicious."], "I usually get up at seven.", "Usually is used for routines."],
  "in-the-kitchen": ["Which tool do you use to cut vegetables?", ["knife", "plate", "glass", "fork"], "knife", "A knife is used for cutting food."],
  "on-the-phone": ["A: May I speak to Tom? B: ----. I will get him.", ["Hold on, please", "Never mind", "Enjoy it", "It is delicious"], "Hold on, please", "Hold on is used when asking someone to wait on the phone."],
  "the-internet": ["Which one is a safe internet rule?", ["Do not share your password.", "Tell strangers your address.", "Click every link.", "Ignore privacy settings."], "Do not share your password.", "Passwords should be kept private."],
  adventures: ["Which activity is adventurous?", ["rafting", "dusting", "cooking soup", "answering the phone"], "rafting", "Rafting is an outdoor adventure activity."],
  tourism: ["A tourist wants to see old buildings. Where should she go?", ["historic site", "shopping list", "keyboard", "recipe"], "historic site", "Historic sites include old buildings and monuments."],
  chores: ["Which one is a household chore?", ["taking out the garbage", "climbing a mountain", "booking a flight", "doing an experiment"], "taking out the garbage", "Taking out the garbage is a chore."],
  science: ["A scientist works in a ----.", ["laboratory", "bakery", "stadium", "museum shop"], "laboratory", "Scientists often do experiments in laboratories."],
  "natural-forces": ["Which one is a natural disaster?", ["earthquake", "friendship", "recipe", "invitation"], "earthquake", "An earthquake is a natural disaster."],
};

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

function cloneWithNumber(base, number, topicName) {
  const [questionText, options, correctAnswer, explanation] = base;
  return [
    `${questionText} (${topicName} - ${number})`,
    options,
    correctAnswer,
    explanation,
  ];
}

function questionForTopic(topic, number) {
  if (topic.subjectId === "turkce") return cloneWithNumber(turkceQuestions[topic.id][number % turkceQuestions[topic.id].length], number, topic.name);
  if (topic.subjectId === "matematik") return mathFactories[topic.id](number + 2);
  if (topic.subjectId === "fen") return cloneWithNumber(fenQuestions[topic.id], number, topic.name);
  if (topic.subjectId === "inkilap") return cloneWithNumber(historyQuestions[topic.id], number, topic.name);
  return cloneWithNumber(englishQuestions[topic.id], number, topic.name);
}

export function buildSupplementalQuestions(baseQuestions, minimumPerTopic = 20) {
  const counts = baseQuestions.reduce((map, question) => {
    map.set(question.topicId, (map.get(question.topicId) || 0) + 1);
    return map;
  }, new Map());

  const supplemental = [];
  topics.forEach((topic) => {
    const currentCount = counts.get(topic.id) || 0;
    const needed = Math.max(0, minimumPerTopic - currentCount);
    for (let index = 0; index < needed; index += 1) {
      const number = currentCount + index + 1;
      const [questionText, options, correctAnswer, explanation] = questionForTopic(topic, number);
      supplemental.push(makeQuestion({
        id: `supp-${topic.id}-${String(index + 1).padStart(2, "0")}`,
        lesson: lessonBySubject[topic.subjectId],
        topicId: topic.id,
        topic: topic.name,
        difficulty: difficultyForIndex((currentCount + index) % 100),
        questionText: `${topic.name} yeni nesil ${number}: ${questionText}`,
        options,
        correctAnswer,
        explanation,
      }));
    }
  });
  return supplemental;
}
