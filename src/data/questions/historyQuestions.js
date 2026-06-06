import { difficultyForIndex, makeQuestion } from "./helpers.js";

const topicPlan = [
  ["bir-kahraman-doguyor", "Bir Kahraman Doğuyor", 15],
  ["milli-uyanis", "Milli Uyanış", 15],
  ["milli-mucadele", "Milli Mücadele", 14],
  ["ataturkculuk", "Atatürkçülük", 14],
  ["demokratiklesme", "Demokratikleşme", 14],
  ["dis-politika", "Dış Politika", 14],
  ["ataturkun-olumu", "Atatürk'ün Ölümü", 14],
];

const banks = {
  "Bir Kahraman Doğuyor": [
    ["Mustafa Kemal'in fikir hayatının gelişmesinde hangi şehir önemli rol oynamıştır?", "Selanik", ["Kars", "Van", "Rize"], "Selanik çok uluslu yapısı ve canlı kültürel ortamıyla Mustafa Kemal'in fikir dünyasını etkilemiştir."],
    ["Mustafa Kemal'in askeri eğitim aldığı okullardan biri hangisidir?", "Manastır Askeri İdadisi", ["Galatasaray Lisesi", "Darülfünun Hukuk", "Robert Koleji"], "Mustafa Kemal Manastır Askeri İdadisinde öğrenim görmüştür."],
    ["Mustafa Kemal'in öğrenim hayatı için hangisi söylenebilir?", "Farklı şehirlerde askeri eğitim almıştır.", ["Sadece Selanik'te okumuştur.", "Askeri okulda okumamıştır.", "Eğitimini yarıda bırakmıştır."], "Mustafa Kemal Selanik, Manastır ve İstanbul gibi yerlerde askeri eğitim almıştır."],
    ["Mustafa Kemal'i etkileyen düşünürlerden biri hangisidir?", "Namık Kemal", ["Evliya Çelebi", "Mimar Sinan", "Katip Çelebi"], "Namık Kemal'in vatan ve hürriyet fikirleri Mustafa Kemal'i etkilemiştir."],
  ],
  "Milli Uyanış": [
    ["Mondros Ateşkes Antlaşması'nın Osmanlı açısından sonucu nedir?", "İşgallere zemin hazırlamıştır.", ["Kapitülasyonları kaldırmıştır.", "Tam bağımsızlık sağlamıştır.", "Sınırları genişletmiştir."], "Mondros'un bazı maddeleri İtilaf Devletlerine işgal imkanı vermiştir."],
    ["Kuvayımilliye'nin ortaya çıkma nedeni nedir?", "İşgallere karşı halkın direniş ihtiyacı", ["Düzenli ordunun çok güçlü olması", "Saltanatın isteği", "Savaşın bitmesi"], "İşgaller karşısında halk yerel direniş birlikleri kurmuştur."],
    ["Havza Genelgesi'nin amacı nedir?", "İşgallere karşı milli bilinci uyandırmak", ["Saltanatı güçlendirmek", "Ekonomiyi yönetmek", "Sınır çizmek"], "Havza Genelgesi halkı işgallere karşı bilinçli ve düzenli tepkiye çağırmıştır."],
    ["Amasya Genelgesi'nin en önemli vurgusu nedir?", "Milletin bağımsızlığını yine milletin azmi kurtaracaktır.", ["Manda kesin kabul edilmelidir.", "İşgaller desteklenmelidir.", "Meclis kapatılmalıdır."], "Amasya Genelgesi milli egemenlik ve bağımsızlık düşüncesini açıkça ortaya koymuştur."],
  ],
  "Milli Mücadele": [
    ["Erzurum Kongresi'nde hangi karar öne çıkmıştır?", "Milli sınırlar içinde vatan bir bütündür.", ["Manda kabul edilmiştir.", "İstanbul işgal edilmiştir.", "Saltanat kaldırılmıştır."], "Erzurum Kongresi vatanın bölünmezliğini vurgulamıştır."],
    ["Sivas Kongresi'nin önemi nedir?", "Milli cemiyetler tek çatı altında toplanmıştır.", ["TBMM kapatılmıştır.", "Lozan imzalanmıştır.", "Cumhuriyet ilan edilmiştir."], "Sivas Kongresiyle Anadolu ve Rumeli Müdafaa-i Hukuk Cemiyeti kurulmuştur."],
    ["TBMM'nin açılması hangi ilkeyle yakından ilgilidir?", "Milli egemenlik", ["Sömürgecilik", "Saltanatçılık", "Mandacılık"], "TBMM'nin açılması egemenliğin millete ait olduğunu gösterir."],
    ["Sakarya Meydan Muharebesi'nin sonucu nedir?", "Türk ordusunun savunmadan taarruza geçişinin yolu açılmıştır.", ["Milli Mücadele bitmiştir.", "TBMM kapanmıştır.", "Mondros imzalanmıştır."], "Sakarya Zaferi moral üstünlük sağlamış ve taarruz hazırlıklarını güçlendirmiştir."],
  ],
  Atatürkçülük: [
    ["Cumhuriyetçilik ilkesi neyi esas alır?", "Egemenliğin millete ait olmasını", ["Soy yönetimini", "Ayrıcalıklı sınıfları", "Manda yönetimini"], "Cumhuriyetçilikte yönetme yetkisi millete dayanır."],
    ["Laiklik ilkesi neyi ifade eder?", "Din ve devlet işlerinin ayrılmasını", ["Tek kişinin yönetimini", "Ekonominin dışa bağlanmasını", "Sınıf ayrıcalığını"], "Laiklik devlet düzeninin akla ve bilime dayanmasını, din özgürlüğünü korumayı amaçlar."],
    ["Halkçılık ilkesi için hangisi doğrudur?", "Kanun önünde eşitliği savunur.", ["Ayrıcalıklı sınıf ister.", "Saltanatı güçlendirir.", "Manda yönetimini destekler."], "Halkçılık toplumda ayrıcalıkların reddedilmesi ve eşitlik anlayışıdır."],
    ["İnkılapçılık ilkesi neyi vurgular?", "Çağın gereklerine göre yenilenmeyi", ["Eski kurumları aynen sürdürmeyi", "Dışa bağımlılığı", "Sınıf ayrımını"], "İnkılapçılık sürekli gelişme ve çağdaşlaşma anlayışıdır."],
  ],
  Demokratikleşme: [
    ["Çok partili hayata geçiş denemeleri neyi gösterir?", "Demokratik yönetimi geliştirme isteğini", ["Saltanatı geri getirmeyi", "Meclisi kapatmayı", "İşgalleri desteklemeyi"], "Farklı partilerin kurulması siyasi katılımı artırma amacını taşır."],
    ["Serbest Cumhuriyet Fırkası'nın kurulması hangi alanla ilgilidir?", "Siyasi hayat", ["Askeri teknoloji", "Tarım üretimi", "Dış borç"], "Parti kurulması siyasi hayat ve demokrasiyle ilgilidir."],
    ["Kadınlara siyasi haklar verilmesi hangi anlayışı güçlendirir?", "Eşit yurttaşlık", ["Ayrıcalık", "Sömürgecilik", "Mutlakiyet"], "Kadınların siyasi hak kazanması toplumda eşit katılımı güçlendirmiştir."],
    ["Demokrasi için seçimlerin önemi nedir?", "Halkın yönetime katılmasını sağlar.", ["Yönetimi tek kişiye verir.", "Meclisi gereksiz yapar.", "Hukuku ortadan kaldırır."], "Seçimler halk iradesinin yönetime yansımasını sağlar."],
  ],
  "Dış Politika": [
    ["Atatürk dönemi dış politikasının temel ilkelerinden biri nedir?", "Yurtta barış, dünyada barış", ["Sürekli savaş", "Yayılmacılık", "Manda yönetimi"], "Atatürk dış politikada barışçı ve bağımsızlıkçı bir çizgi izlemiştir."],
    ["Lozan Antlaşması'nın önemi nedir?", "Türkiye'nin bağımsızlığının uluslararası alanda tanınması", ["Mondros'u başlatması", "TBMM'yi kapatması", "Saltanatı güçlendirmesi"], "Lozan Türkiye'nin siyasi bağımsızlığını dünyaya kabul ettirmiştir."],
    ["Hatay meselesi hangi dış politika ilkesiyle ilişkilidir?", "Barışçı diplomasi", ["Sömürgecilik", "İşgali destekleme", "Mandacılık"], "Hatay sorunu büyük ölçüde diplomasiyle çözülmüştür."],
    ["Türkiye'nin Milletler Cemiyetine üye olması neyi gösterir?", "Uluslararası iş birliğine önem verdiğini", ["Yalnızlaşmayı seçtiğini", "Savaş istediğini", "Bağımsızlıktan vazgeçtiğini"], "Üyelik Türkiye'nin barışçı uluslararası ilişkilere katıldığını gösterir."],
  ],
  "Atatürk'ün Ölümü": [
    ["Atatürk ne zaman vefat etmiştir?", "10 Kasım 1938", ["29 Ekim 1923", "19 Mayıs 1919", "23 Nisan 1920"], "Atatürk 10 Kasım 1938'de Dolmabahçe Sarayı'nda vefat etmiştir."],
    ["Atatürk'ün vefatı dünyada nasıl karşılanmıştır?", "Birçok ülkede saygı ve üzüntüyle", ["Sadece Türkiye'de duyulmuştur.", "Hiç haber olmamıştır.", "Savaş başlatmıştır."], "Atatürk'ün liderliği dünya kamuoyunda da saygı görmüştür."],
    ["Atatürk'ün en büyük eserim dediği kurum/devlet hangisidir?", "Türkiye Cumhuriyeti", ["Osmanlı Devleti", "Milletler Cemiyeti", "Saltanat"], "Atatürk en büyük eserinin Türkiye Cumhuriyeti olduğunu belirtmiştir."],
    ["Atatürk'ün fikirlerinin günümüzde yaşaması neyle ilgilidir?", "İlke ve inkılaplarının benimsenmesiyle", ["Tarihin unutulmasıyla", "Bilimin reddiyle", "Demokrasinin yok sayılmasıyla"], "Atatürkçü düşünce çağdaşlaşma, akıl ve bilim temelinde yaşatılır."],
  ],
};

let globalIndex = 0;
export const historyQuestions = topicPlan.flatMap(([topicId, topic, count]) =>
  Array.from({ length: count }, (_, localIndex) => {
    const [stem, answer, wrongs, explanation] = banks[topic][localIndex % banks[topic].length];
    const serial = globalIndex++;
    return makeQuestion({
      id: `inkilap-${String(serial + 1).padStart(3, "0")}`,
      lesson: "İnkılap Tarihi",
      topicId,
      topic,
      difficulty: difficultyForIndex(serial),
      questionText: `${stem} (${topic} kazanım ${localIndex + 1})`,
      options: [answer, ...wrongs],
      correctAnswer: answer,
      explanation,
    });
  }),
);
