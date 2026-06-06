import { difficultyForIndex, makeQuestion } from "./helpers.js";

const topicPlan = [
  ["mevsimler-iklim", "Mevsimler ve İklim", 13],
  ["dna-genetik-kod", "DNA ve Genetik Kod", 13],
  ["basinc", "Basınç", 13],
  ["madde-endustri", "Madde ve Endüstri", 13],
  ["basit-makineler", "Basit Makineler", 12],
  ["enerji-donusumleri", "Enerji Dönüşümleri", 12],
  ["elektrik-yukleri", "Elektrik Yükleri", 12],
  ["elektrik-enerjisi", "Elektrik Enerjisi", 12],
];

const banks = {
  "Mevsimler ve İklim": [
    ["Dünya'nın eksen eğikliği olmasaydı hangi durum beklenirdi?", "Mevsimler belirgin şekilde oluşmazdı.", ["Gece gündüz tamamen yok olurdu.", "Ay Dünya'ya yaklaşırdı.", "Yer çekimi biterdi."], "Mevsimlerin temel nedeni eksen eğikliği ve Dünya'nın Güneş çevresindeki dolanımıdır."],
    ["Kuzey Yarım Küre'de yaz yaşanırken Güney Yarım Küre'de hangi mevsim yaşanır?", "Kış", ["Yaz", "İlkbahar", "Sonbahar"], "Yarım küreler Güneş ışınlarını farklı açılarla aldığı için zıt mevsimler yaşar."],
    ["İklim ile hava olayı arasındaki temel fark nedir?", "İklim uzun yılların ortalamasıdır.", ["İklim günlük değişir.", "Hava olayı hiç değişmez.", "İklim sadece rüzgardır."], "İklim uzun süreli ortalama, hava olayı kısa süreli atmosfer durumudur."],
    ["Güneş ışınlarının dik açıyla gelmesi neyi artırır?", "Birim yüzeye düşen enerji miktarını", ["Gölge boyunu", "Gece süresini", "Ay tutulmasını"], "Işınlar dik geldikçe enerji daha dar alana yayıldığı için ısınma artar."],
  ],
  "DNA ve Genetik Kod": [
    ["DNA'nın yapı birimi nedir?", "Nükleotit", ["Gen", "Kromozom", "Organ", "Doku"], "DNA nükleotit adı verilen yapı birimlerinden oluşur."],
    ["Gen nedir?", "DNA'nın kalıtsal özellik taşıyan bölümü", ["Hücrenin enerji merkezi", "Kan hücresi", "Sindirim enzimi"], "Genler belirli kalıtsal özelliklerin ortaya çıkmasında görevli DNA bölümleridir."],
    ["DNA'da adenin hangi bazla eşleşir?", "Timin", ["Guanin", "Sitozin", "Urasil"], "DNA'da adenin timinle, guanin sitozinle eşleşir."],
    ["Mutasyon için hangisi doğrudur?", "DNA diziliminde değişikliktir.", ["Her zaman yararlıdır.", "Sadece kaslarda olur.", "Kalıtımla ilgisizdir."], "Mutasyon DNA'nın yapısında veya diziliminde meydana gelen değişikliktir."],
  ],
  Basınç: [
    ["Katı basıncı hangi durumda artar?", "Ağırlık artıp temas alanı azalırsa", ["Temas alanı artarsa", "Ağırlık azalırsa", "Sıcaklık sabit kalırsa"], "Katılarda basınç ağırlıkla doğru, temas alanıyla ters orantılıdır."],
    ["Sıvı basıncı nelere bağlıdır?", "Derinlik ve sıvının yoğunluğuna", ["Kabın şekline", "Sıvının rengine", "Kabın genişliğine"], "Sıvı basıncı derinlik ve yoğunluk arttıkça artar."],
    ["Açık hava basıncını ölçen araç hangisidir?", "Barometre", ["Dinamometre", "Termometre", "Ampermetre"], "Barometre atmosfer basıncını ölçmek için kullanılır."],
    ["Denizde derine inildikçe basınç nasıl değişir?", "Artar", ["Azalır", "Değişmez", "Sıfır olur"], "Sıvı derinliği arttıkça üzerindeki sıvı miktarı artar ve basınç yükselir."],
  ],
  "Madde ve Endüstri": [
    ["pH değeri 7'den küçük olan maddeler nasıl sınıflandırılır?", "Asit", ["Baz", "Tuz", "Metal"], "Asitlerin pH değeri 7'den küçüktür."],
    ["Bazlar için hangisi doğrudur?", "pH değeri 7'den büyüktür.", ["Mavi turnusolu kırmızı yapar.", "Her zaman zararsızdır.", "Sadece katıdır."], "Bazlar pH ölçeğinde 7'den büyük değerlere sahiptir."],
    ["Kimyasal tepkimede hangisi korunur?", "Toplam kütle", ["Renk", "Sıcaklık", "Koku"], "Kütlenin korunumu yasasına göre tepkime öncesi ve sonrası toplam kütle aynıdır."],
    ["Periyodik tabloda elementler neye göre sıralanır?", "Atom numarasına", ["Kütle rengine", "Yoğunluğa", "Erime süresine"], "Modern periyodik tabloda elementler atom numaralarına göre dizilir."],
  ],
  "Basit Makineler": [
    ["Basit makinelerin temel amacı nedir?", "İş kolaylığı sağlamak", ["Enerjiyi yok etmek", "Kütleyi artırmak", "Sürtünmeyi her zaman sıfırlamak"], "Basit makineler kuvvetin yönünü veya büyüklüğünü değiştirerek iş kolaylığı sağlar."],
    ["Sabit makara için hangisi doğrudur?", "Kuvvetin yönünü değiştirir.", ["Kuvvetten kesin kazanç sağlar.", "Yolu kısaltır.", "Enerji üretir."], "Sabit makara kuvvetin yönünü değiştirir, ideal durumda kuvvet kazancı sağlamaz."],
    ["Eğik düzlemde yol uzadıkça uygulanan kuvvet genellikle ne olur?", "Azalır", ["Artar", "Sıfır olur", "Değişmez"], "Eğik düzlem yolu uzatarak daha küçük kuvvetle iş yapmayı sağlar."],
    ["Kaldıraçta destek, yük ve kuvvet neyi belirler?", "Kuvvet kazancını", ["Maddenin cinsini", "Elektrik yükünü", "Sıcaklığı"], "Kaldıraçta noktaların konumu kuvvet kazancını etkiler."],
  ],
  "Enerji Dönüşümleri": [
    ["Fotosentezde hangi enerji dönüşümü gerçekleşir?", "Işık enerjisi kimyasal enerjiye dönüşür.", ["Isı elektriğe dönüşür.", "Ses ışığa dönüşür.", "Kimyasal enerji yok olur."], "Bitkiler ışık enerjisini besinlerde kimyasal enerji olarak depolar."],
    ["Enerji için hangisi doğrudur?", "Yoktan var edilemez, yok edilemez.", ["Tamamen yok olur.", "Sadece canlılarda bulunur.", "Sadece ısıdır."], "Enerjinin korunumu ilkesine göre enerji dönüşür ama yok olmaz."],
    ["Solunumda besinlerdeki enerji neye dönüşür?", "Canlının kullanabileceği enerjiye", ["Sadece ışığa", "Sadece sese", "Kütleye"], "Solunumda besinlerin kimyasal enerjisi kullanılabilir enerjiye dönüşür."],
    ["Sürtünme kuvveti mekanik enerjinin bir kısmını genellikle neye dönüştürür?", "Isı enerjisine", ["Nükleer enerjiye", "Işık hızına", "Kütleye"], "Sürtünme mekanik enerjinin bir bölümünü ısıya dönüştürür."],
  ],
  "Elektrik Yükleri": [
    ["Aynı cins elektrik yükleri birbirine nasıl etki eder?", "İter", ["Çeker", "Etkilemez", "Yok eder"], "Aynı cins yükler birbirini iter, zıt cins yükler birbirini çeker."],
    ["Nötr bir cisim için hangisi doğrudur?", "Pozitif ve negatif yük sayısı eşittir.", ["Hiç atom içermez.", "Sadece pozitif yüklüdür.", "Elektron yoktur."], "Nötr cisimlerde toplam pozitif ve negatif yük dengededir."],
    ["Elektriklenme sürtünme ile gerçekleşirse ne olur?", "Elektron alışverişi olabilir.", ["Protonlar çekirdekten çıkar.", "Kütle yok olur.", "Atomlar görünmez olur."], "Sürtünmeyle elektriklenmede elektron alışverişi gerçekleşebilir."],
    ["Topraklama ne işe yarar?", "Fazla yükün toprağa geçmesini sağlar.", ["Cismi ısıtır.", "Kütleyi artırır.", "Işığı durdurur."], "Topraklama yük dengesini sağlamak için fazla yükün aktarılmasını sağlar."],
  ],
  "Elektrik Enerjisi": [
    ["Elektrik devresinde akımın geçmesi için ne gerekir?", "Kapalı devre", ["Açık anahtar", "Kopuk kablo", "Ampulsüz pil"], "Akımın oluşması için devrenin kapalı olması gerekir."],
    ["Ampul parlaklığı hangi durumda artabilir?", "Devredeki akım artarsa", ["Devre koparsa", "Pil çıkarılırsa", "Anahtar açılırsa"], "Ampulden geçen akım arttığında parlaklık artabilir."],
    ["Seri bağlı ampullerden biri patlarsa ne olur?", "Devre açılır ve diğerleri sönebilir.", ["Diğerleri daha parlak yanar.", "Pil çoğalır.", "Akım sonsuz olur."], "Seri devrede akım tek yol izlediği için kopma tüm devreyi etkiler."],
    ["Elektrik enerjisini ısı enerjisine dönüştüren araca örnek hangisidir?", "Ütü", ["Pusula", "Makas", "Cetvel"], "Ütü elektrik enerjisini ısı enerjisine dönüştürür."],
  ],
};

let globalIndex = 0;
export const scienceQuestions = topicPlan.flatMap(([topicId, topic, count]) =>
  Array.from({ length: count }, (_, localIndex) => {
    const item = banks[topic][localIndex % banks[topic].length];
    const [stem, answer, wrongs, explanation] = item;
    const serial = globalIndex++;
    return makeQuestion({
      id: `fen-${String(serial + 1).padStart(3, "0")}`,
      lesson: "Fen Bilimleri",
      topicId,
      topic,
      difficulty: difficultyForIndex(serial),
      questionText: `${stem} (${topic} - ${localIndex + 1})`,
      options: [answer, ...wrongs],
      correctAnswer: answer,
      explanation,
    });
  }),
);
