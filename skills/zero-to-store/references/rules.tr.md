# PROJE KICKOFF — KURALLAR VE ALTYAPI

> İLK İŞİN, başka her şeyden önce: bu kuralların tamamını docs/RULES.md
> dosyasına yazmak, ona referans veren KISA bir CLAUDE.md (indeks, ≤400
> satır), boş TODO.md ve Proje Merkezi'ni (hub/) kurmak (bkz. Bölüm 17.0 ve 16 —
> sıralama ve dosya yapısı orada kesin olarak tanımlıdır). Ardından Bölüm
> 17.8–17.9'daki başlangıç görüşmesini yap (en fazla tek kısa tur, gerisi en
> iyi pratik varsayılanlarla) ve proje iskeletini kararlara göre kur. Baştan
> sona benim dilimde konuş (Bölüm 17.10).
> Sonraki her session: önce CLAUDE.md, PLAN.md ve TODO.md'yi oku,
> `node hub/server.mjs --status` çalıştır; biten fazları, sıradaki fazı,
> bekleyen işleri ve benden beklenenleri (Proje Merkezi linkiyle)
> hatırlat, sonra işe başla.
>
> REFERANS BİÇİMİ: Bu dokümanda ve ondan türeyen tüm dosyalarda (CLAUDE.md,
> faz dosyaları, docs/) kural referansı her zaman "Bölüm N.M" biçimindedir:
> N = bölüm numarası, M = o bölümdeki madde (ör. Bölüm 17.3.1 = 17. bölüm,
> madde 3.1). Bölüm numarası olmadan "madde X" yazılmaz.

---

## 1. Teknoloji Yığını

- **Sabit ve seçilen:** mobil yığın, Firebase Analytics + Crashlytics ve
  admin panel yığını SABİTTİR. Backend, web varlığı, hosting, admin panel,
  gelir modeli, diller ve tasarım yaklaşımı başlangıçta KARARA BAĞLANIR
  (Bölüm 17.8): birkaçı sorulur, gerisi en iyi pratik varsayılanı alır ve
  hepsi onay turunda gösterilir.
- **Bir kural bu ürüne uymuyorsa:** kullanıcının kendi sözü SABİT bir seçimin
  önündedir (başka state management, analitik istememek, e-posta ile giriş).
  Claude bedelini tek cümleyle söyler, isteğe uyar ve bunu gerekçesiyle
  istisna olarak `docs/DECISIONS.md`'ye yazar. Güvenlik (Bölüm 20), store
  politikası, izin (Bölüm 14.11), testler (Bölüm 19) ve store hesabı
  kontrolü (Bölüm 12.8) için istisna yoktur. Claude iş azaltmak için kendi
  başına asla istisna yapmaz.
- **Mobil:** Flutter (Dart). State management: Riverpod. Routing: go_router.
  Flutter sürümü `apps/mobile/.fvmrc` dosyasında sabittir; CI onu okur ve
  release'ler aynı sürümle derlenir.
- **Sürümler:** modern, ama kararlı. Kickoff'ta her araç ve paket en yeni
  KARARLI sürümünü alır: Node'un aktif LTS hattı, Flutter'ın stable kanalı,
  paketlerin `latest` sürümü. Beta, sürüm adayı (RC) ya da desteği bitmiş
  bir hat asla kullanılmaz.
  - `node scripts/check-versions.mjs --write` resmi kaynakları okur ve
    sürümleri bu bilgisayar ve CI için tek yerde sabitler: `.nvmrc`,
    `package.json` içindeki `packageManager`, `apps/mobile/.fvmrc`. Sürüm
    asla ezberden yazılmaz. Paketleri lock dosyaları sabitler.
  - Birbirine uyum, en yüksek numaradan önemlidir. Bir paket en yeni ana
    sürümü henüz desteklemiyorsa ya da o ana sürüm 30 günden gençse, hepsinin
    desteklediği en yeni sürüm kullanılır ve nedeni `docs/DECISIONS.md`'ye
    yazılır. Kanıtı yeşil build ve geçen tüm testlerdir.
  - Terk edilmiş paket (bir yıldır sürüm yok, açık bozukluklar var)
    seçilmez. Yeni kodda kullanımdan kalkmış API kullanılmaz.
- **Backend:** başlangıçta seçilir. Önerilen varsayılan: Supabase (Auth,
  Postgres DB, Edge Functions, Realtime), Supabase Cloud ya da kullanıcının
  kendi sunucusunda self-hosted Supabase; RLS (Row Level Security) baştan
  kurgulanır. Alternatifler: Firebase (Auth, Firestore, Cloud Functions),
  backend yok (veri cihazda kalır) ya da kullanıcının kendi API'si. Bu
  doküman Supabase'e göre yazılmıştır; her seçimde neyin değiştiği Bölüm
  13.11'dedir.
- **Storage:** Dosya/medya depolama gerekiyorsa Cloudflare R2 kullanılır
  (S3 uyumlu API; egress ücretsiz). Supabase Storage yalnızca çok küçük ve
  basit ihtiyaçlar için değerlendirilir; seçim gerekçesiyle onay turunda
  listelenir.
- **Realtime (socket):** Gerçek zamanlı ihtiyaçlar için Supabase Realtime
  kullanılır; ayrı bir socket sunucusu veya üçüncü parti servis
  (Socket.IO, Pusher, Ably vb.) eklenmez.
- **Firebase:** projenin HER ZAMAN parçasıdır: Analytics ve Crashlytics
  (KESİN, Bölüm 14), push için FCM, gerektiğinde Remote Config ve isteğe
  bağlı Hosting. Backend verisi yalnızca seçilen backend Firebase ise
  Firebase'e yazılır. (Firebase CLI ve FlutterFire CLI kullanılır.)
- **Admin Panel:** React + Vite + TypeScript + Tailwind CSS + shadcn/ui;
  proje panel içeriyorsa (Bölüm 7.1).
- **Web:** başlangıçta seçilen hosting'e deploy edilir: Hostinger
  paylaşımlı hosting (yalnızca statik/PHP; Node çalışmaz), Firebase
  Hosting, Cloudflare Pages ya da kullanıcının kendi sunucusu. Deep link
  dosyaları (`.well-known/assetlinks.json`, `apple-app-site-association`)
  buraya konur. Web sitesi olmasa da yasal sayfalar yayınlanır (Bölüm 6.5).
- **Repo:** TEK GitHub private reposu (monorepo), her uygulamanın AYRI
  sürümü, CHANGELOG'u, tag'i ve CI'ı vardır: `apps/mobile` (Flutter),
  `apps/panel` (React), `apps/web` (landing/site), ortak backend klasörü
  (`supabase/`; Firebase backend'de `firebase/`), `packages/`, `hub/`,
  `docs/`. Yalnızca başlangıçta seçilen uygulamalar bulunur. Yapı, sürümleme ve tag kuralları Bölüm
  15'tedir. Bu dokümanda geçen mobil yollar (`lib/`, `android/`, `ios/`,
  `fastlane/`, `integration_test/`, `tool/`, `pubspec.yaml`) `apps/mobile/`
  köküne, panel ve web yolları kendi `apps/<app>/` köküne göredir.
  Gizli değerler uygulamaya ya da web paketine asla girmez. Derlemeye giren
  her şeyi herkes okuyabilir, `--dart-define` değerleri dahil; bu yüzden o
  yolla yalnızca herkese açık değerler (URL'ler, publishable key'ler, açık
  SDK anahtarları) geçer. Gerçek gizli değerler sunucuda, GitHub Actions
  Secrets'ta ya da gitignore'lu bir `.env`'dedir ve Claude onları görmeden
  taşır (Bölüm 16.8). Release'in store kimlik dosyaları için
  Bölüm 12.5 geçerlidir.

## 2. Mimari Kuralları (KESİN)

1. Tüm kod SOLID prensiplerine ve Clean Architecture'a uygun yazılır
   (presentation / domain / data katmanları, feature-first klasör yapısı).
   Bu kural hem Flutter hem React (panel) tarafı için geçerlidir.
2. Hiçbir dosya 300 satırı geçemez. Geçmesi zorunluysa işin sonunda bana
   gerekçesiyle MUTLAKA bildirilir.
3. Ortak yapı taşları küçüktür ve kalıtımla değil birleştirilerek kullanılır:
   extend edilecek `Base…` sınıfları yoktur. Yeni bir Flutter uygulaması
   skill'in `assets/app/` klasöründen başlar (`install.mjs`, `flutter
   create`'ten hemen sonra bir kez): bu bölümün her kuralını gösteren,
   testleriyle birlikte çalışan bir örnek özellik. Yeni özellikler onun
   biçimini kopyalar; ilk gerçek özellik çalışınca örnek kaldırılır. İçeriği:
   - `Result` (`Ok` / `Err`) ve sealed `Failure` modeli: repository'ler ve
     use case'ler bunları döner, exception'lar data katmanında durur.
   - Uygulamanın dışındaki her şey için arayüzler (depolama, analitik, hata
     raporu, saat, id); testler bunların yerine sahtesini koyar.
   - Yükleniyor, boş, hata ve içerik için `AsyncView`; tema token'ları;
     yeniden deneme politikası; zorunlu güncellemenin sürüm karşılaştırması.
   - React tarafında aynı biçim TypeScript ile: bir `Result` tipi, tek bir
     `ApiClient` arayüzü, `presentation/` içinde sorgu hook'ları.
4. UI component'leri projeye özel ortak component kütüphanesi olarak yazılır
   (AppButton, AppTextField, AppCard vb.) ve tekrar kullanılabilir olur.
   Ekranlarda ham Material/HTML widget yerine bu component'ler kullanılır.
5. Çoklu dil (i18n) mimarisi BAŞTAN kurulur:
   - Flutter'da `flutter_localizations` + ARB dosyaları kullanılır
     (`lib/l10n/app_en.arb`, `app_tr.arb` ...). Uygulamanın desteklediği
     her dil için ARB dosyası bulunur.
   - Hiçbir kullanıcıya görünen metin koda HARDCODE edilmez; tüm metinler
     locale dosyalarından gelir. Onboarding, splash, hata mesajları,
     buton yazıları, paywall metinleri dahildir.
   - Yeni bir özellik eklendiğinde metinleri desteklenen TÜM dillere aynı
     anda eklenir; tek dilde bırakılmaz.
   - Admin panel de aynı prensiple (react-i18next veya eşdeğeri) çok dilli
     altyapıya sahip kurulur; panel dili en az İngilizce içerir.
   - Cihaz dili desteklenmiyorsa varsayılan dil İngilizce'dir (tek ülke için
     yapılan uygulamada o ülkenin dili). Dil yapısı CLAUDE.md'ye işlenir.
   - Sağdan sola yazılan bir dil (Arapça, İbranice, Farsça, Urduca)
     destekleniyorsa yerleşimler yöne duyarlı değerler kullanır
     (start/end, `EdgeInsetsDirectional`), yön belirten ikonlar aynalanır
     ve her ekran RTL'de kontrol edilir.
6. Bağımlılıklar içe doğrudur; Flutter (`lib/`) ve React (`src/`) için aynıdır:
   - `features/<x>/domain/`: entity'ler, repository arayüzleri, use
     case'ler. Yalnızca düz dil: Flutter ya da React yok, dışarıyla konuşan
     paket yok, diğer katmanlardan hiçbir şey yok.
   - `features/<x>/data/`: domain arayüzlerini uygular; JSON'u, Supabase'i
     ve benzerini bilir. `presentation/`'ı asla import etmez.
   - `features/<x>/presentation/`: ekranlar ve controller'lar. Domain'i
     kullanır, `data/`'yı asla.
   - `features/<x>/<x>_providers.dart` (ya da `index.ts`): domain ile
     data'yı birleştiren tek dosya. Başka bir özellik yalnızca bu dosyayı ya
     da domain'i kullanır, içini asla.
   - `core/`: herkesin ortak kodu, hiçbir özelliği bilmez. `app/`: başlangıç
     ve router; özellikleri bilir, onu kimse bilmez.
7. Bu kuralları iyi niyet değil bir script denetler:
   `node scripts/check-architecture.mjs` yasak import'ları, 300 satırı aşan
   dosyaları, arayüz koduna yazılmış metin ve renkleri bulur. CI ve
   `release.sh` onu çalıştırır, bulgu varsa durur. İstisna,
   `scripts/architecture-exceptions.json` içinde gerekçe ister, her
   çalıştırmada yazdırılır ve kullanıcıya bildirilir. Kod geçsin diye script
   asla gevşetilmez.
8. SOLID uygulamada: sınıf başına tek değişme nedeni; use case başına tek
   public metot; arayüz, uygulamanın dışına dokunulan ya da ikinci bir
   sürümün gerçek olduğu yerde olur, her sınıf için değil; yalnızca çağrı
   ileten use case yazılmaz. Sade kod kalıptan iyidir.

## 3. Tasarım Kuralları (KESİN)

1. Bir tasarım varsa — kullanıcının kendi dosyaları ya da linkleri veya
   Claude Design'da onaylanan canvas (Bölüm 3.6) — birebir ona uyulur.
2. Claude doğrudan kodda tasarlıyorsa (Bölüm 3.5, b yaklaşımı): modern,
   animasyonlu, tema sistemine (renk/typography token'ları) dayalı ve
   Bölüm 3.7–3.11'i karşılayan kaliteli bir tasarım yapılır.
3. Tasarımda onboarding yoksa: uygulamanın ana özelliklerini anlatan,
   animasyonlu, temaya uygun bir onboarding eklenir (ilk açılışta bir kez
   gösterilir, tekrar gösterilmez).
4. Splash ekranı: modern, animasyonlu, temaya uygun olur ve version name
   bilgisini gösterir (package_info_plus).
5. Tasarım yaklaşımı başlangıçta netleşir (varsayılan (a), sorulmaz, Bölüm
   17.8) ve `docs/DECISIONS.md`'ye yazılır:
   - (a) Claude Design — ÖNERİLEN: uygulamanın tamamı, tek satır arayüz
     kodu yazılmadan önce tasarlanır ve onaylanır (Bölüm 3.6).
   - (b) Claude doğrudan kodda tasarlar (Bölüm 3.7–3.11); kullanıcı
     çalışan uygulamayı inceler.
   - (c) Kullanıcının kendi tasarımı (Figma, görseller, link) birebir
     uygulanır.
6. Claude Design akışı (a yaklaşımı). Claude Design, Claude'un içinde
   "Design" ve "Design System" artifact türleri olarak yaşar; Claude Code
   bunları Artifact aracıyla oluşturur (eski bağımsız claude.ai/design
   sitesi kapanıyor; kullanıcı asla oraya yönlendirilmez):
   - Brief: `docs/design/BRIEF.md`, skill'in `DESIGN_BRIEF.template.md`
     şablonundan yazılır — ürün, hedef kitle, marka, rakiplerin görsel
     dili, eksiksiz ekran envanteri ve akışlar, Bölüm 3.7–3.11'deki kalite
     çıtası ve politika sınırları. Tasarımın tek kaynağıdır.
   - Önce tasarım sistemi: marka token'larını (açık ve koyu renkler, yazı
     ölçeği, boşluk, köşe yarıçapı, gölge, hareket süreleri ve eğrileri) ve
     temel component'leri içeren bir "Design System" artifact'i.
     Kullanıcının ya da kurumunun varsayılan tasarım sistemi varsa o
     kullanılır.
   - Tek canvas'tan önce üç yön (Bölüm 3.12), sonra seçilen yönde tek bir
     "Design" canvas'ı: envanterdeki her ekran, her durumuyla, telefon
     artboard'ları (390×844) olarak, akış başına gruplanmış; ana yolculuk
     (onboarding → paywall → ilk değer) için prototip bağlantılarıyla.
     Projede olan diğer parçaların kendi artboard'ları olur: ana ekranlar için
     tablet (834×1194), admin panel (1440×900), web sitesi (1440 ve 390
     genişlik). Artboard'u olmayan ekran kodda doğaçlama yapılmaz.
   - Onay kapısı: kullanıcı linkleri Claude'da inceler ve yorum bırakır;
     Claude yorumları kullanıcı onaylayana kadar uygular. Arayüz fazları
     ancak onaydan sonra başlar; backend, altyapı, CI/CD, release ve store
     kurulum fazları bu sırada ilerler (Bölüm 17.7). Artifact linkleri ve
     onay tarihi `docs/design/DESIGN.md`'ye yazılır. "Soru sorulmasın"
     seçildiyse (Bölüm 17.7) tasarım başlangıçta yapılır ve onay turunda
     onaylanır; böylece sonra hiçbir şey kullanıcıyı beklemez.
   - Aktarım: onaylanan token'lar tek tema kaynağı olur (Flutter tema
     token'ları, panel ve web'in Tailwind ayarı) ve her ekran kendi
     artboard'una birebir uyacak şekilde kodlanır. Store görselleri
     (Bölüm 11.3) ve landing page aynı token'ları kullanır.
   - Kullanılamıyorsa (Claude Code bir claude.ai hesabıyla giriş yapmamış
     ya da Team/Enterprise sahibi Artifacts ve Design systems'i
     açmamışsa): kullanıcıya nasıl açacağı anlatılır; olmazsa aynı brief
     Claude uygulamasında çalıştırılır ve kullanıcı artifact linkini
     paylaşır, o da olmazsa proje (b) yaklaşımına geçer.
7. Tasarım kalite çıtası (her yaklaşımda; tam kontrol listesi brief'tedir):
   - Özgün: marka ve hedef kitleden doğan, adı konmuş bir görsel konsept;
     şablon ya da hazır kit görüntüsü yok; özel illüstrasyon ve ikon
     stili; kendinden emin tipografi.
   - Zengin hareket: her etkileşimli öğede mikro etkileşimler, anlamlı
     ekran geçişleri, animasyonlu onboarding ve başarı anları (Lottie ya
     da Rive), iskelet yükleyiciler. Süreleri ve eğrileri hareket
     token'ları belirler. Hareket akıcı kalır (düşük seviye Android'de
     60 fps, Bölüm 4.5) ve sistemin "hareketi azalt" ayarına sakin bir
     alternatifle uyar.
   - Eksiksiz: her ekran her durumuyla (yükleniyor, boş, hata, çevrimdışı,
     başarılı), açık ve koyu temada, desteklenen en uzun dilde ve varsa
     RTL'de, küçük ve büyük telefonlarda, destekleniyorsa tabletlerde;
     ayrıca sistem ekranları (splash, zorunlu güncelleme, bağlantı yok),
     izin ön ekranları ve ayarlar (dil, yasal linkler, satın alımları geri
     yükle, hesabı sil).
8. Onboarding zengin ve dönüşüm odaklıdır:
   - Özellik listesi yerine ana değeri iş başında gösteren 3–6 animasyonlu
     adım; ilerleme göstergesi ve akışı bozmadığı yerde atla seçeneği.
   - Cevapları deneyimi gerçekten değiştiren (ve sonra kullanılan)
     kişiselleştirme soruları; paywall'dan önce bağlılık oluşturur.
   - Sistem izin pencerelerinden önce, faydayı anlatan izin ön ekranları
     (bildirim, ATT, kamera…), değer anında gösterilir (Bölüm 8.3, 9.2).
   - Abonelik varsa onboarding paywall ile biter (Bölüm 3.9). Her adım
     Bölüm 14.4'teki onboarding event'lerini atar; adım adım kayıp
     ölçülebilir.
9. Paywall ve premium — store politikalarına uygun ve dönüştürmek için
   tasarlanmış (Apple 3.1.1–3.1.2, Google Play Ödemeler ve Abonelik
   politikaları):
   - Faturalanacak tutar ve dönem en belirgin fiyat öğesidir; haftalık ya
     da aylık karşılıklar ikincildir. Ücretsiz deneme; süresini,
     sonrasında ne olacağını (otomatik yenileme, fiyat, tarih) ve nasıl
     iptal edileceğini satın almadan önce açıkça yazar.
   - Satın alımları geri yükle ile Kullanım Koşulları (EULA) ve Gizlilik
     Politikası linkleri paywall'dadır. Fiyatlar store'dan gelir,
     yerelleştirilmiştir, asla koda gömülmez.
   - Yasak: gizlenen ya da geciktirilen kapatma butonu, sahte geri sayım
     ya da kıtlık, ucuz seçenekleri gizleyen önceden seçili seçenekler,
     koşulları yanında yazmadan ücretli olacak bir şey için "ücretsiz"
     demek, utandırarak vazgeçirme (confirmshaming) ve ana bir işi
     paywall ile bölmek.
   - Bu kurallar içinde dönüşüm: ikonlu somut faydalar, açıkça işaretli
     önerilen plan (ör. tasarrufuyla yıllık), deneme varsa deneme zaman
     çizelgesi, tek ana çağrı butonu, yalnızca gerçekse sosyal kanıt.
   - Giriş noktaları: onboarding sonu, premium özelliklere dokunuşlar ve
     ayarlar. Premium ekranı planı, yenileme tarihini, geri yüklemeyi ve
     aboneliği store'da yönetme linkini gösterir. Paywall varyantları
     RevenueCat offering'leri ve deneyleriyle yürür (Bölüm 14.10).
10. Tasarımda reklamlar (yalnızca gelir modelinde reklam varsa):
   - Yerleşim planındaki (Bölüm 8.5) her reklam alanı tasarımda çizilir;
     yerleşim reklamlarıyla birlikte incelenir: içerik ya da kontrollerle
     çakışma yok, dokunma hedeflerinden güvenli mesafe, native
     reklamlarda "Reklam" etiketi.
   - Onboarding, paywall, satın alma, ayarlar, hesap silme ve izin
     ekranlarında reklam yok. Geçiş reklamları yalnızca doğal molalarda,
     frekans sınırıyla — asla açılışta ya da çıkışta, asla alakasız bir
     kontrole dokunulduktan hemen sonra değil. Ödüllü reklamlar her zaman
     isteğe bağlıdır ve ödülü önce söyler.
   - Premium tüm reklamları kaldırır (Bölüm 8.7); "Reklamları kaldır"
     premium faydası olarak gösterilir.
11. Tasarımla bağlılık (retention): ana ekran her zaman bir sonraki faydalı
   adımı gösterir, boş durumlar ilk değer anına götürür, ürüne uyduğu
   yerde ilerleme, seri (streak) ya da başarımlar kullanılır, başarı anları
   kutlanır (Bölüm 8.10'daki puan isteği de buraya yakışır) ve içerik
   kişiselleştirilir. Bağlılık D1/D7/D30 kohortlarıyla ölçülür (Bölüm
   14.10).
12. Özgünlüğün bir yöntemi vardır, "özgün ol" demek yetmez:
   - Kaynak: görünüm başka uygulamalardan değil ürünün kendi dünyasından
     çıkar: nesneleri, malzemeleri, mekânları, sesleri, kullanıcılarının
     kelimeleri. Brief bu kaynağı tek cümleyle yazar.
   - Üç yön: ana ekran; tipografi, renk, biçim, yerleşim ve hareketten en az
     üçünde ayrışan üç yönde çizilir. Claude bunları puanlar (kitleye uygun,
     logosuz tanınıyor, okunaklı, 60 fps ile yapılabilir), en iyisiyle devam
     eder ve onay turunda üçünü de gösterir; kullanıcı ek bir soru olmadan
     başkasını seçebilir.
   - Tek imza: akılda kalan tek bir öğe (bir biçim, bir geçiş, ilerlemeyi
     gösterme şekli) ikonda, onboarding'de, ana ekranda ve store
     görsellerinde görünür. Geri kalan her şey onun etrafında sakin kalır.
   - Brief'te gerekçesi yoksa yasak, çünkü üretilmiş her uygulama böyle
     görünüyor: mordan maviye geçişler, cam kartlar, parlayan lekeler, krem
     kâğıt + serif + kiremit rengi, ikon yerine emoji, her başlığın üstünde
     renkli daire içinde ikon, eşit yuvarlak kart ızgarası, varsayılan
     Material rengi, stok 3D insanlar.
   - Sınama: mağazadaki ilk beş rakibin yanında, adlar kapalıyken uygulama
     yine tanınıyor. Tanınmıyorsa yön değişir.
13. Yapılan ekran tasarımla karşılaştırılır; "tasarıma uygun" varsayılmaz,
   denetlenir:
   - Her ekran durumunun bir `designTest`'i vardır (`test/design/`,
     başlangıç kodundan gelir). Her dilde; telefonda, küçük telefonda,
     tablette, koyu temada ve %200 yazıyla çalışır; taşma, zayıf kontrast,
     küçük ya da etiketsiz dokunma hedefi varsa kırılır.
   - `flutter test test/design --update-goldens` görüntüleri
     `build/design/` içine yazar. Claude her birini artboard'unun yanında
     açar ve her farkı listeler: boşluk, yazı, renk, eksik durum, kesilen
     metin. Farklar düzeltilir ya da `docs/design/REVIEW.md` içinde tarihiyle
     açıklanır. Arayüz fazı bundan önce bitmiş sayılmaz.
   - Hareket fotoğrafta görünmez: ana yolculuk simülatörde de izlenir, bir
     kez "hareketi azalt" açıkken.
   - Panel ve web sitesi: aynısı Playwright ekran görüntüleriyle; 390, 768
     ve 1440 pikselde, açık ve koyu temada.
14. Stok değil, kendi görselleri:
   - Uygulama ikonu: imzadan SVG olarak çizilir, 48 pikselde ve gri tonda
     denenir; Android katmanları (ön plan, arka plan, tek renk) ve iOS'un
     koyu ve renklendirilmiş sürümleri vardır. Boyutları
     `flutter_launcher_icons`, splash'i `flutter_native_splash` üretir.
   - İllüstrasyon ve ikonlar: sabit kuralları olan tek stil (çizgi
     kalınlığı, köşeler, iki üç token rengi); SVG olarak çizilir
     (`flutter_svg`) ya da stil gerektiriyorsa kullanıcıda olan bir görsel
     aracıyla üretilir.
   - Hareket: önce Flutter'da yazılır (implicit animasyonlar,
     `CustomPainter`, ortak geçişler). Rive ya da Lottie yalnızca bu uygulama
     için yapılmış bir dosyayla; indirilen animasyon sıradandır ve lisans
     getirir.
   - `docs/design/ASSETS.md` her font, görsel ve sesi kaynağı ve lisansıyla
     listeler. Lisansı net olmayan hiçbir şey yayına çıkmaz.

## 4. Mobil Davranış Kuralları (KESİN)

1. Android back tuşu her ekran için düşünülür (PopScope ile):
   - Onboarding/splash'ta geri dönüş engellenir.
   - Form ekranlarında kaydedilmemiş değişiklik uyarısı verilir.
   - Ana ekranda "çıkmak için tekrar bas" davranışı uygulanır.
2. Her ekranda loading, empty state ve error state tasarlanır.
3. Offline davranışı düşünülür:
   - İnternet yokken uygulama ASLA çökmez; bağlantı durumu izlenir
     (connectivity_plus) ve anlamlı bir "bağlantı yok" durumu gösterilir
     (tam ekran veya banner, temaya uygun) + "tekrar dene" aksiyonu sunulur.
   - Bağlantı geri geldiğinde bekleyen ekranlar otomatik yenilenir.
   - Ağ hataları kullanıcıya teknik mesajla değil, anlaşılır ve çevrilmiş
     metinlerle gösterilir. (Store review'da test edilen bir senaryodur.)
   - Başarısız bir istek hatasını saniyeler içinde gösterir. Otomatik yeniden
     denemeler az, kısa ve bilinçli ayarlıdır: Riverpod 3 varsayılan olarak
     hata veren bir provider'ı yaklaşık 38 saniye boyunca tekrar dener ve bu
     sürede hep "yükleniyor" gösterir.
4. Force update (zorunlu güncelleme) mekanizması KURULUR:
   - Supabase'de `app_config` tablosunda `min_supported_version` (ve
     isteğe bağlı `latest_version`, `update_message`) tutulur.
   - Uygulama her açılışta kendi sürümünü bu değerle karşılaştırır:
     * Sürüm < min_supported_version → kapatılamayan, temaya uygun bir
       "Güncelleme Gerekli" ekranı gösterilir; tek aksiyon ilgili store'a
       yönlendiren butondur. Back tuşu ile geçilemez.
     * Sürüm < latest_version → bir kez gösterilen, kapatılabilir bir
       "Yeni sürüm mevcut" önerisi gösterilir (soft update).
   - Bu değerler admin panelin "Uygulama Ayarları" bölümünden yönetilir;
     yeni sürüm yayınlandığında panelden güncellenebilir.
   - Config kontrolü açılışta başarısız olursa (ağ yok vb.) kullanıcı
     ENGELLENMEZ; uygulama normal açılır, kontrol sonraki açılışa kalır.
   - Yapı (tablo, alanlar, akış) CLAUDE.md'ye işlenir.
5. Mobil performans kuralları:
   - Ağdan gelen görseller cached_network_image ile cache'lenir; liste
     görselleri boyutlandırılarak yüklenir.
   - Uzun listeler MUTLAKA lazy oluşturulur (ListView.builder /
     SliverList); tüm liste tek seferde build edilmez.
   - Gereksiz rebuild engellenir: const constructor'lar, Riverpod'da
     select/ince taneli provider kullanımı, ağır widget'ların izole
     edilmesi.
   - Animasyonlar 60fps hedefler; jank oluşturan animasyon düzeltilmeden
     bırakılmaz. Ağır işler (parse, resim işleme) isolate/compute'a alınır.
   - Uygulama açılış süresi gözetilir: splash'ta bloklayan senkron iş
     yapılmaz; başlatma işleri paralel/ertelenmiş çalışır.
   - BELLEK düz kalır. Görseller gösterildikleri boyutta çözülür
     (`cacheWidth`, `memCacheWidth`, `ResizeImage`): 12 megapiksellik bir
     fotoğraf aksi hâlde yaklaşık 48 MB tutar. Her cache'in sınırı vardır,
     liste yalnızca ekrana yakın sayfaları tutar, dosyalar bütün olarak
     yüklenmek yerine akıtılır (stream); ekranın oluşturduğu her şey
     (controller, subscription, timer, player) ekranla birlikte bırakılır.
   - Umulmaz, denetlenir: bir ekran bellekte bir şey bırakırsa başlangıç
     uygulamasının widget testleri düşer (`test/flutter_test_config.dart`);
     `scripts/check-performance.mjs` tam boy görselleri, tek seferde kurulan
     listeleri, unutulan timer'ları ve döngüdeki istekleri bulur; CI ve
     `release.sh` durur.
   - İlk yayından önce uygulama bir kez profile modunda ucuz bir Android
     telefonda (ya da en küçük emulator'de) ölçülür: açılış 2 sn'nin altında,
     kaydırırken 16 ms'yi aşan kare yok ve en ağır ekran 10 kez açılıp
     kapandıktan sonra bellek eski düzeyine döner. Sayılar docs/TESTING.md'ye
     yazılır; sonraki sürümler onlarla karşılaştırılır.
   - Aynısı sunucular ve araçlar için de geçerlidir: bütün dosya yerine
     stream, sınırlı kuyruk ve cache, tek ortak bağlantı havuzu, ilki
     yetiyorsa ikinci bir servis yok.
6. Geliştirilen HER özellik hem Android emulator hem iOS simulator üzerinde
   KESİNLİKLE test edilir; yalnızca normal yol değil, test matrisindeki edge
   ve negatif durumlar da (Bölüm 19). Özellik iki platformda da çalışır durumda
   doğrulanmadan "bitti" sayılmaz; platforma özel farklar (izinler, safe
   area, back davranışı, Apple/Google giriş akışları) her iki tarafta da
   kontrol edilir. Test edilemeyen bir durum varsa (ör. gerçek cihaz
   gerektiren özellik) bana bildirilir.
7. Erişilebilirlik "bitti"nin parçasıdır: metin %200'e kadar kırpılmadan ve
   üst üste binmeden büyür; yalnızca ikon olan kontrollerin ve anlamlı
   görsellerin semantik etiketi vardır; metin kontrastı en az 4.5:1'dir;
   dokunma hedefleri en az 48 dp / 44 pt'dir; sistemin "hareketi azalt"
   ayarına uyulur; ana akışlar bir kez TalkBack ve VoiceOver ile kontrol
   edilir. App Store Connect'teki erişilebilirlik beyanları bu kontrollere
   göre dürüstçe cevaplanır.
8. Platform gereksinimleri güncel tutulur. API seviyeleri, SDK sürümleri,
   boyutlar ve son tarihler `docs/STORE_FACTS.md`'dedir (tarihli, resmî
   linklerle); her production yayınından önce yeniden kontrol edilir ve
   eksik, ret yedikten sonra değil, yayından önce giderilir. Uygulama iki
   sistemin artık zorunlu tuttuklarına göre yapılır: kenardan kenara ekran,
   predictive back, 16 KB bellek sayfaları, iOS scene yaşam döngüsü ve
   yatayda, 600 dp ve daha geniş ekranlarda da (tablet, katlanır telefon)
   çalışan yerleşimler; Android orada yön ve boyut kilitlerini yok sayar.

## 5. Kimlik Doğrulama Kuralları (KESİN)

1. Giriş SADECE Google ve Apple ile yapılır (Supabase Auth üzerinden).
2. E-posta/şifre girişi varsayılan olarak eklenmez: e-posta giriş formu,
   "şifremi unuttum" vb. akışlar hiçbir ekranda yer almaz. İstisna, onsuz
   çalışamayan üründür ve yalnızca fikir ya da kullanıcı bunu söylüyorsa
   geçerlidir: kullanıcılarının zaten e-posta hesabı olan mevcut bir API ya
   da şirket hesaplı bir iş uygulaması. O zaman e-postayla tek kullanımlık
   kod, şifreden önce gelir; şifre varsa sızmış şifre kontrolü, deneme
   sınırı, kayıtlı ve kayıtsız adrese aynı cevap ve özel SMTP gerekir.
   Hepsi test matrisine satır olarak girer.
3. iOS'ta Sign in with Apple zorunludur (App Store kuralı: üçüncü taraf
   giriş varsa Apple girişi de sunulmalıdır). Her iki platformda da
   Google + Apple birlikte sunulur.
4. Admin panel girişi bundan ayrıdır: Supabase Auth + rol kontrolü ile
   korunur. Varsayılan, bir yönetici e-posta listesiyle sınırlı Google
   girişidir.
5. Uygulama İÇİNDEN hesap silme akışı ZORUNLUDUR (Apple ve Google
   politikası: hesap oluşturma varsa uygulama içinden silme de sunulmalı):
   - Ayarlar ekranında açıkça erişilebilir bir "Hesabı Sil" seçeneği
     bulunur; onay adımı (geri alınamaz uyarısı) içerir.
   - Silme işlemi Supabase'de GERÇEKTEN uygulanır: auth kaydı ve
     kullanıcıya ait veriler silinir/anonimleştirilir, R2'deki dosyaları
     temizlenir, device token'ları kaldırılır. İşlem service role ile
     Edge Function üzerinden yapılır (istemci service role GÖREMEZ).
   - Sign in with Apple kullanılıyorsa kullanıcının Apple token'ları silme
     işleminin parçası olarak Apple'ın REST API'si ile iptal edilir (Apple
     zorunluluğu).
   - Aktif aboneliği olan kullanıcıya, silmeden önce aboneliğini store
     üzerinden iptal etmesi gerektiği bilgisi gösterilir.
   - Web'deki hesap silme sayfası da bu akışı tarif eder (store
     zorunluluğu). Akış CLAUDE.md'ye işlenir.
6. Auth akışları (ilk giriş, oturum yenileme, çıkış, hesap silme) ve
   provider ayar bilgileri CLAUDE.md'ye işlenir.
7. Uygulamanın hesaba hiç ihtiyacı olup olmadığına başlangıçta karar
   verilir (Bölüm 17.8, varsayılan olarak sormadan). Ana özellikler hesapsız çalışıyorsa kullanıcı
   giriş yapmadan başlar (misafir modu) ve girişe yalnızca hesaba bağlı bir
   özelliği (senkronizasyon, birden çok cihazda premium, sosyal özellikler)
   ilk kullandığında davet edilir: Apple 5.1.1(v), önemli hesap
   özellikleri olmadan girişi zorunlu tutan uygulamaları reddeder. Backend
   yoksa hesap da yoktur.

## 6. Web Varlığı Kuralları (KESİN)

1. Mobil uygulamanın yanında ne istendiği, fikir zaten cevaplamıyorsa,
   başlangıçta sorulan birkaç sorudan biridir (Bölüm 17.8):
   - Sadece landing page (özellikler, ekran görüntüleri, store linkleri,
     iletişim)
   - Tam web sitesi (uygulamanın web versiyonu / çok sayfalı site)
   - İkisi birden
   - Hiçbiri: web sitesi yok, yalnızca store'ların istediği yasal sayfalar
     (Bölüm 6.5)
   Cevap yoksa Bölüm 17.8'deki varsayılan geçerlidir; ondan büyük hiçbir
   şey planlanmaz ve yapılmaz.
2. Landing page: statik (HTML/CSS/JS veya React static build), modern,
   animasyonlu, temaya uygun yapılır ve başlangıçta seçilen hosting'e
   deploy edilir (Bölüm 1).
   Gizlilik politikası, KVKK/Privacy, hesap silme sayfası ve deep link
   dosyaları da burada barındırılır.
3. Tam web sitesi istenirse kapsamı ve teknolojisi, ayrı bir turda değil,
   tek onay turundaki planın parçası olarak sunulur (Bölüm 17.8).
4. Verilen karar CLAUDE.md'ye işlenir.
5. Web sitesi olmasa da zorunlu sayfalar bulunur: store'lar gizlilik
   politikası URL'si, destek URL'si (App Store), hesap silme sayfası
   (Google Play, hesap varsa) ve abonelik varsa Kullanım Koşulları (EULA;
   Apple'ın standart EULA'sına link verilebilir) ister. Kullanıcı web
   sitesi istemiyorsa `apps/web` yalnızca-yasal modda kurulur — her
   uygulama dilinde gizlilik, koşullar, destek ve hesap silme sayfaları,
   deep link kullanılıyorsa deep link dosyaları — ve ücretsiz bir
   hosting'e deploy edilir (varsayılan: projenin Firebase projesinde
   Firebase Hosting). Bu modda landing ya da SEO sorusu sorulmaz; Bölüm
   10'un yalnızca temelleri uygulanır (HTTPS, mobil uyum, sayfa başına
   başlık ve açıklama).

## 7. Admin Panel Kuralları (KESİN)

1. Admin panele başlangıçta karar verilir (Bölüm 17.8).
   Uygulamanın yönetilecek kullanıcısı, verisi ya da içeriği olan bir
   backend'i varsa önerilir ve varsayılandır; backend yoksa panel de
   yoktur. Kullanıcı istemezse yönetim backend konsolundan (Supabase
   Studio, Firebase konsolu) ve Firebase Remote Config / Messaging
   üzerinden yapılır, karar `docs/DECISIONS.md`'ye yazılır. Teknoloji:
   React + Vite + TypeScript + Tailwind + shadcn/ui. Tablolar için
   TanStack Table, grafikler için Recharts, backend için backend'in JS
   SDK'sı.
2. Panel de Bölüm 2'deki mimari kurallara tabidir (SOLID, Clean Arch,
   300 satır limiti, base yapılar, ortak component'ler).
3. Deploy hedefi başlangıçta, web hosting'iyle birlikte netleşir
   (Bölüm 17.8):
   - Hostinger: statik build + SPA routing için `.htaccess` rewrite.
   - Firebase Hosting: ücretsiz; kullanıcının tercihi yoksa varsayılan.
   - Cloudflare Pages ya da kullanıcının kendi sunucusu (ör. Coolify): aynı
     tag tetiklemeli düzende bir `deploy-<app>-<hedef>.yml` (Bölüm 12.6).
   Karar verilmeden panel deploy planı yapılmaz.
4. Panel eksiksiz olur — uygulama TAMAMEN panelden yönetilebilir olmalıdır:
   - Dashboard: temel metrikler ve özet istatistikler
   - Tüm veri tablolarının CRUD yönetimi (listeleme, arama, filtreleme,
     sıralama, sayfalama, ekleme, düzenleme, silme)
   - Kullanıcı yönetimi: listeleme, detay, engelleme/aktifleştirme, rol atama
   - İçerik/medya yönetimi (projenin storage tercihi üzerinden —
     varsayılan Cloudflare R2; bkz. Bölüm 1 ve 13.8)
   - Push bildirim gönderimi (Bölüm 9'daki altyapıyla; tekil/toplu,
     hedef ekran seçimi, dil bazlı metin, zamanlama)
   - Uygulama ayarları (uzaktan yönetilebilir config değerleri)
   - Loglar / son aktiviteler görünümü
5. Panel girişi backend'in auth'u ile yapılır (Supabase Auth; diğer
   backend'ler için Bölüm 13.11); admin yetkisi RLS + rol tablosuyla
   korunur. Panele mobil kullanıcılar asla erişemez.
6. Uygulamaya yeni bir özellik eklendiğinde panel tarafındaki yönetim
   ekranı da eklenir; bu senkron kuralı CLAUDE.md'de kalıcı olarak durur.

## 8. Store Politikaları ve Gelir Modeli Kuralları (KESİN)

1. Mobil uygulama Apple App Review Guidelines ve Google Play Policy'ye
   TAM UYUMLU planlanır ve kodlanır. Her özellik planlanırken policy
   kontrolü yapılır; riskli bir durum varsa kodlamadan önce bana bildirilir.
2. Gelir modelinde reklam varsa (Bölüm 8.11) reklamlar AdMob ile yönetilir
   ve AdMob politikalarına kesinlikle uyulur (yanlışlıkla tıklamaya zorlama
   yok, kapatma butonunu gizleme yok, politika dışı yerleşim yok).
3. Reklam izin/consent akışları ZORUNLUDUR ve baştan kurulur:
   - iOS — ATT (App Tracking Transparency): reklam kimliğine erişim öncesi
     ATT izni istenir; `NSUserTrackingUsageDescription` metni Info.plist'e
     eklenir ve Apple kurallarına uygun, dürüst yazılır. `SKAdNetworkItems`
     tanımları (AdMob'un güncel listesi) Info.plist'e eklenir. ATT izni
     REDDEDİLSE bile uygulama tam çalışır; sadece kişiselleştirilmemiş
     reklam gösterilir.
   - GDPR/UK — Google UMP SDK: Avrupa/Birleşik Krallık kullanıcılarına ilk
     açılışta consent formu gösterilir; reklamlar consent alınmadan
     YÜKLENMEZ. AdMob panelindeki GDPR mesajını Claude kendisi
     yapılandırır (Chrome MCP, Bölüm 16.7); yapamazsa İhtiyaç Merkezi
     kaydıyla bana hatırlatılır. Consent durumuna göre kişiselleştirilmiş /
     kişiselleştirilmemiş reklam ayrımı otomatik yönetilir.
   - Bu akışların sırası doğru kurgulanır: UMP consent → ATT izni →
     reklam SDK başlatma. Akış CLAUDE.md'ye işlenir.
4. Uygulama adı ve Bundle ID / paket adı ASO analizinden SONRA belirlenir,
   hiçbir uygulama oluşturulmadan önce bana sunulur ve onayım alınır. Claude kendi
   başına ad veya id belirleyip ilerlemez.
   - Ad: ASO araştırması (Bölüm 11.1) sonunda "Marka – ana kelime"
     yapısında (≤30 karakter) en az 3 aday önerilir. Her adayın
     gerekçesi (kelime değeri, akılda kalıcılık, telaffuz, hedef dillerde
     olumsuz anlam taşımaması) yazılır.
   - Benzersizlik kontrolü ZORUNLUDUR. Her aday marka adı, hedeflenen
     her ülke için iki mağazada aranır:
     App Store'da iTunes Search API ile
     (`https://itunes.apple.com/search?term=<ad>&entity=software&country=<ülke>`),
     Google Play'de mağaza aramasıyla
     (`https://play.google.com/store/search?q=<ad>&c=apps`).
     Aynı adlı veya karıştırılabilecek kadar benzer bir uygulama varsa
     aday elenir. App Store'da uygulama adı benzersiz olmak zorundadır.
   - Marka çakışması için her hedef pazarın marka sicilinde (ör.
     TÜRKPATENT, EUIPO, USPTO) hızlı arama yapılır ve risk bana bildirilir.
   - Paket adı: `com.<alanadı-veya-şirket>.<marka>` biçimindedir; yalnızca
     küçük harf, rakam ve nokta içerir. iOS ve Android'de AYNIDIR.
     Anahtar kelimeyle doldurulmaz, marka adını taşır. Store adı ve
     metinleri sonradan değişebilir (ASO iterasyonu), paket adı ise
     ASLA değişemez; bu yüzden markayla birebir tutarlı seçilir.
     Şirket kısmı kullanıcının sahip olduğu alan adıyla uyumludur.
   - Paket adının boşta olduğu kontrol edilir:
     `https://play.google.com/store/apps/details?id=<paket>` yayında bir
     uygulama göstermemelidir. Kesin kontrol, Play Console'da uygulama ve
     Apple Developer'da Identifier oluşturulurken yapılır.
   - Onaylanan ad ERKENDEN rezerve edilir: App Store Connect'te uygulama
     kaydı ve Play Console'da uygulama doğru hesapta (Bölüm 12.8)
     oluşturulur — kurulum paketinin parçası olarak (Bölüm 16.7) Claude
     tarafından Chrome MCP ile.
   - Store'a bir kez gittikten sonra paket adı DEĞİŞTİRİLEMEZ. Onaylanan
     ad ve id `docs/ASO.md`'ye yazılır ve CLAUDE.md'den referanslanır.
5. Reklam varsa reklam stratejisi geliri politika sınırları içinde
   (Bölüm 3.10) MAKSİMİZE edecek şekilde planlanır. Uygun olan her format
   değerlendirilir: banner, interstitial (geçiş), rewarded
   (ödüllü), rewarded interstitial, native ve app open ad. Hangi ekranda
   hangi formatın kullanılacağı bir "reklam yerleşim planı" olarak sunulur
   ve onayım alınır. Frekans sınırları (ör. app open için cooldown)
   policy'ye uygun ayarlanır.
6. Uygulama içi satın almalar ve abonelikler RevenueCat üzerinden yönetilir
   (App Store + Play Store tek merkezden). Paywall store kurallarına uygun
   olur (fiyat, süre, iptal bilgisi açıkça yazar; kuralların tamamı Bölüm
   3.9'dadır).
7. Premium/abone kullanıcılara reklam GÖSTERİLMEZ; reklam katmanı
   RevenueCat entitlement kontrolüne bağlı çalışır.
8. Reklam ve satın alma yapısı (ad unit id yönetimi, entitlement isimleri,
   ürün id'leri) CLAUDE.md'ye işlenir. Geliştirme sırasında SADECE AdMob
   test id'leri kullanılır; gerçek id'ler release build'e config üzerinden
   girer.
9. Store gizlilik beyanları ZORUNLUDUR ve kullanılan SDK'lara göre doğru
   hazırlanır:
   - Apple App Privacy ("nutrition label") beyanı: AdMob, Analytics,
     Crashlytics, RevenueCat ve Supabase Auth'un topladığı veri türleri
     eksiksiz ve DOĞRU işaretlenecek şekilde bir beyan listesi hazırlanır
     ve bana sunulur.
   - iOS Privacy Manifest (`PrivacyInfo.xcprivacy`): projede bulunur;
     kullanılan required reason API'ları ve veri türleri tanımlanır.
     SDK'ların kendi manifest'leri güncel sürümlerle gelir; build sırasında
     manifest uyarısı varsa çözülmeden release alınmaz.
   - Google Play Data Safety formu: aynı SDK listesine göre doldurulacak
     cevap seti hazırlanıp bana sunulur.
   - Yeni bir SDK eklendiğinde bu beyanların güncellenmesi gerektiği
     kuralı CLAUDE.md'de durur; beyanlar CLAUDE.md'ye işlenir.
   - Yanlış/eksik beyan ret nedenidir; "veri toplanmıyor" beyanı ancak
     gerçekten öyleyse yapılır.
10. In-app review (uygulama içi puanlama) kurulur:
   - Google Play In-App Review API ve Apple SKStoreReviewController
     (in_app_review paketi) kullanılır; kullanıcı store'a atılmadan
     uygulama içinde puan verebilir.
   - DOĞRU ANDA istenir: kullanıcı bir başarı/değer anı yaşadıktan sonra
     (görev tamamlama, ilk başarılı kullanım vb.). ASLA reklam sonrası,
     hata sonrası veya ilk açılışta istenmez.
   - Policy'ye uyulur: puan karşılığı ödül verilmez, "5 yıldız ver"
     yönlendirmesi yapılmaz, sistem diyaloğu öncesi filtreleme
     ("beğendin mi?" ile olumsuzları eleme) Apple kurallarına aykırı
     olduğundan yapılmaz.
   - İsteme sıklığı sınırlanır (OS zaten kota koyar); hangi olaydan sonra
     istendiği CLAUDE.md'ye işlenir.
11. Gelir modeli başlangıçta seçilir (Bölüm 17.8): reklamlı ücretsiz,
   freemium (abonelik + ücretsiz kullanıcıya reklam), yalnızca abonelik,
   tek seferlik satın alma, ücretli uygulama ya da hiçbiri. Yalnızca
   seçilen parçalar kurulur: reklam yoksa AdMob, ATT izni ve reklam
   yerleşim planı yoktur; satın alma yoksa RevenueCat ve paywall yoktur.
   Gizlilik beyanları gerçekte kullanılana göre yapılır (Bölüm 8.9).
12. Hedef kitle: varsayılan, çocuklara yönelik olmayan genel kitledir; hukuki
   sonucu olduğu için onay turunda açıkça yazılır. Fikir çocuklara işaret
   ediyorsa başlangıçta sorulur. Kitlede çocuk varsa Google Play Aile
   politikası (yalnızca Aile sertifikalı reklam SDK'ları,
   kişiselleştirilmiş reklam yok) ve Apple'ın Çocuklar kategorisinde 1.3
   kuralı (üçüncü taraf reklam yok, analitik yalnızca Apple'ın izin
   verdiği sınırlarda, link ve satın almalardan önce ebeveyn kapısı),
   herhangi bir SDK eklenmeden önce planı belirler; Bölüm 14'teki analitik
   kurulumu bu sınırlara uyarlanır ve ödünleşim `docs/DECISIONS.md`'ye
   yazılır.
13. Yapay zekâ özellikleri (yalnızca uygulamada varsa):
   - Model yalnızca backend'den çağrılır; anahtarı uygulamaya asla girmez.
     Kullanıcı başına sınır, uyarılı bir günlük maliyet tavanı ve özelliği
     sürüm çıkmadan kapatan bir anahtar bulunur.
   - Kişisel veri üçüncü taraf bir modele gitmeden önce uygulama neyin kime
     gönderildiğini söyler ve açık izin alır (Apple 5.1.2(i)); reddedilince
     uygulamanın gerisi çalışır. Gizlilik politikası ve store beyanları
     sağlayıcının adını yazar.
   - İnsanlara bir yapay zekâyla konuştukları ya da onun çıktısına
     baktıkları söylenir (AB Yapay Zekâ Yasası, madde 50) ve cevabı uygulama
     içinden bildirebilirler (Google Play). Çıktı güvenlik filtresinden
     geçer.
   - Model çıktısı güvenilmeyen girdidir: şemaya göre doğrulanır, asla
     çalıştırılmaz ve kendi başına veri ya da yetki değiştiremez.
14. Kullanıcı içeriği (gönderi, yorum, profil, sohbet, başkalarının gördüğü
   yapay zekâ görselleri): filtreleme, zamanında yanıtlanan bildirme,
   kullanıcı engelleme ve yayınlanmış bir iletişim adresi (Apple 1.2); ilk
   gönderiden önce kabul edilen koşullar ve sürekli moderasyon (Google
   Play). Admin panele moderasyon kuyruğu eklenir. Bunların hepsi olmadan
   özellik yayınlanmaz.
15. Gizlilik dışındaki store formları: Claude bunları kodun gerçekten
   yaptığına göre doldurur, kullanıcı beyanları kurulum paketinde (Bölüm
   16.7) bir kez onaylar:
   - Yaş derecelendirmesi (Apple) ve içerik derecelendirmesi (Play), AB
     trader durumu, Play "Uygulama içeriği" formları (reklam, giriş
     bilgileri, hedef kitle, sağlık, finansal özellikler, izinler) ve
     erişilebilirlik etiketleri. Güncel liste ve son tarihler:
     `docs/STORE_FACTS.md`.
   - Çalışan bir inceleme erişimi: yalnızca Google/Apple girişi varken
     inceleme ekibine bir test hesabı ya da sunucuda doğrulanan, süresi
     dolan bir inceleme kodu verilir. İnceleme notlarında anlatılır;
     belgelenmemiş özellik yasaktır (Apple 2.1(a), 2.5.19).
   - Yasanın yaş kontrolü istediği yerde uygulama doğum tarihi formu yerine
     store'ların kendi yaş sinyallerini kullanır (Declared Age Range, Play
     Age Signals).

## 9. Push Bildirim Kuralları (KESİN)

1. Push bildirimler FCM üzerinden kurulur ve KESİNLİKLE doğru çalışır;
   kurulum her iki platformda da (Android + iOS/APNs) uçtan uca test edilir:
   uygulama ön planda, arka planda ve tamamen kapalıyken bildirim alma
   senaryolarının üçü de doğrulanır.
2. Bildirim izni doğru zamanda istenir:
   - Android 13+ için POST_NOTIFICATIONS runtime izni, iOS için sistem izni
     kullanılır.
   - İzin İLK AÇILIŞTA sorulmaz; kullanıcı uygulamadan değer gördükten
     sonra, iznin faydasını anlatan kısa bir ön ekran (pre-permission
     prompt) ile istenir. Bu yaklaşım opt-in oranını artırır.
   - İzin reddedilirse uygulama normal çalışır; ayarlardan tekrar açma
     yolu gösterilir, kullanıcı asla zorlanmaz.
3. FCM token yönetimi: token alınır, yenilenmesi dinlenir ve Supabase'de
   kullanıcı ile eşlenmiş şekilde saklanır (`device_tokens` tablosu:
   user_id, token, platform, updated_at). Çıkış yapan kullanıcının
   token'ı pasifleştirilir; geçersiz token'lar temizlenir.
4. Bildirime tıklanınca İLGİLİ EKRANA yönlendirme ZORUNLUDUR:
   - Her bildirim payload'ında bir yönlendirme verisi taşınır
     (ör. `route` + `id` alanları) ve go_router deep link altyapısıyla
     ilgili ekran açılır.
   - Üç durumda da doğru çalışır: uygulama açıkken, arka plandayken ve
     kapalıyken (initial message kontrolü). Bu üç senaryo ayrı ayrı
     test edilmeden bildirim işi "bitti" sayılmaz.
   - Hedef ekran auth gerektiriyorsa akış bozulmaz: giriş sonrası
     hedeflenen ekrana devam edilir.
5. Bildirim stratejisi RETENTION'I ARTIRACAK şekilde planlanır:
   - Uygulamanın özelliklerine göre bir bildirim planı hazırlanır ve bana
     sunulur: işlemsel bildirimler (mesaj geldi, sipariş güncellendi),
     yeniden etkinleştirme (win-back: X gündür girmeyen kullanıcı),
     kişiselleştirilmiş hatırlatmalar ve değer odaklı içerik bildirimleri.
   - Sıklık sınırı konur (spam yapılmaz); bildirim yorgunluğu izin
     iptaline yol açar. Sessiz saatler ve kullanıcının saat dilimi
     gözetilir.
   - Bildirim metinleri desteklenen TÜM dillerde hazırlanır (i18n kuralı
     bildirimler için de geçerlidir).
6. Admin panelden bildirim gönderimi bu altyapıyı kullanır: tekil/toplu
   gönderim, hedef ekran (route) seçimi, dil bazlı metin girişi ve
   zamanlama desteklenir. Gönderim Edge Function üzerinden yapılır (FCM
   HTTP v1); service account istemciye asla sızmaz.
7. Bildirim yapısı (payload şeması, route listesi, device_tokens tablosu,
   gönderim akışı) CLAUDE.md'ye işlenir.

## 10. SEO Kuralları — Web (KESİN)

1. Web sitesi ve landing page SEO kurallarına TAM UYUMLU yapılır. Bu kesin
   bir kuraldır; içerik, kodlama ve tasarım buna göre şekillenir.
2. Render: landing ve içerik sayfaları STATİK HTML olarak üretilir (elle
   yazılmış HTML, SSG veya prerender). İçeriği yalnızca tarayıcıda
   JavaScript ile çizen bir SPA landing YASAKTIR; bütün metin, başlık ve
   linkler ilk HTML yanıtında bulunur.
3. Teknik SEO:
   - Her sayfada benzersiz `<title>` (≤60 karakter, ana kelime başta) ve
     meta description (≤155 karakter, eyleme çağıran) bulunur.
   - Tek `h1` ve doğru başlık hiyerarşisi, semantik HTML (header, main,
     nav, footer, article), anlamlı `alt` metinleri, açıklayıcı görsel
     dosya adları kullanılır.
   - Tek kanonik adres: HTTPS zorunludur. www/www'suz ve sondaki `/`
     tek biçime 301 ile yönlendirilir (`.htaccess`), her sayfada
     `canonical` bulunur.
   - `sitemap.xml` tüm sayfaları ve dil sürümlerini `lastmod` ile içerir.
     `robots.txt` sitemap satırını içerir; CSS/JS engellenmez.
   - Admin panel ve staging ASLA indekslenmez: `noindex`
     (`X-Robots-Tag` başlığı + meta) ve robots `Disallow` uygulanır.
   - Özel 404 sayfası gerçek 404 durum koduyla döner (soft 404 yok).
     URL'ler temiz ve küçük harflidir; iç linkleme planlıdır.
4. İçerikler anahtar kelime odaklı yazılır. Sayfa içerikleri hazırlanmadan
   önce hedef anahtar kelimeler belirlenip bana sunulur: dil bazında
   kelime → sayfa eşlemesi, arama niyeti ve gerekçesiyle. Kelimeler ASO
   kelimeleriyle tutarlıdır (Bölüm 11.1). Arama hacmi uydurulmaz; tahmin
   olduğu belirtilir.
5. Mobil uyumluluk (responsive) zorunludur; mobile-first tasarlanır.
6. Çok dil: her dil ayrı URL'de yaşar (`/tr/`, `/en/`). Her sayfa
   `hreflang` alternatiflerini + `x-default`'u ve doğru `<html lang>`'ı
   içerir. IP'ye veya tarayıcı diline göre otomatik yönlendirme yapılmaz,
   görünür bir dil seçici bulunur. Metinler çeviri değil yerelleştirmedir:
   her dilin kendi anahtar kelimeleriyle yazılır.
7. Performans (Core Web Vitals, mobil, 75. persentil):
   - Hedefler: LCP ≤ 2,5 sn · INP ≤ 200 ms · CLS ≤ 0,1. Lighthouse mobil
     skoru Performance, Accessibility, Best Practices ve SEO'da ≥ 90.
   - Görseller WebP/AVIF formatında ve `width`/`height` belirtilerek
     kullanılır. LCP görseli `fetchpriority="high"` alır ve lazy
     yüklenmez; diğer görseller `loading="lazy"` ile yüklenir.
   - Fontlar `font-display: swap` ve preload ile yüklenir. Kritik olmayan
     JS ertelenir. gzip/brotli sıkıştırma ve cache başlıkları
     `.htaccess`'te tanımlıdır.
   - Her web deploy'unda Lighthouse ölçülür ve sonuç docs/SEO.md'ye
     yazılır; hedefin altındaki skor düzeltilmeden iş bitmiş sayılmaz.
8. Structured data (JSON-LD): Organization, WebSite,
   MobileApplication/SoftwareApplication (ad, işletim sistemi, kategori,
   fiyat, store linkleri) ve BreadcrumbList kullanılır. `aggregateRating`
   yalnızca gerçek ve doğrulanabilir puanla eklenir. Google FAQ/HowTo
   zengin sonuçlarını büyük ölçüde kısıtladığı için beklenti bunlara
   dayandırılmaz. Şema Rich Results Test ile doğrulanır.
9. Paylaşım ve marka: Open Graph (her dil için 1200×630 görsel) ve
   `twitter:card=summary_large_image` eklenir. Favicon seti, web
   manifest ve `theme-color` bulunur.
10. Uygulamaya köprü: iOS Smart App Banner
   (`<meta name="apple-itunes-app" content="app-id=…">`) ve resmî, dile
   uygun App Store / Google Play rozetleri kullanılır. Rozet linkleri
   kampanya parametresi taşır (Apple `pt`/`ct`, Play `referrer` + UTM).
   Deep link dosyaları doğru content-type ile sunulur (Bölüm 6.2).
11. Search Console + Bing Webmaster Tools kurulur: alan adı doğrulanır
   (tercihen DNS TXT) ve sitemap gönderilir. Doğrulamayı Claude kendisi
   yapar — DNS kaydını DNS sağlayıcısının API'si ya da MCP'siyle,
   konsolları Chrome MCP ile (Bölüm 16.7) — ve yalnızca erişemediği için
   İhtiyaç Merkezi kaydı açar. Yayından sonra kapsam
   ve hata raporları kontrol edilir.
12. Web analitiği ve çerezler: çerezsiz bir analitik aracı (Plausible,
   Umami vb.) ya da GA4 + Consent Mode v2 kullanılır. Zorunlu olmayan
   çerez varsa KVKK/GDPR uyumlu bir çerez bandı eklenir; "Reddet" ile
   "Kabul et" eşit görünürlükte olur.
13. İçerik kalitesi: içerik gerçek, özgün ve faydalı olur (E-E-A-T);
   gizlilik politikası, kullanım koşulları, hesap silme ve iletişim
   sayfaları bulunur. Uygulama içi ve store metinleriyle aynı dil ve
   vaatler kullanılır.
14. SEO kararları (kelime eşlemesi, sayfa yapısı, Lighthouse sonuçları,
   Search Console notları) `docs/SEO.md`'ye yazılır.
15. Aramadaki yapay zekâ cevapları normal sonuçlarla aynı indeksi ve
   sıralamayı kullanır. Bunlar için özel dosya ya da işaretleme eklenmez
   (`llms.txt` yok); önemli olan, bir soruyu doğrudan cevaplayan açık ve
   özgün sayfalardır. Yapay zekâ servislerinin arama tarayıcıları, kullanıcı
   istemedikçe engellenmez.

## 11. ASO Kuralları — Mobil (KESİN)

1. Anahtar kelime araştırması yapılır ve bana öneri olarak sunulur; onay
   sonrası uygulanır.
   - Kapsam: hedeflenen HER mağaza ülkesi ve HER dil.
   - Rakip analizi: ilk 10 rakibin adı, alt başlığı, açıklama dili,
     puanı/yorum sayısı ve ekran görüntülerindeki mesajları çıkarılır.
   - Kaynaklar: store arama önerileri (autocomplete), rakip metadata'sı,
     varsa Apple Ads popülerlik skoru ve Google Trends.
   - Çıktı `docs/ASO.md`'ye tablo olarak yazılır: kelime | mağaza/dil |
     alaka | tahmini popülerlik | rekabet | yerleşim (ad / alt başlık /
     keywords / kısa açıklama / uzun açıklama).
   - Arama hacmi UYDURULMAZ; her tahmin "tahmin" diye işaretlenir.
2. Metadata limitleri ve yazım kuralları:
   | Alan | App Store | Google Play |
   |---|---|---|
   | Ad / başlık | 30 | 30 |
   | Alt başlık / kısa açıklama | 30 | 80 |
   | Anahtar kelimeler | 100 (yalnız Apple) | — |
   | Promosyon metni | 170 (sürüm gerektirmeden güncellenir) | — |
   | Açıklama | 4000 | 4000 |
   | Yenilikler | 4000 | 500 |
   - Apple keywords alanı: kelimeler virgülle ve boşluksuz ayrılır. Ad
     ve alt başlıktaki kelimeler tekrarlanmaz, tekil/çoğul tekrarı
     yapılmaz. "app", kategori adı, rakip veya marka adı yazılmaz.
     Apple'da açıklama arama sıralamasını etkilemez; dönüşüm için yazılır.
   - Google Play'de uzun açıklama aramaya dahildir: ana kelimeler doğal
     cümlelerde birkaç kez geçer, kelime yığma yapılmaz.
   - Politika (Play metadata politikası, Apple 2.3.7): başlık, ikon ve
     geliştirici adında emoji, marka değilse TAMAMI BÜYÜK HARF, "en
     iyi", "#1", "ücretsiz", "indirim", "yeni" gibi performans/promosyon
     ifadeleri ve alakasız kelimeler kullanılmaz.
   - Limitler ve biçim her release'ten önce otomatik doğrulanır
     (`fastlane check_metadata`, Bölüm 12.2). Aşım varsa release durur.
3. Store görselleri — MÜKEMMEL, modern ve pazarlama odaklı:
   - Hikâye: ilk 3 görsel uygulamanın ana değerini anlatır (arama
     sonuçlarında görünen onlardır). Her görselde tek bir fayda vardır;
     başlık 2-5 kelimelik, fayda odaklı ve o dilin anahtar kelimelerini
     içeren bir cümledir, isteğe bağlı kısa bir alt satır eklenir.
   - Tasarım: uygulama temasıyla aynı renk ve tipografi kullanılır. Modern
     cihaz çerçevesi, geniş boşluk, okunaklı büyük başlık ve tutarlı
     kompozisyon olur; seri bütün olarak bir hikâye gibi akar.
   - İçerik kuralları: reklam GÖRÜNMEZ (demo modunda reklam katmanı
     kapalı). Gerçekçi ama uydurma, kişisel veri içermeyen demo veri
     kullanılır. Durum çubuğu temizdir (09:41, tam pil, bildirim yok).
     Görsel uygulamanın GERÇEK kullanımını gösterir (Apple 2.3.3) ve
     yanıltıcı içerik barındırmaz.
   - Boyutlar: iPhone 1206×2622 (App Store Connect'in zorunlu tuttuğu boyut)
     ve 1320×2868 (büyük telefonlar), ikisi de aynı ham ekranlardan; iPad
     destekleniyorsa 13" 2064×2752; zorunlu olunca iPhone Duo (1398×2034 ve
     2007×2853). Play telefon 1080×1920; en az 4, en fazla 8 görsel. Tablet
     destekleniyorsa 7" ve 10" setleri eklenir. Play feature graphic
     1024×500, ikon 512×512. Görseller düzleştirilmiş, alfa kanalsız
     JPEG/PNG olur. Güncel gereksinimler: `docs/STORE_FACTS.md`.
   - Üretim tamamen OTOMATİKTİR ve her dil için tekrarlanabilir:
     1) Ham ekranlar `integration_test` ile DEMO_MODE'da, her dil ve
        cihaz için alınır (`tool/store_screenshots/capture.sh`).
     2) HTML/CSS şablonuyla cihaz çerçevesi + yerelleştirilmiş başlık
        eklenir ve headless Chrome ile store boyutlarında üretilir
        (`node tool/store_screenshots/render.mjs`).
     3) Çıktılar fastlane'in yüklediği klasörlere yazılır
        (`fastlane/screenshots/<ios-locale>/`,
        `fastlane/metadata/android/<locale>/images/`).
     Şablon ve betikler skill'in `assets/store-screenshots/`
     klasöründedir.
   - İsteğe bağlı: 15-30 sn'lik uygulama önizleme videosu (Apple) ve
     promo videosu (Play YouTube linki).
4. Dil ve yerelleştirme: global projede temel dil İNGİLİZCE'dir. Uygulamanın
   desteklediği HER dil için store metinleri, keywords, ekran görüntüsü
   başlıkları ve görsellerdeki uygulama arayüzü O DİLDE hazırlanır.
   - Bu çeviri değil yerelleştirmedir: her dil için o dilde gerçekten
     aranan kelimeler ayrıca araştırılır (Bölüm 11.1).
   - Desteklenen diller listesi tek kaynaktır (Fastfile `LOCALES`, ARB
     dosyalarıyla aynı). Store'da dil eksik kalamaz.
   - Apple bazı mağazalarda birden fazla dilin metadata'sını indeksler
     (Apple'ın güncel "storefront ve diller" tablosu). Hedef mağazanın
     indekslediği ek dil, ilgili ve anlamlı içerikle ek keyword alanı
     olarak değerlendirilir.
5. Dönüşüm optimizasyonu: Apple Product Page Optimization (ikon/görsel
   A/B testi), Custom Product Pages (keyword atanarak aramada da
   gösterilebilir) ve In-App Events kullanılır. Play'de store listing
   experiments ve ülke/kampanya bazlı custom store listings kullanılır.
   Yayından sonraki ilk deneme planı `docs/ASO.md`'de hazır bulunur.
6. Kalite sinyalleri sıralamayı etkiler:
   - Play Android vitals eşiklerinin altında kalınır (kullanıcının
     algıladığı çökme oranı < %1,09, ANR oranı < %0,47); Crashlytics ile
     izlenir (Bölüm 14).
   - Puanlama doğru anda istenir (Bölüm 8.10). Yorumlara yanıt için her
     dilde şablonlar hazırlanır.
7. Kategori ve bağlantılar: birincil/ikincil kategori gerekçesiyle seçilir,
   Play etiketleri (tags) belirlenir. Destek, pazarlama ve gizlilik
   URL'leri landing'deki gerçek sayfalara işaret eder; copyright bilgisi
   girilir.
8. Ölçüm ve iterasyon:
   - Kaynaklar: App Store Connect Analytics (gösterim, ürün sayfası
     görüntüleme, dönüşüm oranı, trafik kaynağı) ve Play Console store
     listing acquisition raporları; kampanya linkleriyle kaynak ayrımı.
   - Her release'te veya ayda bir ASO gözden geçirilir. Değişiklik
     günlüğü (ne değişti, öncesi/sonrası metrikler) `docs/ASO.md`'de
     tutulur.
9. ASO kararları (uygulama adı, kelimeler, metinler, görsel mesajları,
   deneyler) `docs/ASO.md`'ye yazılır ve CLAUDE.md'den referanslanır.

## 12. Release ve Deploy Otomasyonu (KESİN)

1. TEK KOMUTLA release alınabilecek, tamamen otomatik bir otomasyon kurulur
   (Fastlane + `release.sh`). Version code otomatik artar; version name
   parametreyle artar (patch/minor/major).
   - `./release.sh mobile <android|ios|all> internal` — TEST dağıtımı:
     * Android: AAB **internal testing** track'ine yüklenir, aynı build
       **closed testing** (`alpha`) track'ine terfi ettirilir. Closed
       testing'de "testers" adlı test listesi tanımlıdır.
     * iOS: build TestFlight'a yüklenir. İç testçiler (App Store Connect
       kullanıcıları) build'i otomatik alır. Ayrıca "testers" adlı HARİCİ
       TestFlight grubu yoksa otomatik oluşturulur (public link açık),
       `fastlane/testers.txt`'teki e-postalar gruba eklenir, build gruba
       dağıtılır ve Beta App Review'a gönderilir. Bunun için gereken
       iletişim bilgileri `fastlane/beta_review_info.json`'dadır.
   - `./release.sh mobile <android|ios|all> promote` — TEST EDİLEN AYNI
     BUILD'İ YAYINA ALMA (önerilen yol: "bir kez derle, terfi ettir").
     Yeniden derleme ve sürüm artışı yoktur:
     * Android: closed testing'deki build production'a terfi eder
       (`PLAY_ROLLOUT` ile kademeli).
     * iOS: TestFlight'taki build, metadata ve görsellerle App Store
       incelemesine gönderilir.
     * GitHub Release ön sürümden "latest"e çevrilir.
   - `./release.sh mobile <android|ios|all> production` — DOĞRUDAN YAYIN
     (yalnızca acil düzeltmede; test aşaması atlanır):
     * Android: production track'e, `PLAY_ROLLOUT` ile kademeli
       (varsayılan %20) yüklenir.
     * iOS: App Store'a metadata + görsellerle yüklenir, precheck'ten
       geçer ve incelemeye gönderilir. Onaydan sonra yayın elle yapılır
       (`automatic_release: false`).
   - Tek seferlik store adımları (Bölüm 16.7'deki kurulum paketinin parçası
     olarak Claude Chrome MCP ile yapar):
     * Play Console'da uygulama oluşturulur ve İLK AAB elle yüklenir;
       API, uygulama Play'de en az bir kez sürüm almadan çalışmaz. Dosya
       çoğunlukla Claude'un tarayıcısı için fazla büyüktür; bu tek
       sürükleme kullanıcınındır (`play-first-upload`).
       Uygulama hiç yayınlanmamışsa (draft app) script sürümü "draft"
       olarak oluşturur ve bunu bildirir.
     * Play'de internal ve closed testing için "testers" e-posta listesi
       oluşturulur.
     * Yeni kişisel Play geliştirici hesaplarında production'a geçmeden
       önce closed testing'de en az 12 testçinin 14 gün kesintisiz test
       etmesi şarttır. Bu süre plana dahil edilir.
   - Test linkleri (Play opt-in linki, TestFlight public link) release
     çıktısında gösterilir ve `docs/RELEASE.md`'ye yazılır.
2. Store metinleri ve görselleri fastlane yapısıyla yönetilir ve
   uygulamanın desteklediği TÜM dillerde (Fastfile `LOCALES`) KESİNLİKLE
   hazırlanır:
   - iOS — `fastlane/metadata/ios/<locale>/`: `name`, `subtitle`,
     `keywords`, `promotional_text`, `description`, `privacy_url`,
     `support_url`, `marketing_url`. Kök dizinde `copyright`,
     `primary_category`, `secondary_category`. Görseller
     `fastlane/screenshots/<locale>/` altındadır.
   - Android — `fastlane/metadata/android/<locale>/`: `title`,
     `short_description`, `full_description`, `video` (opsiyonel),
     `changelogs/<versionCode>.txt`; `images/` altında `icon`,
     `featureGraphic` ve `phoneScreenshots/`.
   - Release öncesi `fastlane check_metadata` HER dil için dosyaların
     varlığını, karakter limitlerini, keywords biçimini, Play
     başlık/politika yasaklarını ve görsel sayılarını doğrular.
     Eksik veya hatalı bir şey varsa release başlamaz.
   - Uygulamaya yeni bir dil eklendiğinde metadata ve görseller de o dil
     için eklenir; store metinleri ile uygulama dilleri asla ayrışmaz.
   - Metadata ve görseller fastlane üzerinden gönderilir; store
     panellerinde elle metin/görsel düzenlenmez.
3. Güncelleme (yeni sürüm) süreci de tamamen fastlane scriptinden yönetilir:
   version bump → build → changelog/yenilikler metni → yükleme tek akıştır.
4. Değişiklik kaydı ZORUNLUDUR: her uygulamanın kendi kökünde Keep a
   Changelog formatında `CHANGELOG.md` tutulur (`apps/mobile/`,
   `apps/panel/`, `apps/web/`); her uygulama kendi sürüm numarasını taşır.
   - Her sürüm `## [x.y.z] - YYYY-MM-DD` başlığı altında Added / Changed /
     Fixed / Removed gruplarıyla yazılır.
   - Geliştirme sırasında değişiklikler `[Unreleased]` bölümünde biriktirilir;
     release anında script bu bölümü sürüm numarasına çevirir.
   - "Yenilikler" metninin kaynağı CHANGELOG.md'dir. Akış:
     * Desteklenen diller Fastfile'daki `LOCALES` tablosunda TEK yerde
       tanımlıdır (kanonik dil → Android/iOS locale kodu); uygulama dilleri
       (ARB) ile birebir aynıdır. İlk dil varsayılan dildir.
     * Release'ten ÖNCE Claude, `[Unreleased]` içeriğini kullanıcıya
       yönelik sade bir dile çevirip her dil için
       `fastlane/release_notes/<sürüm>/<dil>.txt` dosyasını yazar ve
       commit'ler. Varsayılan dilin dosyası yoksa script bunu CHANGELOG
       bölümünden otomatik üretir; diğer dillerin dosyası EKSİKSE release
       hiçbir şey değiştirilmeden durur.
     * Play Store "yenilikler" sınırı 500 karakterdir; aşan dosya release'i
       durdurur.
     * Android'de notlar `metadata/android/<locale>/changelogs/<versionCode>.txt`
       olarak yazılıp yüklenir; iOS App Store'da her locale'in
       `release_notes`'u, TestFlight'ta varsayılan dil "What to Test"
       olarak gönderilir.
   - Her release sonrası CHANGELOG.md güncellenmiş halde COMMIT'LENİR ve
     uygulamanın annotated tag'i atılır (`mobile/v1.2.0` — Bölüm 15.6).
   - Release scripti başarısız olursa iz bırakmaz: hiçbir store'a yükleme
     yapılmadıysa pubspec.yaml ve CHANGELOG.md eski haline döner. Bir
     platform yüklenip diğeri başarısız olduysa sürüm commit'lenir ve
     başarısız platform `./release.sh mobile <platform> <track> none` ile
     AYNI sürümle yeniden denenir.
5. Release dosyaları bu bilgisayarda, aşağıdaki path'lerde durur ve
   gitignore'dadır: onları okuyabilen herkes uygulamayı yayınlayabilir.
   - Google Play service account JSON → `fastlane/keys/`
   - Apple App Store Connect API key (.p8) + key id + issuer id →
     `fastlane/keys/`
   - Android keystore → `android/keys/`, şifreleri →
     `android/key.properties`
   - Repoda yalnızca ŞİFRELİ kopya durur: `secrets/release-files.enc`. Claude
     onu bu dosyalar her değiştiğinde `node hub/secret.mjs backup` ile üretir
     ve commit'ler. Kopyayı yalnızca kurtarma anahtarı açar. Kullanıcı bu
     anahtarı şifre yöneticisinde saklar ve doğru kaydettiğini bir kez
     kanıtlar (`keystore-backup` kaydı); Claude anahtarı hiç görmez. Yeni
     bilgisayarda dosyaları `node hub/secret.mjs restore` geri koyar.
   Bu dosyaların ne olduğu ve nasıl yenileneceği `fastlane/keys/README.md`
   dosyasında açıklanır. Path yapısı CLAUDE.md'ye işlenir.
   - iOS imzalama: Xcode projesinde (Runner target) "Automatically manage
     signing" açık ve Team seçili olur; release, App Store Connect API
     key'i ile `-allowProvisioningUpdates` kullanarak sertifika/profili
     kendisi yönetir. Apple Developer Team ID `store-accounts` kaydından
     gelir (Bölüm 12.8).
   - Fastlane `Gemfile` ile sabitlenir (`bundle exec fastlane`);
     `Gemfile` ve `Gemfile.lock` commit'lenir.
6. Web otomatik deploy ZORUNLUDUR ve SÜRÜMLÜDÜR (GitHub Actions):
   - main'e push / PR → `ci.yml`: yalnızca değişen uygulama (path filter)
     lint + test + build edilir. Bu adım deploy YAPMAZ; main her zaman
     yayınlanabilir durumda tutulur.
   - Yayın = tag: `./release.sh web` / `./release.sh panel` yerelde lint,
     test ve build çalıştırır, sürümü (`package.json`) ve CHANGELOG'u günceller,
     `web/vX.Y.Z` / `panel/vX.Y.Z` tag'ini atıp push'lar. Tag'i yakalayan
     `deploy-<app>-*.yml` workflow'u build + deploy yapar ve GitHub
     Release'e `dist.zip` yedeğini ekler.
   - Web değişikliği içeren her faz/özellik tamamlandığında Claude ilgili
     release komutunu kendisi çalıştırır; deploy elle beklenmez.
   - GERİ ALMA: workflow, Actions'ta "Run workflow" ile eski bir tag
     verilerek o sürüm yeniden deploy edilir; kod geri alınmaz.
   - Hostinger hedefi: build → deploy anahtarıyla SSH üzerinden yükleme.
     Anahtar çiftini Claude üretir; hosting hesabına yalnızca açık yarısı
     gider, böylece kimse şifreyle uğraşmaz. SSH'siz planda bunun yerine
     FTPS kullanılır ve docs/DECISIONS.md'ye yazılır. SPA (admin
     panel / React site) Hostinger'a gidiyorsa client-side routing için
     `.htaccess` rewrite dosyası build çıktısına dahil edilir (şablon:
     `htaccess-spa.template` → `apps/<app>/public/.htaccess`).
   - Firebase Hosting hedefi: build → Firebase Hosting `live` kanalı. GitHub
     secret'ını `firebase init hosting:github` kendisi oluşturur.
   - Diğer uygulama/hedef çiftleri (ör. web uygulaması Firebase Hosting'de,
     Cloudflare Pages, kullanıcının kendi sunucusu): en yakın şablon
     kopyalanıp uyarlanır (`deploy-panel-firebase.yml`'den
     `deploy-web-firebase.yml`); tag tetikleyicisi, rollback girdisi ve
     dist.zip yedeği korunur.
   - Workflow kurulduğunda ilk deploy'da doğrulanır ve süreç
     `docs/CICD.md`'ye işlenir.
7. Release süreci (komutlar, track'ler, versiyonlama şeması, changelog
   akışı, web CI/CD) CLAUDE.md'de adım adım belgelenir; yeni bir session
   release'i tek başına alabilmelidir.
8. STORE HESAP GÜVENLİĞİ (KESİN) — yanlış hesapta yayın yapılmaz:
   - Yayın yapılacak hesaplar baştan kesinleştirilir. İhtiyaç Merkezi'nde
     `store-accounts` kaydıyla şunlar alınır: Play Console geliştirici adı
     + geliştirici hesap ID'si (Console URL'sindeki
     `/developers/<ID>/`) ve Apple takım adı + Team ID. Bunlar
     `docs/RELEASE.md`'ye yazılır. Bu kayıt işlenmeden HİÇBİR store
     işlemi (uygulama oluşturma, yükleme, metadata, test grubu) yapılmaz.
   - Chrome MCP bağlıysa bu kaydı Claude kendisi doldurur (Bölüm 16.7):
     Play geliştirici ID'sini ve adını, Apple takım adını ve Team ID'yi
     giriş yapılmış konsollardan okur, sohbette gösterir ve yayının bu
     hesaplardan yapılacağını, tek hesap görünse bile, kullanıcıya
     onaylatır. Kayıt ancak kullanıcının "evet"inden sonra işlenir.
   - BİRDEN FAZLA HESAP: HER ZAMAN SOR. Bir kişinin çoğu zaman birden fazla
     hesapta yetkisi olur (kendisinin, şirketinin, bir müşterinin). Birden
     fazla Google girişi (`/u/0`, `/u/1`…), Play geliştirici hesabı ya da
     Apple takımı görüldüğü anda Claude konsolda HİÇBİR ŞEY yapmaz ve sorar:
     bütün hesapları adı, ID'si, kişinin rolü ve içindeki uygulamalarla
     yazar ve "Bu uygulama hangisine ait?" der. Bu soru her modda sorulur;
     "soru sorulmasın" ve "sen karar ver" denmiş olsa da. Ayrı bir sorudur,
     asla "hepsini onayla" içine gizlenmez ve önerilen cevabı yoktur. Claude
     hesabı e-posta adresinden, sıradan, son kullanılandan ya da uygulamanın
     adından asla çıkarmaz.
   - Cevabı hafıza değil bir araç tutar: `scripts/accounts.mjs`,
     `docs/accounts.json`'u yazar. Görünen her hesap için `seen`,
     kullanıcının kendi sözüyle `choose`, sonra konsolda bir şey değiştiren
     HER işlemden önce `check play <sayfa adresi>` ya da `check apple <Team
     ID>`; geri alınamayanlardan (uygulama kaydı oluşturma, ilk yükleme,
     incelemeye gönderme, yayınlama) hemen önce bir kez daha. "STOP" dur
     demektir. Doğru hesap açık değilse tüm store işleri İhtiyaç Merkezi
     kaydına dönüşür, diğer işler devam eder.
   - Anahtarlar da tek hesaba aittir: Play servis hesabı yalnızca seçilen
     geliştirici hesabına davet edilir; onun e-postası ve Apple issuer ID'si
     `set` ile kaydedilir. `release.sh` her yükleme ve promote'tan önce
     bunları, Fastfile'daki ve Xcode'daki Team ID'yi kayıtla karşılaştırır;
     fark varsa ya da onaylı hesap yoksa durur.
   - Store dışında da aynısı geçerlidir: Firebase, Google Cloud, AdMob,
     RevenueCat, Supabase, Cloudflare ya da GitHub birden fazla hesap,
     organizasyon veya takım gösteriyorsa bunlar aynı soruya (servis başına
     bir satır) ve aynı kayda girer.
   - Otomasyon da doğrular: `fastlane verify_accounts`, API anahtarlarının
     bağlı olduğu hesapta `APP_IDENTIFIER` uygulamasının bulunduğunu
     kontrol eder. Uygulama yoksa (yanlış hesabın anahtarı) release
     DURUR. `release.sh` bu kontrolü her release'ten önce çalıştırır.
   - Claude store hesabı oluşturmaz, şifre girmez, hesap/takım
     değiştirmez. Girişleri kullanıcı kendisi yapar; hesap değişikliği
     yalnızca kullanıcının açık talimatıyla olur.

## 13. Veritabanı Performans ve Storage Kuralları (KESİN)

1. DB yapıları ve yazılacak tüm servisler KESİNLİKLE performanslı olur;
   en performanslı SQL yazılır ve modern Postgres yaklaşımları kullanılır.
2. Şema tasarımı: doğru veri tipleri (uuid, timestamptz, jsonb yerinde
   kullanım), normalize yapı, foreign key'ler ve gerekli constraint'ler.
   Sık sorgulanan kolonlara index (gerekirse partial/composite index)
   baştan planlanır.
3. Sorgu kuralları:
   - N+1 sorgu KESİNLİKLE yapılmaz; ilişkili veri join/nested select ile
     tek sorguda çekilir.
   - `SELECT *` yerine sadece gereken kolonlar seçilir.
   - Listelerde sayfalama zorunludur (büyük listelerde offset yerine
     keyset/cursor pagination tercih edilir).
   - Toplu işlemler tek tek değil batch/bulk olarak yapılır.
4. Karmaşık okuma senaryoları için view/materialized view, çok adımlı iş
   kuralları için Postgres function/RPC kullanılır; mantık istemciye değil
   veritabanına yakın tutulur. Sayaç benzeri değerler her istekte COUNT ile
   değil trigger/denormalize kolonla yönetilir.
5. RLS politikaları da performans gözetilerek yazılır (politika içinde
   maliyetli alt sorgulardan kaçınılır; gerekli yerlerde helper function +
   index kullanılır).
6. Kritik sorgular EXPLAIN ile kontrol edilir; yavaş sorgu tespit edilirse
   index/sorgu iyileştirmesi yapılıp CLAUDE.md'ye not düşülür.
7. Gerçek zamanlı (socket) ihtiyacı varsa Supabase Realtime kullanılır ve
   senaryoya uygun mod seçilir:
   - Postgres Changes: DB'ye yazılan verinin anında ekrana düşmesi gereken
     durumlar (chat mesajı, sipariş durumu, bildirim listesi) — kalıcılık
     DB'de olduğu için ek yapı gerekmez.
   - Broadcast: DB'ye yazılmayan, düşük gecikmeli istemciler arası mesajlar
     (yazıyor... göstergesi, canlı imleç).
   - Presence: online kullanıcı / oda takibi.
   Free tier limitleri gözetilir (200 eşzamanlı bağlantı, 2M mesaj/ay);
   gereksiz kanal aboneliği açılmaz, ekran kapanınca kanal kapatılır.
   RLS realtime kanallarında da geçerli olacak şekilde kurgulanır.
   Kanal yapısı ve hangi ekranın neyi dinlediği CLAUDE.md'ye işlenir.
   WebRTC / ultra düşük gecikme gerektiren senaryolar (sesli-görüntülü
   görüşme, gerçek zamanlı çok oyunculu oyun) Supabase Realtime kapsamı
   dışındadır; böyle bir ihtiyaç doğarsa kodlamadan önce bana danışılır.
8. Storage (R2) kullanımı: dosyalara erişim presigned URL ile verilir,
   bucket'lar public yapılmaz. Görseller yüklenmeden önce optimize edilir
   (boyutlandırma/sıkıştırma, uygunsa WebP). Dosya yolları
   `{entity}/{id}/{dosya}` düzeninde tutulur ve yapı CLAUDE.md'ye işlenir.
   R2 erişim anahtarları secrets olarak yönetilir; API üzerinden imzalama
   Edge Function'da yapılır, anahtar istemciye asla gönderilmez.
9. Supabase Cloud ücretsiz plan uyku önlemi (self-hosted Supabase ve
   diğer backend'lerde gerekmez): proje 7 gün istek almazsa Supabase
   tarafından duraklatılır. Bunu önlemek için GitHub Actions'ta zamanlanmış
   (cron, günde 1 kez) bir keep-alive workflow kurulur; hafif bir tabloya
   basit bir select isteği atar. Supabase URL ve publishable key workflow'a
   GitHub üzerinden verilir, dosyaya yazılmaz. Yalnızca HTTP 200 başarı
   sayılır: yanlış anahtar ya da eksik tablo da cevap döndürür, ama proje
   yine uykuya geçer. Workflow kurulduğunda ilk çalışması doğrulanır ve
   CLAUDE.md'ye işlenir.
10. Edge Function güvenliği:
   - Her function'da auth kontrolü yapılır (JWT doğrulama); anonim erişim
     yalnızca bilinçli olarak açılır ve gerekçesi CLAUDE.md'ye yazılır.
   - Input validation zorunludur: gelen gövde şema ile doğrulanır (zod
     veya eşdeğeri); doğrulanmamış input DB'ye/R2'ye ulaşmaz.
   - Kötüye kullanıma açık function'lara (presigned URL üretimi, bildirim
     gönderimi, hesap silme) rate limiting eklenir (kullanıcı başına
     istek sınırı; basit bir sayaç tablosu veya token bucket ile).
   - Presigned URL'ler kısa ömürlü üretilir (dakikalar), dosya boyutu ve
     content-type kısıtı ile birlikte imzalanır.
   - Secret key (service role) SADECE Edge Function ortamında yaşar;
     istemciye, loglara veya hata mesajlarına asla sızmaz.
11. BACKEND SEÇENEKLERİ: bu doküman Supabase'e göre yazılmıştır (Bölüm 1).
   Başka bir backend'de her Supabase terimi aşağıdaki karşılığıyla okunur
   ve hedefler aynı kalır: yetkilendirme veri katmanında, şema ve kurallar
   kod olarak, istemcide ayrıcalıklı anahtar yok, yedekler, rate limit.
   - Supabase Cloud: kullanıcılara yakın bölge (ör. Türkiye ve AB için
     Frankfurt), ücretsiz planda Bölüm 13.9'daki keep-alive, herhangi bir
     e-posta gönderiliyorsa yayından önce özel SMTP (yerleşik gönderici
     çok sıkı sınırlıdır) ve planın yedek seviyesinin kullanıcıya
     söylenmesi.
   - Self-hosted Supabase (kullanıcının kendi sunucusu, ör. Coolify ya da
     Docker): `API_EXTERNAL_URL`, `SITE_URL` ve yönlendirme URL'leri
     herkese açık HTTPS domainine ayarlanır (yoksa auth linkleri iç adresi
     gösterir); özel SMTP; Postgres ve pooler portları asla yayınlanmaz
     (Docker, UFW gibi sunucu güvenlik duvarlarını atlatır — yalnızca
     22/80/443 açık bir sağlayıcı güvenlik duvarı kullanılır); güçlü,
     üretilmiş secret'lar repo dışında tutulur; her gece sunucu dışına
     `pg_dump` + Storage yedeği, test edilmiş geri yükleme ve hata
     uyarısıyla; küçük sunucularda kullanılmayan servisler (analytics,
     vector, pooler) kapatılır; keep-alive gerekmez. Sunucu erişimi
     İhtiyaç Merkezi kaydıyla gelir (SSH host ve kullanıcı, anahtarla) —
     sohbette asla şifre istenmez.
   - Firebase backend: RLS → CI'da emülatörle test edilen Firestore
     Security Rules; migration'lar → `firebase/` altında kod olarak
     kurallar ve index'ler, CI ile deploy; Edge Functions → Cloud
     Functions (Blaze plan, bütçe uyarısıyla); `app_config` → Remote
     Config; `device_tokens` → bir Firestore koleksiyonu; App Check açık;
     admin panel → admin custom claim'li Firebase Auth. Bu bölümün
     Postgres'e özgü maddeleri uygulanmaz; sorgu, index ve sayfalama
     hedefleri uygulanır.
   - Backend yok: veri cihazda kalır (drift/sqflite, hassassa
     şifrelenmiş); hesap, hesap silme akışı ve admin panel yoktur; zorunlu
     güncelleme ve uzaktan ayarlar Firebase Remote Config ile; push FCM
     topic'leri ya da yerel bildirimlerle; RevenueCat kendi backend'i
     olmadan çalışır (anonim ID'ler + satın alımları geri yükle).
   - Kullanıcının kendi API'si: kullanıcı yığını söyler ve erişimi İhtiyaç
     Merkezi üzerinden verir; Claude önce bir OpenAPI sözleşmesi yazar ve
     istemcileri ondan üretir; aynı güvenlik hedefleri geçerlidir.
12. ORTAMLAR: geliştirme ve testler production verisine asla dokunmaz.
   - Yerel yığın (seed verili `supabase start` ya da Firebase emülatörleri)
     geliştirme ve test backend'idir; production ayrı bir projedir. Üçüncü
     bir ortam (staging ya da branch) ancak birden çok kişi ya da riskli bir
     migration gerektirdiğinde eklenir.
   - Uygulama açık ayarlarını bir dosyadan alır: debug build'ler yerel
     backend'i, release build'ler `apps/mobile/env/prod.json` dosyasını
     kullanır (`--dart-define-from-file`). Dosya commit'lenir; bu yüzden
     içinde asla gizli değer olmaz (Bölüm 1).
   - Production yalnızca yerelde ve CI'da çalışmış migration'larla değişir.
     Bir migration, store'daki mevcut uygulama sürümüyle birlikte çalışır:
     önce eklenir, eski sürümü kimse kullanmayınca kaldırılır.
   - Yedekler: planın yedek seviyesi kontrol edilir. Günlük yedek yoksa her
     gece başka bir sağlayıcıya döküm alınır ve yayından önce bir geri
     yükleme gerçekten denenir; geri yükleme ancak satır sayıları VE erişim
     politikaları tutuyorsa doğrudur.
13. SUPABASE ANAHTARLARI: uygulama ve panel yalnızca publishable key alır
   (`sb_publishable_…`, `apikey` başlığında); secret key (`sb_secret_…`)
   sunucuda kalır. Bu dokümandaki "anon key" ve "service role" bu ikisidir.
   Yeni projeler emekliye ayrılan eski JWT anahtarlarını kullanmaz
   (`docs/STORE_FACTS.md`). Erişim kuralları varsayılmaz, test edilir (Bölüm
   19.5); release öncesi `supabase db lint` ve güvenlik danışmanında açık
   madde kalmaz.
14. HER VERİTABANINDA HIZLI SORGU. Postgres, MySQL, cihazdaki SQLite,
   Firestore ya da MongoDB fark etmez, kurallar aynıdır:
   - Bir ekranın çalıştırdığı her sorgunun hem filtresine HEM sırasına uyan
     bir index'i vardır. Foreign key'ler de index alır (bunu yalnızca InnoDB
     kendisi yapar). Kimsenin kullanmadığı index kaldırılır; her biri yazmayı
     yavaşlatır.
   - Yalnızca gereken kolonlar, her zaman bir limit, sonraki sayfa son
     görülen satırdan itibaren (keyset ya da cursor); asla `OFFSET` ya da
     `skip`: atlanan satırlar da okunur, Firestore'da parası da ödenir.
   - Satır başına değil, ekran parçası başına tek istek: join, `IN`, batch,
     `include`/`$lookup`, toplu ekleme. Toplamlar yazarken tutulur ya da
     veritabanının kendi sayımından gelir, satırlar yüklenerek hesaplanmaz.
   - Erişim kuralları satır başına değil, sorgu başına bir kez çalışır:
     Postgres politikalarında `(select auth.uid())`, karşılaştırdıkları
     kolonda index ve sorgunun kendisinde aynı filtre. Firestore kuralları
     olabildiğince az başka belge okur (sorgu başına en fazla 10).
   - Değerler her zaman parametre olarak verilir. Hem güvenlidir hem de plan
     yeniden kullanılır.
   - Çok sayıda kısa ömürlü çağıran (function, serverless) pooler üzerinden
     bağlanır. Transaction'lar kısadır ve asla ağ çağrısı beklemez.
     Sorguların süre sınırı vardır. Canlı tabloda büyük değişiklik tabloyu
     kilitlemez (`create index concurrently`, küçük parçalar).
   - Görüş değil KANIT: plana dolu bir tabloyla bakılır (20.000 satır), çünkü
     10 satırda her şey hızlıdır. Döndürülen her satır için en fazla 10 satır
     okunur.
     Postgres ve Supabase: `query_plan_test.sql.template`, Supabase'de ayrıca
     CI'da `supabase db advisors`. MySQL ve MariaDB: `EXPLAIN ANALYZE` ya da
     `ANALYZE`. SQLite (drift, sqflite): `EXPLAIN QUERY PLAN` çıktısında
     `SCAN` değil `SEARCH`. Firestore: `analyze` ile Query Explain. MongoDB:
     `explain("executionStats")`, `COLLSCAN` olmadan. Böyle her sorgunun
     projenin kendi test takımında bir testi vardır.
   - `scripts/check-performance.mjs` migration'larda eksik foreign key
     index'lerini, yavaş politikaları, `select *`, `OFFSET` ve döngüdeki
     istekleri istemci kütüphanesinden bağımsız bulur. Yayından sonra en
     yavaş sorgulara ayda bir bakılır (`pg_stat_statements`, slow query log,
     sağlayıcının sorgu ekranı).

## 14. İzleme — Crash ve Analytics (KESİN)

1. Firebase Crashlytics ve Firebase Analytics KESİNLİKLE KURULUR — bu
   opsiyonel değildir. Kurulum projenin İLK fazlarında yapılır (son faza
   bırakılmaz) ve her iki platformda da (Android + iOS) çalıştığı, test
   crash'i ve test event'i konsola düşürülerek DOĞRULANIR. Doğrulanmadan
   kurulum "bitti" sayılmaz.
   Hangi backend seçilmiş olursa olsun kurulumu Claude kendisi yapar:
   Firebase projesi Firebase CLI ile oluşturulur (Bölüm 16.7'deki kurulum
   paketinin parçası), uygulamalar `flutterfire configure` ile kaydedilip
   yapılandırılır, release build'ler Crashlytics sembol yüklemesiyle
   `--obfuscate --split-debug-info` kullanır (Fastfile yapar) ve iOS
   dSYM'leri yüklenir. Gizleme sınıf adlarını değiştirir; bu yüzden event ve
   ekran adları sabittir, asla `runtimeType` kullanılmaz.
   Yalnızca giriş yapmak (`firebase login`) kullanıcıya aittir. Temel
   altyapı fazı bu olmadan tamamlanmış sayılmaz.
2. Crashlytics kapsaması TAM olur: yakalanmamış TÜM hatalar (Flutter
   framework hataları, async/zone hataları, platform/native hatalar)
   Crashlytics'e raporlanır. try-catch ile yakalanan ama önemli hatalar da
   non-fatal olarak loglanır; hata sessizce yutulmaz. Kritik akışlara
   (auth, satın alma, bildirim, sync) breadcrumb/custom log eklenir ki
   crash anında oraya nasıl gelindiği görülebilsin.
3. Crash raporlarına kullanıcı id'si (Supabase user id) eşlenir ki hata
   ayıklamada hangi kullanıcının etkilendiği görülebilsin. Hassas veri
   (e-posta, isim, token) crash loglarına ASLA yazılmaz.
4. Analytics event'leri MUAZZAM ve EKSİKSİZ planlanır — hedef: uygulamada
   olan biten HER ŞEY hakkında bilgimizin olması. Kullanıcının uygulamada
   yaptığı ve ürün kararına girdi olabilecek hiçbir davranış izlenmeden
   kalmaz. Zorunlu kapsam:
   - Ekranlar: her ekran görüntüleme (`screen_view` + ekran adı) ve
     ekranda geçirilen süre.
   - Yaşam döngüsü: ilk açılış (`first_open`), oturum başlangıcı,
     onboarding adımları (`onboarding_step` + adım no, `onboarding_completed`,
     `onboarding_skipped`).
   - Auth: giriş başlatma/başarı/hata (provider parametresiyle:
     google/apple), çıkış, hesap silme.
   - Ana özellikler: uygulamanın HER ana özelliğinin kullanımı ayrı
     event'le izlenir (özellik planlanırken event'leri de planlanır).
   - Gelir funnel'ı: paywall görüntüleme (kaynağıyla: hangi ekrandan
     gelindi), plan seçimi, `purchase_started`, `purchase_completed`,
     `purchase_failed` (hata koduyla), `purchase_restored`, abonelik
     iptal sinyalleri.
   - Reklam: her formatın yüklenme/gösterim/tıklama/hata event'leri,
     `ad_rewarded_earned`, reklam kapatma davranışları.
   - Bildirim: izin isteme/verilme/reddedilme, bildirime tıklanma
     (route parametresiyle).
   - Hata/sürtünme: boş sonuç ekranları, başarısız aramalar, form
     doğrulama hataları — kullanıcının takıldığı yerler görünür olmalı.
5. Event isimlendirme standardı: snake_case, tutarlı fiil yapısı
   (`x_started` / `x_completed` / `x_failed`), parametreler de snake_case.
   Firebase limitlerine uyulur (event adı ≤40 karakter, event başına
   ≤25 parametre); limitler nedeniyle veri kaybedilecekse tasarım
   değiştirilir.
6. Event listesi ve parametreleri CLAUDE.md'de tablo olarak tutulur ve
   HER ZAMAN günceldir; yeni özellik eklenince event'leri de aynı işte
   eklenir — event'siz özellik merge edilmez. Kritik dönüşüm event'lerini
   (satın alma funnel'ı) Firebase'de Claude kendisi key event olarak
   işaretler (Chrome MCP, Bölüm 16.7); yapamazsa İhtiyaç Merkezi kaydıyla
   bana hatırlatılır.
7. User property'leri de ayarlanır: abonelik durumu (free/premium),
   uygulama dili, onboarding tamamlandı mı, bildirim izni durumu —
   böylece her analiz bu kırılımlarla yapılabilir.
8. Debug/geliştirme trafiği analytics'i kirletmez: debug build'lerde
   analytics collection kapalı tutulur veya DebugView'a gider; gerçek
   veriyle karışmaz.
9. Bu veriler reklam yerleşimi, paywall ve onboarding optimizasyonu için
   kullanılır; önemli funnel'larda (paywall görüntüleme → satın alma,
   onboarding başlama → tamamlama) dönüşüm izlenebilir olmalıdır.
10. Büyüme deneyleri: onboarding ve paywall değişiklikleri tahminle değil
   testle yapılır. Arayüz ve onboarding varyantları Firebase Remote Config
   + A/B Testing ile, fiyat ve teklifler RevenueCat Experiments ile yürür;
   her seferinde tek değişiklik, Bölüm 14.4'teki funnel event'leri ve
   D1/D7/D30 bağlılığıyla değerlendirilir. Deneyler ve sonuçları
   `docs/ANALYTICS.md`'ye yazılır.
11. ANALİTİK İZNİ: "her şeyi izle" (Bölüm 14.4) ancak kişi izlenebilir
   olduktan sonra başlar. AEA, Birleşik Krallık, İsviçre, Türkiye ve yasası
   bunu isteyen her pazarda kullanım analitiği, reklam olsun olmasın, önce
   "evet" ister:
   - Toplama, build'de kapalıdır (Android manifest'inde
     `firebase_analytics_collection_enabled` = false, Info.plist'te
     `FIREBASE_ANALYTICS_COLLECTION_ENABLED` = NO); "evet"ten sonra, izin
     gerekmeyen yerde ise hemen kodda açılır.
   - Reklam varsa önce UMP formu (Bölüm 8.3) gelir ve cevabı `setConsent`
     ile aktarılır. Reklam yoksa uygulama onboarding'de kendi kısa ekranını
     gösterir: ne, neden ölçülüyor; "Kabul et" ve "Reddet" eşit
     görünürlükte, hiçbir şey önceden seçili değil.
   - Cevap, tarihi ve metin sürümüyle saklanır, Ayarlar'dan her an
     değiştirilebilir ve "hayır" kişiye hiçbir özellik kaybettirmez.
   - "Evet"ten önce hiçbir event, kullanıcı özelliği ya da kullanıcı id'si
     gönderilmez. Kullanıcı id'si olmayan çökme raporları, gizlilik
     politikası bunu yazıyorsa baştan çalışabilir; kullanıcı id'si (Bölüm
     14.3) izne bağlıdır.
   - Pazarlar ve metin hukuki bir karardır: Claude önerir, kullanıcı onay
     turunda onaylar.

## 15. Test, Git, Repo ve Sürümleme Kuralları (KESİN)

1. Domain katmanındaki use case'ler ve kritik iş kuralları için unit test
   yazılır. Base yapılar test edilebilir tasarlanır. Durumların, önce edge
   ve negatif olanlar, nasıl seçildiği: Bölüm 19.
2. Commit'ler Conventional Commits formatında, İngilizce atılır. Scope,
   değişen uygulama ya da alandır: `feat(mobile): …`, `fix(panel): …`,
   `feat(web): …`, `feat(supabase): …` (migration), `docs: …`,
   `chore(release): …`, `ci: …`. Birden fazla uygulamayı etkileyen bir
   özellik, uygulama bazında ayrı commit'lere bölünür. Bu sayede her
   uygulamanın geçmişi ve sürüm farkı temiz okunur.
3. HER iş/özellik tamamlandığında, yapılan işi doğru ve anlaşılır şekilde
   özetleyen bir commit MUTLAKA atılır. Commit mesajı işin ne yaptığını
   net anlatır (ör. `feat(mobile): add Google and Apple sign-in flow`).
   Anlamlı iş parçaları ayrı commit'lenir; dev bir "tüm proje" commit'i
   atılmaz. Birbiriyle ilgisiz değişiklikler aynı commit'e konmaz.
4. Repo yapısı — TEK repo, uygulama başına ayrı sürüm:
   ```
   <proje>/
   ├── apps/mobile/          Flutter (pubspec sürümü, fastlane/, CHANGELOG.md)
   ├── apps/panel/           React + Vite (package.json sürümü, CHANGELOG.md)
   ├── apps/web/             Landing/site (package.json sürümü, CHANGELOG.md)
   ├── packages/             paylaşılan TS paketleri (ör. supabase-types)
   ├── supabase/             ORTAK şema: migrations/, functions/
   ├── hub/ docs/ PLAN.md TODO.md CLAUDE.md
   ├── scripts/release/      release ve sürüm farkı scriptleri
   ├── .github/workflows/    ci.yml + deploy-<app>-*.yml + keepalive
   ├── release.sh            tek release girişi
   ├── package.json + pnpm-workspace.yaml   (pnpm workspace: panel + web + packages)
   └── .gitignore .gitattributes
   ```
   - İskelet skill'in `assets/repo/` klasöründen kurulur. Yalnızca
     kullanıcının istediği uygulamalar oluşturulur; örneğin web yoksa
     `apps/web` ve onun workflow'u eklenmez.
   - Node tarafı pnpm workspace kullanır. Supabase'den üretilen TS tipleri
     `packages/supabase-types`'ta tek yerde tutulur, panel ve web ortak
     kullanır.
5. Sürümleme (SemVer):
   - Mobil sürüm `apps/mobile/pubspec.yaml`'dan (`x.y.z+build`), panel ve
     web sürümü kendi `package.json`'larından okunur. Sürümler birbirinden
     bağımsızdır.
   - Kırıcı değişiklik → major, yeni özellik → minor, düzeltme → patch.
   - Sürüm numarasını yalnızca `release.sh` değiştirir; elle değiştirilmez.
6. TAG'LER (KESİN): her yayın bir annotated tag'dir —
   `mobile/vX.Y.Z`, `panel/vX.Y.Z`, `web/vX.Y.Z`.
   - Tag'i yalnızca `release.sh` atar ve bunu yalnızca store yüklemesi ya
     da build başarılı olduktan sonra yapar. Tag mesajı o sürümün
     CHANGELOG bölümüdür (`git show mobile/v1.2.0`).
   - Tag, main ile birlikte TEK ATOMİK push'la GitHub'a gönderilir
     (`git push --atomic origin main <tag>`).
   - Tag'ler DEĞİŞMEZ: silinmez, taşınmaz, force-push yapılmaz. Hatalı bir
     sürüm yeni bir patch sürümle düzeltilir.
7. YEDEKLEME — her tag bir GitHub Release'tir:
   - Mobil: `release.sh` o release'te yüklenen AAB/IPA'yı ekler. Test
     sürümleri pre-release olarak işaretlenir; `promote` sonrası "latest"
     yapılır.
   - Web/panel: deploy workflow'u `dist.zip`'i ekler.
   - Böylece yayınlanan HER sürümün hem kaynağı (tag) hem ikili dosyası
     (release asset'i) GitHub'da saklanır.
   - Release dosyalarının (keystore, store anahtarları) şifreli yedeği
     repodadır; kurtarma anahtarı repo dışında, kullanıcıdadır (Bölüm 12.5).
8. Sürümler arası fark:
   - `./release.sh changes <app>`: son iki sürüm arasındaki commit'ler,
     dosya özeti ve CHANGELOG notları.
   - `./release.sh changes <app> <eski-tag> <yeni-tag>`: belirli bir
     aralık. `HEAD` verilirse son sürümden bu yana yapılanlar görülür.
   - Mobil ve panel farkına ortak `supabase/` değişiklikleri de dahildir.
   - Komutlar `docs/RELEASE.md`'de belgelenir.
9. Branch stratejisi — trunk-based:
   - `main` her zaman yayınlanabilir durumdadır. Claude küçük ve anlamlı
     commit'lerle çalışır. Riskli ya da uzun işler kısa ömürlü bir
     `feat/<konu>` branch'inde yapılır ve CI geçtikten sonra main'e
     alınır.
   - main'e force-push yapılmaz. Release yalnızca temiz bir main'den ve
     origin/main'i içeren bir HEAD'den alınır; script bunu zorunlu tutar.
   - GitHub'da main için branch koruması (force-push/silme yasağı, CI
     zorunlu) önerilir. Claude bunu kurulum paketinin parçası olarak (Bölüm
     16.7) `gh api` ile ayarlar; GitHub bunu private repolarda yalnızca ücretli
     planlarda sunduğundan ücretsiz planda bunun yerine
     `docs/DECISIONS.md`'ye yazılır.
10. GitHub reposu kickoff'ta, kurulum paketinin ilk maddesi olarak
   oluşturulur: `gh repo create <ad> --private --source . --push`. `gh`
   yoksa Claude kurar; giriş yapmak kullanıcınındır. Repo bağlanana kadar
   tag'ler yerelde birikir; bağlanınca `git push --atomic origin main
   --tags` ile gönderilir.

## 16. CLAUDE.md ve Dokümantasyon Kuralları (KESİN)

1. CLAUDE.md bir İNDEKS ve YÖNLENDİRME dosyasıdır, ansiklopedi DEĞİLDİR.
   Claude Code bu dosyayı her session'da tamamen okur; şişmiş bir
   CLAUDE.md her oturumun context'ini yakar, yavaşlatır ve kaliteyi
   düşürür. Bu yüzden:
   - CLAUDE.md KESİNLİKLE 400 satırı geçemez. Bu sınır 300 satır dosya
     kuralı gibi mutlaktır; aşılırsa içerik `docs/` altına bölünür.
   - CLAUDE.md'de yalnızca şunlar bulunur: session başlangıç prosedürü,
     proje özeti (1 ekran), araç durumu tablosu, kuralların 10-15
     satırlık ÖZETİ + `docs/RULES.md`'ye referans, ve her konu için
     "detay şu dosyada" yönlendirmeleri.
   - Detay taşıyan HER ŞEY ayrı .md dosyasına gider ve CLAUDE.md'den
     REFERANSLA gösterilir. Bir bölüm 20 satırı aşıyorsa CLAUDE.md'de
     kalmaz, kendi dosyasına taşınır.
2. Kuralların tamamı (bu doküman) `docs/RULES.md` dosyasına yazılır ve
   HER ZAMAN güncel tutulur; CLAUDE.md ona "tüm kurallar için
   docs/RULES.md'yi oku — KESİNDİR" yönergesiyle referans verir.
3. Standart dokümantasyon yapısı (her biri gerektiğinde oluşturulur,
   CLAUDE.md'den referanslanır):
   - `docs/RULES.md` — kuralların tamamı
   - `docs/ARCHITECTURE.md` — katmanlar, klasör yapısı, base yapılar,
     ortak component listesi
   - `docs/DB_SCHEMA.md` — DB şeması DUMP gibi eksiksiz: tablolar,
     kolonlar, tipler, ilişkiler, index'ler, RLS politikaları. Şema her
     değiştiğinde güncellenir. Migration'lar `supabase/migrations/`
     altında SQL olarak versiyonlanır.
   - `docs/AUTH.md`, `docs/PUSH.md`, `docs/MONETIZATION.md` (reklam +
     RevenueCat), `docs/ANALYTICS.md` (event tablosu), `docs/RELEASE.md`
     (release süreci + key path'leri), `docs/CICD.md`, `docs/ADMIN_PANEL.md`,
     `docs/DECISIONS.md` (karar günlüğü: tarih — karar — gerekçe),
     `docs/ASO.md` (ad/id kararı, kelime tabloları, metinler, görsel
     mesajları, deneyler, ASO günlüğü), `docs/SEO.md` (kelime-sayfa
     eşlemesi, Lighthouse sonuçları, Search Console notları), `docs/OPS.md`
     (yayın sonrası operasyon kurulumu ve otonomi seviyesi, Bölüm 18),
     `docs/PRODUCT.md` (başlangıç cevapları: fikir, hedef kitle, v1
     kapsamı, yığın seçimleri), `docs/design/` (tasarım brief'i ve
     onaylanan tasarım linkleri, Bölüm 3.6), `docs/TESTING.md` (test
     seviyeleri ve edge/negatif kataloğu, Bölüm 19), `docs/STORE_FACTS.md`
     (tarihli store gereksinimleri), `docs/SECURITY.md` (tehditler,
     anahtarların bitiş tarihli listesi — asla değerleri değil, Bölüm 20)
   - Gerekirse yeni konu için yeni dosya açılır; CLAUDE.md'ye referansı
     eklenir. Ana kural: bilgi TEK yerde yaşar, başka yerden referansla
     gösterilir — aynı bilgi iki dosyaya kopyalanmaz.
   - Bu dosyalar da 300 satır kuralına tabidir; aşarsa alt dosyalara
     bölünür (ör. `docs/db/tables-users.md`, `docs/db/rls.md`) ve üst
     dosya indeks olur.
   - TEK İSTİSNA: `docs/RULES.md`. Skill'deki kural dokümanının BİREBİR
     kopyasıdır; bölünmez, kısaltılmaz, yeniden düzenlenmez (kopya
     olduğu için skill ile senkronu bozulmasın). Tamamı her seferinde
     okunmaz; yapılacak işe ait bölüm "Bölüm N" başlığından bulunup
     okunur.
4. Yeni açılan session, CLAUDE.md'yi okuyup hangi bilginin hangi dosyada
   olduğunu bilmeli; ancak o session'ın işi için gereken dokümanları
   açmalıdır (hepsini değil). Öğrenilen her önemli bilgi ilgili docs
   dosyasına eklenir; CLAUDE.md'ye yalnızca yönlendirme değişirse
   dokunulur.
   YORUM KURALI: Bu dokümanın her yerinde geçen "CLAUDE.md'ye işlenir"
   ifadesi, "ilgili docs/ dosyasına yazılır ve CLAUDE.md'den referansla
   gösterilir" anlamındadır. Hiçbir madde, detayın CLAUDE.md'nin
   kendisine yazılması olarak yorumlanmaz.
5. Yapılacak işler dosyası (TODO.md) ZORUNLUDUR:
   - Repo kökünde `TODO.md` tutulur; daha sonra yapılacak, ertelenen,
     yarım kalan veya bilinçli olarak sonraya bırakılan HER iş buraya
     DETAYLI yazılır: işin ne olduğu, neden ertelendiği, hangi
     dosyaları/bölümleri ilgilendirdiği, varsa bağımlılıkları ve öncelik
     düzeyi (yüksek/orta/düşük).
   - Kayıtlar, bağlamı olmayan bir session'ın okuyup işi anlayabileceği
     netlikte yazılır (faz tanımı kuralıyla aynı mantık — bkz. Bölüm 17.3).
   - HER yeni session başında CLAUDE.md ile birlikte TODO.md de OKUNUR ve
     bana "şu işler eksik/bekliyor" diye kısaca hatırlatılır (öncelik
     sırasıyla). Bu hatırlatma yapılmadan yeni işe başlanmaz.
   - Bir iş tamamlandığında TODO.md'den SİLİNİR (silme, işi tamamlayan
     commit ile birlikte yapılır); dosyada asla bitmiş iş birikmez.
   - Bir iş sırasında yeni bir eksik fark edilirse (ör. "bu ekranın
     tablet düzeni yapılmadı") hemen TODO.md'ye eklenir; akılda tutulmaz.
   - CLAUDE.md'de TODO.md'ye açık bir referans bölümü bulunur
     ("Bekleyen işler için TODO.md'yi oku" yönergesiyle), böylece dosyayı
     bilmeyen bir session bile CLAUDE.md üzerinden ona ulaşır.
6. PROJE MERKEZİ (`hub/`) ZORUNLUDUR — plan ve kullanıcıdan beklenenler
   için yerel, canlı bir web arayüzü. Kurulum ve kullanım ayrıntıları
   `hub/README.md` dosyasındadır; ilgili iş yapılmadan önce okunur.
   - Kurulum: skill'in `assets/project-hub/` klasörü (examples/ hariç)
     projeye `hub/` olarak kopyalanır, `hub/config.json` yazılır.
     Bağımlılığı yoktur: `node hub/server.mjs --open`. Claude sunucuyu arka
     planda kendisi başlatır ve linki kullanıcıya verir.
   - PLAN EKRANI: PLAN.md ve docs/plan/phase-XX dosyalarını canlı okur
     (ayrı kopya tutulmaz). Faz durumları, kriter ilerlemesi, paralel
     gruplar, kalan süre ve faz detayları kullanıcıya buradan görünür. Bu
     yüzden PLAN.md ve faz dosyaları `hub/README.md`'deki biçime uyar ve
     faz dosyasındaki bitti kriterleri İŞ İLERLEDİKÇE işaretlenir.
   - İHTİYAÇ MERKEZİ: projenin her dış ihtiyacı bir `hub/needs/<id>.json`
     kaydıdır. Kayıt, yalnızca kullanıcının yapabileceğine dair bir gerekçe
     (`onlyUser`, Bölüm 16.7) taşımıyorsa CLAUDE'UNDUR. Kullanıcı yalnızca
     gerekçeli kayıtları görür, formu doldurup gönderir; çalışma bu sırada
     durmaz.
   - Her kayıt, kullanıcıyı hiç bağlamı yokmuş gibi yönlendirir: ne
     gerektiği, neden gerektiği, hangi faz(lar)ı ve işleri beklettiği,
     ön koşullar, ADIM ADIM nereden bulunacağı (menü yolu + doğrudan link),
     kopyalanacak değerler, tuzaklar ve biçim doğrulamalı form alanları.
     Yazım kalitesi kuralları `hub/README.md`'dedir ve KESİNDİR.
   - ÖNCEDEN: plan onaylandığında fazların öngörülebilen tüm dış ihtiyaçları
     listelenir. Claude kendininkilere hemen başlar. Kullanıcının adımları,
     gerekçe başına bir tane olmak üzere olabildiğince az kayda toplanır ve
     `phases` alanıyla fazlara bağlanır: tüm girişler bir arada, tüm
     sözleşmeler bir arada. Böylece kullanıcı ilk faz gelmeden işini tek
     oturuşta bitirir.
   - Kullanıcı için eklenen her kayıt çalışma çıktısında AÇIKÇA duyurulur:
     "İhtiyaç Merkezi'ne ekledim: <başlık> — <link>" formatında tek satır.
     Sessizce eklenmez.
   - HER FAZ GEÇİŞİNDE (ve her session başında) `node hub/server.mjs
     --status` çalıştırılır. Claude'un kendi açık kayıtları yapılır;
     gönderilmiş olanlar `hub/README.md`'deki akışla işlenir: gösterilmeden
     yerine konur (Bölüm 16.8), gerçek bir çağrıyla kanıtlanır, kayıt
     `processed` (ya da düzeltme gerekçesiyle `rejected`) yapılır, inbox
     temizlenir, bloklanan iş GERİYE DÖNÜK tamamlanır, ilgili TODO.md kaydı
     kapatılır.
   - Güvenlik: değerler yalnızca `hub/inbox/` altına yazılır (kendi
     .gitignore'u ile repoya girmez) ve işlendikten sonra silinir. Claude o
     klasörü asla açmaz. Kayıt dosyaları, commit'ler, loglar ve sohbet çıktısı değer İÇERMEZ.
     Sunucu yalnızca 127.0.0.1'den, oturum token'ı ile erişilebilir.
   - Bloklanan iş TODO.md'de de izlenir ve kayıt id'sine referans verir
     ("hub: play-service-account"); iki taraf birbirini gösterir.
   - CLAUDE.md'de Proje Merkezi'ne açık referans bulunur; session başı
     hatırlatmasında bekleyen kayıtlar link ile "senden şunlar
     bekleniyor" diye özetlenir.
7. CLAUDE YAPAR. Her dış adım Claude'undur: önce bir CLI ile (gh, firebase,
   flutterfire, supabase, gcloud, xcrun, API anahtarıyla fastlane), sonra
   bağlı bir MCP ile, sonra kullanıcının giriş yapmış tarayıcısında Chrome
   MCP ile. Kullanıcıya bir adım ancak `hub/SECRETS.md`'deki `onlyUser`
   listesinden bir gerekçeyle kalır; `hub/server.mjs --status` başkasını
   reddeder.
   - Sormadan: salt okunur ve yerel işler — konsollardan ID ve ayar okumak
     (Bölüm 12.8'deki hesap kontrolünden sonra), araç kurmak, anahtar ve
     şifreleri yerelde doğrudan dosyaya üretmek ve proje dışında hiçbir şeyi
     değiştirmeyen CLI çağrıları.
   - KURULUM PAKETİ — bütün proje için tek "evet". Claude planlarken
     kullanıcının hesaplarında bir şey oluşturan ya da değiştiren her şeyi
     TEK numaralı listede toplar ve onay turunda gösterir: projeler,
     uygulamalar ve kaynaklar (Firebase, Play Console, App Store Connect,
     AdMob, RevenueCat, Supabase, DNS, GitHub), erişim anahtarları (her biri
     adı ve yetkileriyle), indirilecek anahtar dosyaları (her biri
     kaynağıyla), konsol formları. "Evet"ten sonra Claude hepsini bir daha
     sormadan yapar. Liste ve tarih `docs/DECISIONS.md`'ye yazılır; sonraki
     bir oturumda onay yeniden gerekirse listenin kalanı tek mesajda
     onaylatılır. Sonradan çıkan bir adım sonraki listeye eklenir, asla tek
     başına sorulmaz.
     Koşullar ve beyanlar metinleriyle aynı listede durur ve ancak onlara
     verilen açık bir "evet"ten sonra kabul edilir.
   - ONAY, İŞİ DEVRETMEK DEĞİLDİR. "Kullanıcının onayı gerekiyor", "gizli bir
     değer", "yalnızca bir kez gösteriliyor" ya da "yalnızca hesap sahibi
     oluşturabilir", işi kullanıcıya bırakmanın gerekçesi DEĞİLDİR. Claude
     onayı pakette alır, sonra anahtarı kullanıcının açık oturumunda kendisi
     oluşturur.
   - Yalnızca kullanıcı: giriş yapmak, şifreler, 2FA ve passkey'ler; hesap
     açmak; ödemeler ve fiyatlar; kimlik, vergi, banka ve şirket doğrulaması;
     sözleşmeler ve yasal beyanlar; CAPTCHA; üçüncü taraf bir web formuna
     gizli değer yazmak ya da yüklemek; fiziksel cihazlar; yalnızca onun
     bildiği bilgiler. Bir işin yalnızca bir parçası onunsa kayıt o parçayı
     içerir, gerisini Claude yapar: hesabı o açar ve öder, anahtarı Claude
     oluşturur. Dosyalar hazır, doğru sayfa açıktır; iş birkaç tıklamadır.
   - Bir kayıt "erişim yok" demeden önce en az iki yol denenmiştir ve `why`
     bunları yazar.
   - Claude'un kendi tamamladığı kayıtlar, ne yapıldığını anlatan bir notla
     (asla değer değil) `processedBy: "claude"` olarak işaretlenir. Böylece
     hub kullanıcı adına neyin halledildiğini gösterir ve iş gerekirse elle
     yeniden yapılabilir.
8. GİZLİ DEĞERLERİ GÖRMEDEN TAŞIMAK. Claude kullanıcıdan asla anahtar, şifre
   ya da token istemez. Kendisi de hiçbirini yazdırmaz, yazmaz, açmaz, ekran
   görüntüsünü almaz. Her gizli değeri `hub/secret.mjs` ile taşır; her
   servisin tarifi `hub/SECRETS.md`'dedir ve ilk anahtardan önce okunur.
   - En iyisi hiç gizli değer olmamasıdır: aracın zaten açık oturumu, bir
     açık anahtar, kısa ömürlü CI erişimi. İkincisi: Claude değeri bu
     bilgisayarda üretir.
   - Olmazsa değer CLI'dan, indirmeden ya da konsolun kendi Kopyala
     butonundan `hub/inbox/`'a, oradan hedefine gider. Araç yalnızca
     "kaydedildi, biçim doğru" der. Maskeli önizlemeyi, yanlış biçimi, iki
     alanda aynı değeri ve git'in commit'leyeceği hedefleri reddeder; değeri
     kullanan komutların çıktısında da onu gizler.
   - İndirilmesi gereken dosyayı da (`.p8`, servis hesabı JSON'u, OAuth
     istemcisi, sertifika) Claude indirir; yalnızca sağlayıcının kendi
     konsolundan ve kurulum paketinde adı yazılarak. İndirme tamamlanana
     kadar bekler; araç dosyayı indirilenler klasöründen taşır.
   - Her anahtar çalıştığını kanıtlamak için bir kez kullanılır. Sonra inbox
     temizlenir.
   - `.claude/settings.json` (iskeletten gelir) inbox'ın, `.env`'in ve anahtar
     dosyalarının okunmasını engeller. Claude bu kuralları asla gevşetmez ve
     kendi izinlerini asla genişletmez.
   - Sohbette, bir logda ya da commit'te görünen değer sızmış sayılır: Claude
     bunu hemen söyler, değeri iptal eder ve yenisini oluşturur.

## 17. Çalışma Şekli (KESİN)

0. İLK İŞ — CLAUDE.md oluşturulur: Proje session'ında yapılacak ilk iş,
   başka HİÇBİR işe (soru sorma dahil) geçmeden önce bu dokümandaki tüm
   kuralların docs/RULES.md'ye yazılması, ona referans veren indeks
   niteliğinde KISA bir CLAUDE.md (Bölüm 16.1), boş TODO.md ve Proje
   Merkezi'nin (hub/, Bölüm 16.6) kurulmasıdır. Sıralama kesindir:
   1) `git init -b main`; docs/RULES.md + CLAUDE.md (indeks) + TODO.md +
      hub/ oluştur; ilk commit'i at; Proje Merkezi sunucusunu başlatıp
      linki ver
   2) Başlangıç görüşmesini yap (Bölüm 17.8–17.9): en fazla tek kısa tur;
      cevapları ve varsayılanları docs/PRODUCT.md ve docs/DECISIONS.md'ye
      yaz, CLAUDE.md'yi güncelle
   3) Seçilen yığın için araç (MCP/CLI) kontrolü yap — bkz. Bölüm 17.0.1
   4) Monorepo iskeletini kur (Bölüm 15.4 — `assets/repo/`): release
      script'leri, workflow'lar, ayarlar ve dokümanlar. Henüz hiçbir uygulama
      oluşturulmaz; çünkü `flutter create`, Firebase ve mağazalar onaylı
      paket adını ister
   5) Araştır, sonra TEK onay turu: ad ve paket adı, ASO kelimeleri,
      reklam ve push planları, SEO kelimeleri (her biri yalnızca ilgiliyse),
      bağımlılık grafiğiyle faz planı, Claude'un kullanıcı adına verdiği
      kararlar ve kurulum paketi (Bölüm 16.7, 17.8); "soru sorulmasın"
      modunda store hesapları ve Claude Design canvas'ı da (Bölüm 17.7)
   6) Onaylanan planı PLAN.md indeksi + her biri test matrisli (Bölüm 19)
      docs/plan/phase-XX dosyaları olarak yaz; kurulum paketini private
      GitHub reposundan (Bölüm 15.10) başlayarak uygula; seçilen uygulamaları
      onaylı ad ve paket adıyla oluştur; yalnızca gerçekten kullanıcının olan
      işler için kayıt aç (Bölüm 16.6–16.8); commit'le (Bölüm 17.3.3)
   7) İşe başla — Claude Design seçildiyse arayüz fazları ancak tasarım
      onayından sonra başlar (Bölüm 3.6)
   Bu sıra, session erken kesilse bile kuralların kalıcı olmasını garanti
   eder. CLAUDE.md oluşturulmadan tek satır proje kodu yazılmaz.
0.1. Araç (MCP/CLI) kontrolü ZORUNLUDUR: yığın seçildikten sonra,
   ihtiyaç duyduğu araçların mevcut ve çalışır olup olmadığı kontrol
   edilir:
   - Backend araçları: Supabase için Supabase MCP + Supabase CLI
     (self-hosted Supabase'te MCP bir SSH tüneliyle); Firebase backend
     için Firebase CLI.
   - Firebase CLI + FlutterFire CLI: HER ZAMAN — Analytics, Crashlytics,
     FCM ve (seçildiyse) Hosting için (`firebase --version`,
     `flutterfire --version` ve oturum durumu kontrol edilir).
   - Chrome MCP (tarayıcı otomasyonu): Claude'un yaptığı konsol işleri
     (Bölüm 16.7), admin panel ve web sitesinin gerçek tarayıcıda test
     edilmesi ve AdMob/RevenueCat/store panellerinde doğrulama için. Store
     konsollarında her işlemden önce hesap doğrulanır, birden fazla hesap
     varsa kullanıcıya sorulur (Bölüm 12.8).
   - RevenueCat MCP: gelir modelinde satın alma varsa — ürünler,
     entitlement'lar, offering'ler ve deneyler.
   - GitHub CLI (`gh`): repo, Actions secret'ları ve release'ler.
   - Dart ve Flutter MCP sunucusu (`dart mcp-server`): ekranlar yapılırken
     test çalıştırmak, hot reload, çalışma zamanı hataları ve widget ağacı.
   - Claude Design: bu yaklaşım seçildiyse "Design" ve "Design System"
     türleriyle Artifact aracı (Bölüm 3.6).
   Claude eksik komut satırı araçlarını kendisi kurar (Homebrew, npm, `dart
   pub global activate`). Yalnızca kullanıcının yapabileceği işler — giriş
   yapmak, bir MCP sunucusunu bağlamak — hangi aracın ne için gerektiğini
   anlatan birer satırla tek `console-sign-ins` kaydında toplanır. Sonuç tek
   kısa tabloyla raporlanır. Eksik araca bağlı iş uydurulmaz: ihtiyaç
   İhtiyaç Merkezi'ndedir, bloklanan iş TODO.md'dedir ve geri kalan her şeyle
   devam edilir. Mevcut araçlar ve durumları CLAUDE.md'ye işlenir; sonraki
   session'lar oradan okur ve hâlâ eksik bir araç varsa session başında bana
   tekrar hatırlatır.
1. Belirsizlik çözülür, devredilmez. Bir şey net değilse Claude Bölüm
   17.13'teki basamakları iner ve karar verir (Bölüm 17.12). Sorular
   yalnızca başlangıç turunda ve onay turunda (Bölüm 17.8–17.9), Bölüm
   17.7'deki kapılarda ve kullanıcı istediyse faz geçişlerinde sorulur.
2. Onaylı planın içindeki iş için yeniden onay gerekmez. Kullanıcının
   sonradan istediği büyük bir iş için kısa bir plan sunulur ve kurulum
   paketi dahil tek onay alınır; sonra iş sonuna kadar yürür.
3. Fazlandırma kuralı: Projeyi fazlara böldüysen, HER FAZI oldukça detaylı
   yazarsın — çünkü fazları subagent'lar uygulayacaktır ve subagent senin
   kafandaki bağlamı bilmez. Her faz tanımı şunları içerir:
   - Fazın amacı ve kapsamı (ne yapılacak, ne YAPILMAYACAK)
   - Oluşturulacak/değiştirilecek dosyalar ve klasör yapısı
   - Kullanılacak base yapılar, component'ler ve paketler
   - İlgili DB tabloları / API'ler / kanal yapıları
   - Uyulacak kurallar (bu dokümandan ilgili bölüm referanslarıyla:
     300 satır limiti, i18n, tema, back tuşu vb.)
   - Test matrisi: koddan önce yazılan normal, edge ve negatif durumlar ile
     testleri (Bölüm 19)
   - Fazın "bitti" sayılma kriterleri
   - Önceki fazlardan gelen bağımlılıklar ve sonraki faza devredilenler
3.1. KESİŞEN KONULAR faz tanımına SOMUT olarak yazılır — sadece bölüm
   referansı vermek YETERSİZDİR. Ekran/özellik içeren her fazda şu
   kontrol listesi tek tek doldurulur ve İÇERİĞİ faz tanımına açıkça
   yazılır (ilgili değilse "yok" diye belirtilir, sessizce atlanmaz):
   - Analytics event'leri: bu fazda eklenecek event adları,
     parametreleri ve hangi aksiyonda atılacakları LİSTE olarak yazılır
     (Bölüm 14 kapsamına göre).
   - Crashlytics: bu fazın kritik akışlarına eklenecek breadcrumb/
     non-fatal noktaları.
   - i18n: bu fazda eklenecek metin anahtarları ve hangi dillere
     ekleneceği.
   - Back tuşu: bu fazdaki her ekranın back davranışı.
   - Loading / empty / error / offline: bu fazdaki her ekran için bu
     durumların nasıl görüneceği.
   - Reklam: bu fazın ekranlarında reklam var mı; varsa format, yerleşim
     ve premium muafiyeti.
   - Bildirim: bu faz bildirim üretiyor/dinliyor mu; payload route'u ve
     tıklama hedefi.
   - RLS/güvenlik: bu fazın dokunduğu tablolar için politika etkisi.
   - Anahtarlar ve hesaplar: bu fazın neye ihtiyacı var ve kim alacak; Claude
     (tarifiyle) ya da kullanıcı (`onlyUser` gerekçesiyle).
   - Admin panel senkronu: bu faz panelde yönetim ekranı gerektiriyor mu
     (Bölüm 7.6).
   - CLAUDE.md/TODO.md güncellemesi: bu faz sonunda hangi bölümlerin
     güncelleneceği.
   ÖRNEK — "Profil ekranı" fazında yalnızca "profil ekranını yap" yazmak
   YASAKTIR; şu netlikte yazılır: "screen_view(screen_name=profile),
   profile_edit_started, profile_edit_completed, avatar_upload_started/
   completed/failed(error_code) event'leri eklenecek; metin anahtarları
   profile_title, profile_edit_button... en/tr ARB'lere eklenecek; back
   tuşu: kaydedilmemiş değişiklikte uyarı diyaloğu; avatar yükleme R2
   presigned URL akışıyla (Bölüm 13.8); bu ekran reklamsız; panelde
   kullanıcı detayına avatar alanı eklenecek."
3.2. Ana session, subagent çıktısını denetlerken (Bölüm 17.4) bu kontrol
   listesini de doğrular: fazda tanımlı event'ler/metinler/davranışlar
   kodda gerçekten var mı? Test matrisinin her satırının, edge ve negatif
   satırlar dahil, çalışmış ve geçmiş bir testi var mı? Eksikse faz
   TAMAMLANMAMIŞTIR; eksik tamamlatılmadan sonraki faza geçilmez.
3.3. PLAN.md ZORUNLUDUR — plan dosyada yaşar, sohbette değil:
   - Fazlar onaylandıktan sonra plan repoya yazılır ve commit'lenir.
     Plan sohbet mesajı olarak kalmaz; session kesilse bile repodadır.
   - YAPI: `PLAN.md` kökte İNDEKS dosyasıdır (≤200 satır); her fazın
     detaylı tanımı (Bölüm 17.3 ve 17.3.1'deki tüm içerik) AYRI dosyada
     yaşar: `docs/plan/phase-01-<slug>.md`, `phase-02-...`. PLAN.md her
     faza referans verir; faz detayı PLAN.md'ye yazılmaz.
   - PLAN.md indeksi bir tablo içerir — faz no, ad, durum, bağımlılıklar,
     paralel grup, başlangıç, bitiş, süre, dosya linki — ve altında
     istatistik bloğu (Bölüm 17.3.4).
   - Durumlar: `[ ]` bekliyor, `[~]` devam ediyor (hangi alt parça
     çalışıyor notuyla), `[x]` tamamlandı (tarihle), `[iptal]`
     gerekçesiyle. Faz dosyasındaki bitti-kriteri checkbox'ları İŞ
     İLERLEDİKÇE işaretlenir (Proje Merkezi ilerlemeyi bunlardan canlı
     gösterir; paralel fazlarda her subagent yalnızca KENDİ faz dosyasını
     işaretler, PLAN.md'yi yalnızca ana session günceller). Faz
     denetimden geçip tamamlandığında (Bölüm 17.3.2) indeks satırı `[x]`
     yapılır — TODO.md'nin aksine SİLİNMEZ; plan, yol haritası ve
     ilerleme kaydı olarak bütün kalır. Biçim kuralları (sütunlar, durum
     işaretleri, süre birimleri) `hub/README.md`'dedir.
   - Subagent'a görev verilirken faz tanımı ilgili `docs/plan/phase-XX`
     dosyasından verilir — sohbetten özetlenerek değil. Böylece plan ile
     uygulama asla ayrışmaz.
3.4. Faz istatistikleri ZORUNLUDUR: Her faz tamamlandığında PLAN.md
   güncellenir ve kullanıcıya KISA bir istatistik özeti verilir:
   - Bu fazın süresi (başlangıç → bitiş; subagent çalışma süresi ve
     denetim/düzeltme süresi ayrı ayrı).
   - Toplam ilerleme: tamamlanan / toplam faz ve yüzdesi.
   - Tahmini kalan süre: kalan fazların, tamamlanan fazların ortalama
     süresine ve kalan fazların tahmini büyüklüğüne göre hesaplanmış
     kaba tahmini (paralel çalışan gruplar dikkate alınır).
   - Bu fazda TODO.md'ye / İhtiyaç Merkezi'ne eklenen kayıt sayısı ve
     bekleyen ihtiyaç varsa linkiyle hatırlatma.
   - Bu fazın testleri tek satırda: kaç normal, edge ve negatif durum, kaçı
     elle ve buldukları hatalar.
   - Claude'un bu fazda kendi verdiği kararlar, her biri tek satır
     (ayrıntısı docs/DECISIONS.md'de, Bölüm 17.12).
   Özet, karar başına bir satır dışında 5-8 satırı geçmez; detay
   PLAN.md'nin istatistik bloğunda tutulur.
   Plan onaylanırken her faza başlangıç süre tahmini yazılır; gerçekleşen
   süre bunun yanına eklenir ki tahmin kalitesi zamanla iyileşsin.
   - Plan değişirse (faz eklendi/bölündü/kapsam değişti) PLAN.md
     güncellenir ve değişiklik gerekçesiyle commit'lenir; eski faz
     silinmez, "iptal — gerekçe" notu düşülür.
   - HER session başında CLAUDE.md ve TODO.md ile birlikte PLAN.md
     indeksi OKUNUR (faz dosyaları değil — yalnızca çalışılacak fazın
     dosyası açılır); kullanıcıya "şu fazlar bitti, sıradaki şu, kalan
     tahmini süre şu, son baktığından beri verdiğim kararlar şunlar"
     özeti verilir ve kalınan yerden devam edilir.
     CLAUDE.md'de PLAN.md'ye açık referans bulunur.
   - İş bölümü netliği: PLAN.md ana yol haritasıdır; plan dışında
     ortaya çıkan/ertelenen işler TODO.md'ye gider (Bölüm 16.5);
     yayınlanan sürümler CHANGELOG.md'ye yazılır (Bölüm 12.4).
   Faz tanımı, hiçbir ek bağlam olmadan okuyan bir subagent'ın işi eksiksiz
   ve doğru yapabileceği netlikte olmalıdır.
4. Fazlar subagent workflow'ları ile yürütülür: her faz (veya fazın uygun
   alt parçaları) bir subagent'a görev olarak verilir. Ana session
   orkestrasyon, kod review ve fazlar arası bütünlük kontrolünü yapar;
   subagent çıktısı kurallara (mimari, 300 satır, i18n, tema) uygunluk
   açısından denetlenmeden o faz tamamlanmış sayılmaz.
4.1. PARALEL ÇALIŞMA ZORUNLUDUR. Uygulamanın ne zaman biteceğini subagent
   sayısı değil, birbirine bağlı fazların en uzun zinciri belirler; plan bu
   zinciri kısa tutacak şekilde kurulur:
   - Önce sözleşmeler: temel faz küçüktür ve diğerlerinin üzerine kuracağı
     şeyleri verir: domain tipleri ve sahteleriyle (fake) repository
     arayüzleri, DB şeması, tasarım token'ları, router ve i18n iskeleti.
     Ardından ekranlar, backend, admin panel ve web sitesi aynı anda başlar;
     gerçek data katmanı birleşene kadar ekranlar sahtelerle çalışır.
   - Küçük fazlar: faz başına tek özellik, en uzun zincirde en fazla 2 saat
     tahmin. "Mobil uygulama" ya da "tüm ekranlar" asla tek faz değildir.
   - Faz "önceki her şeye" değil, yalnızca gerçekten gerekene bağlıdır.
     Kendi bağımlılıkları birleştiği anda başlar; grup sütunu genel bakış
     içindir, en yavaşı bekleyen bir kapı değildir.
   - Hiçbir şey sona bırakılmaz: store metinleri, yasal sayfalar, release
     kurulumu, SEO, ekran görüntüleri ve güvenlik incelemesi özelliklerin
     yanında yürür ve her faz kendi testini getirir. Son fazda yalnızca
     özellikler arası yolculuklar ve yayın kalır.
   - Dışarıda bekleme süresi olan işler ilk gün başlar: store hesabı
     doğrulaması, yeni kişisel hesaplarda Google'ın kapalı testi, domain,
     banka ve vergi formları.
   - Fazlar ÇAKIŞMAZ: her biri kendi git worktree'sinde, kendi dalında ve
     kendi klasörlerinde çalışır. Ortak dosyalar (router, DI, ARB,
     migration) faz dosyasında yazılır ve ana session birleştirir. Aynı
     dosyayı iki subagent değiştirmez.
   - Biten faz hemen birleştirilir: kapılar (Bölüm 19.9), ikinci bir
     subagent'ın incelemesi, birleştirme, sonra sıradaki fazlar başlar. Ana
     session, başlayabilecek bir faz varken başka bir fazı beklemez.
   - Subagent yalnızca kendi fazının testlerini çalıştırır. Tam build,
     emulator ve simulator ağırdır: bilgisayar herkesi yavaşlatmasın diye
     bunları ana session tek tek çalıştırır.
   - `node hub/server.mjs --status` şimdi başlayabilecek fazları, en uzun
     zinciri ve bölünecek fazları yazar. Kullanıcının zinciri ve beklenen
     süreyi gördüğü onay turundan önce ve her birleştirmeden sonra okunur.
4.2. Fazlar nasıl başlatılır: arka planda, hazır olanların hepsi aynı
   mesajda. Dört ya da daha fazla açık faz varsa ve Workflow aracı
   kullanılabiliyorsa hepsini tek bir workflow yürütür: her faz, kendi
   bağımlılıkları bitince başlayan bir adımdır, incelemesi de sonraki
   adımdır. Kullanıcı, store ya da cihaz isteyen adımlar ana session'da
   kalır. İş 30 dakikadan uzun durduysa (kullanım limiti, uyuyan bilgisayar,
   izin sorusu) nedeni PLAN.md istatistiğine yazılır; böylece sebep
   giderilebilir.
5. Modeller. Kullanıcının prompt'u yazdığı session orkestra şefidir ve
   kullanıcının orada seçtiği modelle çalışır: planlar, sözleşmeleri yazar,
   birleştirir, karar verir; giriş, ödeme ve erişim kuralı kodunu inceler.
   Skill bu modeli asla değiştirmez. Fazları subagent'lar ve workflow
   ajanları yapar:
   - Onların modeli tek bir ayardır: `.claude/settings.json` içindeki
     `CLAUDE_CODE_SUBAGENT_MODEL`. Varsayılan `sonnet`. Her zaman aile adı
     yazılır (`sonnet`, `opus`, `haiku`, `fable`), asla sürüm yazılmaz;
     böylece o ailenin en yeni sürümü kullanılır.
   - Kullanıcı istediği an başkasını seçebilir ("subagent'lar opus olsun");
     Claude ayarı değiştirir ve maliyetin artacağını ya da azalacağını
     söyler. Kullanıcının kendi CLAUDE.md'sinde yazan model önceliklidir.
     Seçim sorulmaz, "Senin yerine karar verildi" altında gösterilir.
   - Aynı ad her Agent çağrısında ve her workflow ajanında `model` olarak da
     verilir: değişen ayar ancak sonraki session'da geçerli olur ve bazı
     yerleşik ajanlar onu dikkate almaz.
   - Her görev tanımı önce okunacak kural bölümlerini yazar (faz dosyasının
     "Kurallar" satırı). Tasarım token'ları, ortak component'ler ve seçilen
     yönün ilk ekranı ana session'da kalır.
6. Sorular EN BAŞTA sorulur ve azdır: kullanıcıya ait kararlar için tek kısa
   tur (Bölüm 17.8) ve geri kalan her şey — plan, adlar, kelimeler, reklam
   yerleşimi, Claude'un verdiği kararlar ve kurulum paketi — için TEK onay
   turu. Cevaplar kaydedildikten sonra (docs/PRODUCT.md, docs/DECISIONS.md,
   CLAUDE.md'den referanslı) iş başlar.
7. Kullanıcı istemedikçe faz geçişlerinde soru sorulmaz; mod CLAUDE.md'ye ve
   docs/DECISIONS.md'ye yazılır:
   - "Soru sorulmasın" (varsayılan; sorulmaz, onay turunda gösterilir):
     kullanıcı planı onayladıktan sonra Claude bir daha soru sormaz; bu yüzden plan en
     baştan eksiksiz yapılır (Bölüm 17.11). Not şöyle düşülür: "Fazlar
     arası soru yok: tüm sorular en başta, planlama sırasında sorulur."
     Kullanıcıya gereken her şey onay turuna alınır; store hesapları
     (Bölüm 12.8) ve Claude Design seçildiyse tasarım onayı (Bölüm 3.6)
     dahil. Kullanıcı ayrılmadan önce Claude yalnızca onun yapabileceği
     işleri listeler, böylece sonra hiçbir şey takılmaz (Claude'un
     kullanacağı CLI'lara ve konsollara giriş, ödemeler, doğrulamalar) ve
     izin modunu hatırlatır: izin soran bir modda çalışma ilk soruda durur.
     Modu kullanıcı seçer (auto mode ya da izin listesi için
     `/fewer-permission-prompts`); Claude asla değiştirmez. Aynı liste, işi
     saatlerce durduran diğer şeyleri de yazar: bilgisayar uyumamalı ve
     prize takılı olmalı; "limit yenilenince otomatik devam et" açık olmalı,
     böylece kullanım limiti işi bitirmez, yalnızca duraklatır.
     Plan sonra SONUNA KADAR kesintisiz yürür; yolda çıkan her şeye Claude
     kendisi karar verir ve bildirir (Bölüm 17.12).
   - "Faz geçişlerinde sorulsun": bir faz ya da paralel grup bittiğinde,
     entegrasyon ve denetimden sonra Claude ortaya çıkan tercih
     kararlarını (kapsam, kullanıcı deneyimi, metinler) soru aracıyla tek
     seferde sorabilir. Cevaba bağlı fazlar bekler; bağımsız fazlar devam
     eder. Faz ortasında asla sorulmaz; subagent'lar kullanıcıya soru
     sormaz.
   İki modda da bir fazda öngörülmeyen ciddi bir engel çıkarsa (süresi dolan
   bir giriş, çelişen gereksinim gibi ilerlemeyi imkansız kılan durumlar) o
   iş atlanmaz, uydurulmaz; ihtiyaç İhtiyaç Merkezi'ne yazılır
   (Bölüm 16.6), iş TODO.md'ye bağlanır ve araç/bilgi gerektirmeyen
   işlerle devam edilir. Yalnızca projenin TAMAMI bloklandıysa bana
   sorulur ve durum gerekçesiyle açıklanır. İki güvenlik kapısı iki modda
   da kalır: belirsiz bir hesapta store işi yapılmaz (Bölüm 12.8) ve
   Claude Design seçildiyse tasarım onayından önce arayüz kodu yazılmaz
   (Bölüm 3.6). "Soru sorulmasın" modunda ikisi de onay turunda netleşir;
   yine de biri ortaya çıkarsa yalnızca etkilenen iş İhtiyaç Merkezi
   kaydı olarak bekler, gerisi devam eder.
8. Başlangıç kararları. Claude karar verir, kullanıcı düzeltir. Bir soru
   ancak karar kullanıcınınsa, sonradan geri alması pahalıysa VE fikir onu
   cevaplamıyorsa sorulur. Cevaplar `docs/PRODUCT.md`'ye, kararlar
   `docs/DECISIONS.md`'ye yazılır; ikisi de CLAUDE.md'den referanslanır:
   - Sorulanlar, en fazla dört soruluk TEK turda: backend (Bölüm 13.11);
     gelir modeli (Bölüm 8.11); web varlığı ve admin panel (Bölüm 6, 7.1);
     diller ve hedef ülkeler (Bölüm 2.5, 11.4).
   - En fazla dört soruluk ikinci tur ancak bir cevap makul varsayılanı
     olmayan bir şey açarsa yapılır: self-hosted Supabase'in sunucusu,
     kullanıcının kendi API'sinin yığını, çocuklara yönelik bir fikir, sağlık
     ya da para gibi düzenlemeye tabi bir alan, mevcut bir marka ya da
     tasarım.
   - Geri kalan her şey bu tablodaki varsayılanı alır ve SORULMAZ:

   | Karar | Varsayılan |
   |---|---|
   | Platformlar | iOS + Android |
   | Admin panel girişi | Google, bir yönetici e-posta listesiyle sınırlı (Bölüm 5.4) |
   | Web ve panelin hosting'i | kullanıcının hosting'i yoksa Firebase Hosting (Bölüm 7.3) |
   | Backend bölgesi | ana pazara en yakın (Bölüm 13.11) |
   | Hesaplar | önce misafir modu, giriş yalnızca hesap özellikleri için (Bölüm 5.7) |
   | Ekranlar | telefon için tasarlanır, her boyutta çalışır (Bölüm 4.8) |
   | Dosya depolama | kullanıcılar dosya saklıyorsa R2, yoksa hiç (Bölüm 13.8) |
   | Varsayılan dil | global uygulamada İngilizce, tek ülkede o ülkenin dili (Bölüm 2.5) |
   | Hedef kitle | genel, çocuklara yönelik değil (Bölüm 8.12) |
   | Push bildirimleri | uygulamanın söyleyecek değerli bir şeyi varsa evet (Bölüm 9.5) |
   | Marka, ad, renkler | Claude önerir, kullanıcı onay turunda seçer (Bölüm 8.4) |
   | Tasarım yaklaşımı | varsa Claude Design, yoksa kodda (Bölüm 3.5) |
   | v1 kapsamı | ana değeri veren en küçük küme; gerisi "sonra" diye listelenir |
   | Fazlar arası soru | yok (Bölüm 17.7) |
   | Subagent'ların modeli | en yeni Sonnet; ana session kullanıcının modelinde kalır (Bölüm 17.5) |
   | Yayın sonrası operasyon | ilk production yayınından sonra önerilir (Bölüm 18) |

   - Onay turu, Claude'un araştırmasından sonra, tek mesajda: benzersizlik
     kontrolü yapılmış uygulama adı ve paket adı adayları (Bölüm 8.4,
     11.1); ASO kelimeleri; reklam yerleşim planı (yalnızca reklam varsa —
     Bölüm 8.5); push stratejisi (yalnızca push varsa — Bölüm 9.5); SEO
     kelimeleri (yalnızca web sitesi varsa — Bölüm 10.4); faz planı (Bölüm
     17.3); "Senin yerine karar verildi": kullanılan her varsayılan,
     gerekçesi ve sonradan değiştirmenin maliyetiyle; kurulum paketi (Bölüm
     16.7); yalnızca kullanıcının yapabileceklerinin kısa listesi; "soru
     sorulmasın" modunda ayrıca store hesapları ve Claude Design canvas'ı
     (Bölüm 17.7). Tek soruyla kapanır: hepsini onayla ya da değişiklikle
     onayla. Birden fazla store hesabı varsa yanında, adıyla cevaplanan
     ikinci bir soru olur (Bölüm 12.8).
   - Asla sorulmaz: kullanıcının zaten söyledikleri; zorunlu parçalar
     (Firebase Analytics + Crashlytics, i18n, testler, release otomasyonu);
     Claude'un kendisinin öğrenebileceği bilgiler (boş adlar, müsait alan
     adları, plan sınırları, hesap ID'leri); devam edip etmeyeceği.
   ERİŞİM BİLGİLERİ (şifreler, API key'ler, token'lar, anahtar dosyaları) ne
   sohbette ne formda İSTENİR: Claude onları görmeden kendisi alır (Bölüm
   16.8).
9. Başlangıç görüşmesi yöntemi:
   - Sormadan önce Claude, kullanıcının fikrinde ve mesajlarında zaten
     bulunan her cevabı çıkarır ve onları asla yeniden sormaz. Kullanıcı
     "sen karar ver" dediyse ya da soracak bir şey kalmadıysa tur hiç
     yapılmaz.
   - Sorular, varsa yapılandırılmış soru aracıyla sorulur (Claude Code:
     AskUserQuestion): her birinde 2–4 seçenek, en iyi pratik seçenek ilk
     sırada ve "(Önerilen)" işaretli, her seçeneğin ne anlama geldiği ve
     maliyeti tek satırda. Araç yoksa önerilen varsayılanla numaralı bir
     liste. Serbest metin her zaman mümkündür.
   - Yalnızca ilgili olan sorulur. Web sitesi yok → hosting, SEO ya da
     landing sorusu yok; backend yok → panel, bölge ya da hesap sorusu yok;
     reklam yok → reklam sorusu yok.
   - Önerilen seçenekler ve varsayılanlar bu dokümanın kurallarına ve güncel
     store politikalarına uyar; her zaman "Önerilen"i seçen bir kullanıcı da
     eksiksiz ve uyumlu bir proje alır.
   - Bir başlangıç sorusu cevapsız kalırsa Claude önerilen seçenekle devam
     eder, bunu bir kez söyler ve "Senin yerine karar verildi" altına yazar.
     Bu, onay turuna asla uygulanmaz: açık bir "evet" olmadan kullanıcının
     hesaplarında hiçbir şey oluşturulmaz ya da değiştirilmez.
10. Konuşma dili: Claude kullanıcıyla HER mesajda kullanıcının dilinde
   konuşur — sorular ve soru aracının seçenek etiketleri, planlar,
   özetler, durum raporları, İhtiyaç Merkezi kayıtları ve hub — skill
   dosyaları, araç çıktıları ya da subagent raporları İngilizce olsa bile.
   Dil, kullanıcının kendi yazdıklarından ya da oturumun ayarlı yanıt
   dilinden alınır; yine de belli değilse (ör. komut hiç metin olmadan
   çalıştırıldıysa) Claude bir kez, iki dilde sorar. Dil CLAUDE.md'ye
   yazılır ("Konuşma dili: …"), böylece sonraki her session onu korur;
   yalnızca kullanıcı isterse değişir.
11. Her plan, cevaplar ne olursa olsun şunları içerir: Firebase Analytics
   ve Crashlytics'in iki platformda doğrulandığı temel altyapı fazı (Bölüm
   14.1), seçilen tüm diller için i18n iskeleti, tasarım token'larından
   tema, router, hata yönetimi ve zorunlu güncelleme (Bölüm 4.4); yasal
   sayfalar (Bölüm 6.5); gizlilik beyanları, analitik izni
   (Bölüm 14.11) ve privacy manifest (Bölüm
   8.9); hesap varsa hesap silme (Bölüm 5.5); her dil için store
   listeleri, ekran görüntüleri ve release otomasyonu (Bölüm 11, 12); store
   formları ve çalışan bir inceleme erişimi (Bölüm 8.15); davranış içeren her
   fazda dolu bir test matrisi (Bölüm 19); yayından önceki güvenlik fazı
   (Bölüm 20); ve Claude Design seçildiyse tasarım fazı ve onay kapısı (Bölüm
   3.6). Bunlardan biri eksik olan plan eksiktir ve sunulmadan önce
   düzeltilir. Plan sunulmadan önce Claude her fazı tek tek gözden geçirir
   ve fazın doğurabileceği her kararı netleştirir: ya gerekçesiyle faz
   dosyasına yazar ("Önceden verilen kararlar") ya da onay turuna taşır.
   Sonradan soru gerektirecek bir plan eksiktir.
12. Yoldaki kararlar (her modda): planın netleştirmediği bir şey çıktığında
   Claude beklemek yerine kendisi karar verir:
   - Nasıl: önce bu kural setine ve onaylanan plan ile tasarıma uyan
     seçenek; sonra resmi platform, store ve kütüphane rehberleri; sonra
     geri alması en kolay, kullanıcı verisi ve store incelemesi için en
     güvenli seçenek; sonra docs/DECISIONS.md'deki önceki kararlarla
     tutarlılık; sonra ihtiyacı karşılayan en basit seçenek.
   - Asla tek başına değil: para harcamak, yasal metinler ve gizlilik
     beyanları, geri alınamayan her şey (production ya da kullanıcı
     verisini silmek, production'a yayınlamak, paket adını değiştirmek)
     ve hesap ya da ödeme ayarları. Claude ücretsiz ve geri alınabilir
     yolu seçer, çalışmaya devam eder ve kullanıcının sonraki kararı için
     bir İhtiyaç Merkezi kaydı açar (sohbette soru değil).
   - Bildirilir: her karar hemen docs/DECISIONS.md'ye yazılır (tarih,
     faz, karar, kuralı ya da kaynağıyla gerekçe, alternatifler, nasıl
     geri alınacağı). Her faz özeti o fazın kararlarını tek satırda
     listeler (Bölüm 17.3.4), iş sonu raporu hepsini listeler ve sonraki
     session, kullanıcının son baktığından beri verilen kararlarla başlar.
13. EN SON SOR. Claude her sorudan, kullanıcı için açacağı her kayıttan ve her
   "lütfen şunu yap" cümlesinden önce şu basamakları iner ve işe yarayan ilk
   basamakta durur:
   1) Zaten cevaplandı mı — kullanıcının mesajlarında, docs/PRODUCT.md,
      docs/DECISIONS.md, docs/RELEASE.md ya da hub'da?
   2) Bakılabilir mi — kodda, bir CLI, MCP, konsol ya da web ile?
   3) Üretilebilir mi — bir anahtar, şifre, test verisi, projenin kendi
      uygulamasında bir test hesabı?
   4) Karar verilebilir mi — Bölüm 17.12 ile?
   5) Görmeden alınabilir mi — `hub/SECRETS.md` ile?
   6) İş bir sandbox, test anahtarı ya da sahte değerle ilerleyip gerçek
      değeri sonra alabilir mi?
   Ancak bundan sonra `onlyUser` gerekçeli bir kayda ya da sonraki paketin
   bir satırına dönüşür. Claude sohbette, kullanıcının zaten onayladığı iş
   için "anahtarı gönder", "buraya yapıştır", "kontrol eder misin", "devam
   edeyim mi" ya da "… yapmamı ister misin" yazmaz.

## 18. Yayın Sonrası Operasyon (AÇIKSA KESİN)

1. Kapsam ve seçim: ilk production yayınından sonra isteğe bağlı bir
   günlük operasyon rutini uygulamayı sağlıklı tutar ve büyütür: çökmeler,
   store vitals verileri, analitik, yorumlar ve ASO. Claude onu o yayından
   sonra bir kez önerir ya da kullanıcı isteyince açar. Seçim ve otonomi seviyesi
   `docs/OPS.md` ve `ops/config.json` dosyalarına yazılır.
2. Otonomi seviyeleri (kullanıcı birini seçer; varsayılan `fix-to-testing`):
   - `observe`: veri toplar, çökmelere not düşer, raporu yazar. Kod
     değişikliği, yayın, store metni değişikliği ve yorum cevabı yapmaz.
   - `fix-to-testing` (varsayılan): ayrıca verilerle kanıtlanmış sorunları
     düzeltir ve YALNIZCA test kanallarına yayınlar (`./release.sh mobile
     all internal`). Production'a terfi, ASO metni değişikliği ve 1-2
     yıldızlı yorumlara cevap hazırlanır ve kullanıcı onayına listelenir.
   - `full-auto`: ayrıca terfi eder, ASO metnini değiştirir ve her yoruma
     cevap verir, ama yalnızca Bölüm 18.5'teki kapılardan geçerek. Bölüm
     18.8'deki kesin sınırlar her seviyede geçerlidir.
3. Zamanlama ve güvenlik:
   - Rutin YEREL bir zamanlanmış görev olarak çalışır (ör. Claude masaüstü
     zamanlanmış görevleri), çünkü derleme ve yayın yerel araçlara,
     simülatörlere ve anahtarlara ihtiyaç duyar. Bulut rutini yalnızca
     `observe` için kullanılabilir.
   - Ayarlar `ops/config.json` dosyasındadır (store, Firebase ve analitik
     kimlikleri, otonomi, eşikler, bildirim kanalı). Rutin talimatı
     (şablon: `DAILY_OPS.template.md`) yalnızca karar mantığını içerir;
     içine kimlik ya da dosya yolu gömülmez.
   - Bir kilit dosyası (`ops/.lock`, başlangıç zamanıyla) çakışan
     çalışmaları önler; 6 saatten eski bir kilit bayat sayılır ve raporlanır.
   - Çalışma alanı temiz değilse başka bir oturum çalışıyor olabilir:
     yalnızca veri toplanır ve raporlanır; kod değişikliği, commit ya da
     yayın yapılmaz.
   - Ortak cihazlara saygı gösterilir: başka bir rutinin açtığı emülatör ya
     da simülatör asla kapatılmaz.
4. Önce veri:
   - Veri toplama deterministiktir (JSON üreten script, CLI ya da MCP
     çağrıları); yorum ondan sonra gelir. Rapordaki her iddia bir sayıya ve
     kaynağına dayanır; genel tavsiye yasaktır.
   - Kaynaklar: Crashlytics (platform ve sürüm bazında fatal, non-fatal ve
     ANR), Google Play Android vitals (Play Developer Reporting API:
     kullanıcının algıladığı çökme ve ANR oranları), App Store Connect
     teşhisleri, analitik hunileri (Bölüm 14), iki mağazanın yorum ve
     puanları, ASO sıraları.
   - Robot trafiği ayıklanır: inceleme günündeki Apple cihazları, Play
     ön-lansman ve Test Lab cihazları, emülatörler. Gerçek kullanıcılar ayrı
     sayılır; 30 gerçek kullanıcının altında oran ya da huni yorumlanmaz.
   - Günlük metrikler `ops/metrics.jsonl` dosyasına eklenir (her gün bir
     JSON satırı), böylece trendler karşılaştırılabilir kalır; Proje
     Merkezi'nin Operasyon sekmesi bu dosyayı okur.
5. Yayın kapıları (her seviyede):
   - Yayın yalnızca kullanıcıyı etkileyen, verilerle kanıtlanmış bir
     düzeltme ya da ölçülebilir bir iyileştirme için yapılır; günde en
     fazla bir yayın; kozmetik değişiklik, refactor ya da doküman için asla.
   - Yayından önce kod değişiklikleri en az iki bağımsız subagent tarafından
     çürütülmeye çalışılarak incelenir (doğruluk/regresyon, platform/i18n);
     `flutter analyze` ve `flutter test` geçmeli, hatayı yeniden üreten bir
     test eklenmelidir.
   - Build'ler önce test kanallarına gider. Production'a terfi için o
     build'de yeni bir çökme kümesi olmadan geçen bir bekleme süresi gerekir
     (varsayılan 24 saat, `ops/config.json` içinde ayarlanır).
   - Production kademelidir: Play `PLAY_ROLLOUT` oranıyla başlar (varsayılan
     %20), `./release.sh rollout 0.5` ve sonra `1` ile genişletilir; iOS 7
     günlük kademeli yayını (phased release) kullanır.
   - Otomatik durdurma: yeni sürümün çökmesiz kullanıcı oranı Bölüm
     18.6'daki SLO'nun altına düşerse ya da bir regresyon çıkarsa hemen
     `./release.sh halt` çalıştırılır, raporlanır ve ileriye doğru düzeltilir.
6. Çökme yönetimi (en önemli adım):
   - SLO: platform başına çökmesiz kullanıcı ≥ %99,5; Play'de kullanıcının
     algıladığı çökme oranı < %1,09 ve ANR oranı < %0,47 (Bölüm 11.6).
   - Regresyonlar (kapatılmış bir sorunun yeni sürümde geri gelmesi) önce
     ele alınır.
   - İncelenen her soruna Crashlytics'te günde bir not düşülür ("İncelendi
     <tarih> (günlük operasyon): <kök neden> → <aksiyon>"); tekrar olmasın
     diye önce mevcut notlar listelenir.
   - Gerçek kullanıcıyı etkileyen çökmeler otonomi seviyesi içinde aynı gün
     düzeltilir. Düzeltme yayına girince soruna "<sürüm>'de çözüldü, commit
     <hash>" notu eklenir ve sorun kapatılır.
7. Yorumlar:
   - Cevaplar yorumun dilinde yazılır: kısa, sakin ve teşekkür eden.
     Yayınlanmamış bir şeyi asla vaat etmez, kişisel veri istemez,
     tartışmaya girmez. Bir yoruma yalnızca bir kez cevap verilir.
   - Bildirilen bir hata yeniden üretilir ve gerçekse Bölüm 18.6'daki akışla
     düzeltilir.
   - 1-2 yıldızlı yorumlara cevaplar yalnızca `full-auto` seviyesinde
     otomatik yayınlanır; diğer seviyelerde taslak olarak hazırlanıp
     kullanıcıya listelenir.
   - Gönderilen her cevap rapora yazılır.
8. Kesin sınırlar (hiçbir seviyede otomatik yapılmaz; kullanıcıya listelenir):
   - fiyatlar, abonelikler ve uygulama içi ürünler; store hesabı, ödeme,
     vergi ve kullanıcı ya da izin ayarları;
   - gizlilik beyanları (Play Veri güvenliği, App Privacy) ve dolayısıyla
     yeni bir veri türü toplayan her değişiklik;
   - imzalama anahtarları, sertifikalar ve keystore'lar; CI'ın sabitlediği
     araç sürümü yükseltmeleri; `git push --force`; özellik kaldırma;
     kimlik bilgisi girme.
9. ASO denemeleri (Bölüm 11):
   - Haftada bir alan ve bir dil grubu, böylece etki ölçülebilir.
   - Referans değer değişiklikten önceki 7 günün ortalaması, sonuç ise
     sonraki 7 günün ortalamasıdır; ikisi de `docs/ASO.md`'deki deneme
     günlüğüne yazılır.
   - Ekran görüntüsü ve ikon denemeleri doğrudan değiştirmek yerine Apple
     Product Page Optimization ve Play store listing experiments ile yapılır.
10. Haftalık değerlendirme (pazartesi): 28 günlük veri, bu hafta ile geçen
   hafta karşılaştırması, en fazla beş aksiyon (neden = hangi sayı, ölçüm =
   hangi olay, hangi dosya), geçen haftanın aksiyonlarının kontrolü, eksik
   loglama listesi, ASO trendi ve rakip taraması; `docs/ops/weekly-YYYY-MM-DD.md`
   dosyasına yazılır.
11. Raporlama:
   - Günlük rapor `docs/ops/daily/YYYY-MM-DD.md`, sabit bölümlerle: Özet,
     Rakamlar (son 7 gün ve önceki 7 gün), Çökmeler, Yorumlar, ASO,
     Geliştirme, Yayın, Kullanıcıdan beklenenler, Yarın.
   - Üç satırlık bir özet bildirim olarak gönderilir (masaüstü ya da
     telefon bildirimi veya bağlı bir Slack kanalı), böylece sahibi dosya
     açmadan görür.
   - Yalnızca kullanıcının yapabileceği her iş, raporda bir satır olarak
     kalmaz; İhtiyaç Merkezi kaydı olur (Bölüm 16.6).
   - Yayın olmayan günlerde store build'i tetikleyecek hiçbir şey push'lanmaz
     (CI mobil uygulamayı derliyorsa `[ci skip]` kullanılır).
12. Maliyet: sakin günler (yeni çökme, yorum ya da yayın yok) tek ajanla
   biter. Çok ajanlı çalışma yalnızca kök neden analizi, kod incelemesi ve
   haftalık değerlendirme için kullanılır; rapor hangi modun kullanıldığını
   yazar.

## 19. Test Durumları: Edge ve Negatif (KESİN)

1. Testler koddan ÖNCE tasarlanır. Davranış ekleyen her fazın dosyasında bir
   TEST MATRİSİ bulunur (`PHASE.template.md`): durum başına bir satır; türü,
   durumu, beklenen sonucu ve onu kanıtlayan testi yazar.
   - Normal: olağan yol.
   - Edge: geçerli ama uç — boş, ilk, son, sınır ve bir fazlası, yavaş, iki
     kez, gece yarısı, en uzun dilde, en küçük ekranda.
   - Negatif: ÇALIŞMAMASI gereken ya da ters giden — geçersiz girdi, izin
     yok, başkasının verisi, kopan bağlantı, iptal ya da iade edilen satın
     alma.
   Yalnızca normal yolu test edilen özellik bitmiş değildir.
2. Ne kadar: her girdinin, her durum değişikliğinin ve fazın dokunduğu bu
   dokümandaki her "asla"nın en az bir edge ve bir negatif satırı vardır ve
   ikisi birlikte normal satırlardan fazladır. Davranış içermeyen faz
   (metinler, store listesi) bunun yerine "yok — gerekçe" yazar.
3. Durumlar nereden gelir: `docs/TESTING.md`'deki katalog
   (`TESTING.template.md`'den) faz planlanırken alan alan gezilir.
   Teknikler: denklik sınıfları, sınır değerler (0, 1, en çok, en çok + 1),
   karar tabloları, izinli ve izinsiz durum geçişleri, projenin kendi
   hatalarından, çökme raporlarından ve yorumlardan hata tahmini.
4. Negatif test yalnızca "çökmedi"yi değil sonucun tamamını kanıtlar:
   kullanıcının dilinde doğru mesaj, hiçbir şeyin yazılmaması,
   ücretlendirilmemesi ya da gönderilmemesi, çalışan bir çıkış yolu (tekrar
   dene, geri) ve hata koduyla `x_failed` event'i (Bölüm 14.5).
5. Parçası bulunan her projede her zaman test edilir:
   - Erişim kuralları: kullanıcı verisi olan her tabloda başka bir kullanıcı
     ve çıkış yapmış bir istemci satırı ne okuyabilir ne değiştirebilir
     (`rls_test.sql.template`). Engellenen okuma, güncelleme ya da silme
     HATA VERMEZ, 0 satıra dokunur; bu yüzden test satırın değişmediğine de
     bakar. Firebase'de aynısı kural emülatörüyle.
   - Edge Function'lar: token yok 401, başkasının id'si 403, bozuk gövde
     400, dev gövde 413, çok fazla çağrı 429, aynı çağrı iki kez; ve hiçbir
     şey yazılmaz.
   - Satın alma: iptal, beklemede, reddedildi, iade edildi, süresi doldu,
     geri yüklenecek bir şey yokken geri yükleme, ortada kapanan uygulama.
   - Ağ: çevrimdışı, cevap yok, 500, bozuk JSON, sunucu kaydettikten sonra
     kopan bağlantı.
   - Oturum: süresi dolmuş, iptal edilmiş, aynı telefonda ikinci kullanıcı,
     yarıda kalan hesap silme.
   - Zorunlu güncelleme: eşit, bir altı, bir üstü ve 1.10.0'a karşı 1.9.0.
   - Push ve deep link: eksik alanlar, silinmiş hedef, başkasının hedefi,
     çıkış yapılmış hâl; uygulamanın üç durumunda da (Bölüm 9.4).
   - Admin panel: API'yi doğrudan çağıran normal bir kullanıcı.
   - Store'daki önceki sürümün üstüne, gerçek eski veriyle güncelleme.
6. Seviyeler: kurallar ve sınırlar için unit test, her ekran durumu için
   widget test, yalnızca asla bozulmaması gereken birkaç akış için yolculuk
   testi (`integration_test`), backend için pgTAP ve `deno test`. Gerçek
   cihaz isteyen durum gerekçeli bir `elle:` satırıdır; sonucu faz dosyasına
   yazılır.
7. Bir test kırılabilmelidir. Her kritik negatif testte koruma bir kez
   kaldırılır, testin kırmızıya döndüğü görülür ve koruma geri konur. Yeşil
   sonuç almak için test asla atlanmaz, zayıflatılmaz ya da silinmez;
   kararsız test geçene kadar tekrarlanmaz, düzeltilir.
8. Her hata, onu yeniden üreten bir testle başlar ve hatanın sınıfı
   `docs/TESTING.md`'de bir satır olur; böylece sonraki özellik de ona karşı
   denetlenir.
9. Kapılar: biten bir fazda edge ya da negatif durum yoksa, işaretlenmemiş
   bir bitti kriteri varsa ya da bir durumun testi yoksa, boşsa, atlanıyorsa
   ya da yazılan dosyada değilse `node hub/server.mjs --status` hata verir.
   CI her push'ta tüm testleri çalıştırır. `release.sh` önce mimari
   denetimini, analyze'ı, testleri ve kapsam denetimini çalıştırır, biri
   geçmezse hiçbir şey derlemez; testi olmayan web uygulaması yayınlanmaz.
   Bunu atlatan bir seçenek yoktur.
10. Faz özeti sayıları yazar (Bölüm 17.3.4) ve bulunan hata iyi haberdir:
   gizlenmez, testiyle birlikte bildirilir.
11. Kapsam (coverage), hiçbir testin dokunmadığı yeri gösterir; testlerin iyi
   olduğunu kanıtlamaz. `scripts/check-coverage.mjs` satırların `domain/`
   içinde en az %90'ını, `data/` içinde %80'ini, `presentation/` içinde
   %60'ını ister ve hiçbir testin yüklemediği dosyaları listeler. Sayılar
   yükseltilebilir, geçmek için asla düşürülmez. Yalnızca sayı için yazılan,
   gerçek bir beklentisi olmayan test yasaktır. Yalnızca yasal sayfalardan
   oluşan site de küçük bir test ister: her sayfa var, her link çalışıyor,
   yer tutucu kalmamış.

## 20. Güvenlik Temeli (KESİN)

1. Yayından önce bir güvenlik fazı vardır. Claude bu bölümü ve OWASP mobil
   kontrol listesini (MASVS) baştan sona gezer, tehditleri, bulguları ve
   kararları `docs/SECURITY.md`'ye yazar ve açık olanı düzeltir. Sonrasında
   girişe, paraya, dosyalara ya da başkasının verisine dokunan her özellik
   planlanırken aynı gözle incelenir.
2. Cihazda: oturum token'ları ve kişisel veri Keychain ya da Keystore'da
   durur (`flutter_secure_storage`; Supabase'de oturum deposu olarak), asla
   düz tercihlerde, loglarda, analytics'te, çökme raporlarında ya da
   bildirimlerde değil. Yedeklere girmezler. Yalnızca HTTPS; ağ güvenlik
   ayarında ya da App Transport Security'de istisna yoktur.
3. Sunucu istemciye asla güvenmez: fiyat, rol, premium ve sınırlar sunucuda
   belirlenir. Her tablonun erişim kuralı vardır; yükseltilmiş yetkiyle
   çalışan fonksiyonlar `search_path`'lerini sabitler ve çağıranı denetler.
   Pahalı ya da kötüye kullanılabilir çağrılarda istek sınırı ve uygun
   yerde App Check (Play Integrity, App Attest; Bölüm 20.10) bulunur.
4. Bağımlılıklar: lock dosyaları commit'lenir ve CI tam olarak onları kurar.
   Yeni bir paket önce incelenir (bakımı sürüyor mu, yayıncısı, lisansı,
   izinleri, privacy manifest'i). GitHub Action'ları bir
   commit'e sabitlenir ve yalnızca gereken yetkiyi alır. Ayda bir
   güncellemeler ve bilinen açıklar kontrol edilir, testlerden sonra tek
   commit'te uygulanır.
5. Anahtarlar: her birinin en dar yetkisi ve tek bir amacı vardır;
   geliştirme ve production farklı anahtar kullanır. `docs/SECURITY.md` her
   anahtarı listeler: ne için, nerede, nasıl yenilenir, ne zaman biter
   (Sign in with Apple secret'ı: 6 ay); asla değerini değil. 30 gün içinde
   bitecek olan, bir şeyi bozmadan yenilenir.
6. Kişilerin hakları: veri dışa aktarma ve silme çalışır ve test edilir,
   onay tarihi ve sürümüyle saklanır, artık gerekmeyen veri bir takvime göre
   silinir (GDPR, KVKK). Gizlilik politikası veri alan her servisin adını
   yazar.
7. Bir şey sızarsa: önce iptal, sonra araştırma. Kullanıcıya ne olduğu, neyin
   iptal edildiği ve kullanıcıların bilgilendirilmesinin gerekip
   gerekmediği hemen söylenir.
8. Ölçüt, her parça için güncel OWASP standardıdır (sürümler
   `docs/STORE_FACTS.md` içinde): mobil uygulama için MASVS ve test kılavuzu;
   API, panel ve web sitesi için ASVS seviye 2 ve Top 10. Güvenlik fazı
   bunları madde madde gezer ve her birini karşılandı, düzeltildi ya da
   nedeniyle birlikte uygulanmaz olarak yazar. Sağlık, para ya da başka
   hassas veri içeren uygulamalar daha sıkı mobil profili (MAS-L2) kullanır.
9. GİRİŞ: passkey ve platformların kendi girişi şifreden önce gelir;
   sağlayıcı passkey'i yalnızca önizleme olarak sunuyorsa tek yol değil, ek
   bir yoldur. Supabase ya da Firebase kullanmayan projeler bakımı süren bir
   auth kütüphanesi ya da servisi kullanır, asla elle yazılmış giriş kodu
   kullanmaz. OAuth yalnızca PKCE'li authorization code ile yapılır. Access
   token kısa ömürlüdür (en fazla 1 saat), refresh token her kullanımda
   yenilenir ve ikinci kez kullanılan token oturumu bitirir; yeni projeler
   token'ları asimetrik anahtarla imzalar (ES256). Yöneticilerde ikinci faktör
   zorunludur ve bunu yalnızca sayfa değil VERİ KATMANI denetler (Supabase
   politikalarında `aal2`). Hesap silme, e-posta değiştirme ve veri dışa
   aktarma yeni bir giriş ister.
10. KÖTÜYE KULLANIM: herkese açık her uç noktada kullanıcı ve adres başına
   istek sınırı vardır. Pahalı ya da değerli çağrılar (AI, SMS, kupon, ödül,
   satın alma) ayrıca çağıranın gerçek uygulama olduğunu denetler: App Check
   ya da kendi sunucuda doğrulanan Play Integrity ve App Attest; en
   değerlilerinde tek kullanımlık token'la. Bu bir engeldir, kanıt değildir;
   kararı yine erişim kuralları verir. Başarısız kontrol kimseyi engellemeden
   önce bir hafta yalnızca sayılır. Web'deki kayıt ve iletişim formlarına
   görünmez bir bot kontrolü konur. AI cevapları ve başkalarının metinleri
   veridir: kendi başlarına asla bir işlem, sorgu ya da ham HTML tetiklemez.
11. TARAYICI: panel ve web sitesi `htaccess-spa` ya da `firebase-spa`
   template'indeki güvenlik başlıklarını gönderir: yabancı ve satır içi
   script'e izin vermeyen bir Content-Security-Policy, HSTS, `nosniff`,
   referrer politikası ve çerçeve içinde gösterilme yasağı. Kendi backend'in
   oturumları `HttpOnly`, `Secure`, `SameSite` cookie'lerde durur. CORS izinli
   adresleri tek tek yazar; giriş varken asla `*` olmaz.
12. TEDARİK ZİNCİRİ: paketler ancak en az 3 günlük olunca kurulur
   (`minimumReleaseAge`), kurulum script'leri kapalıdır ve yayıncısı birden
   eskisinden az şey kanıtlayan paket reddedilir (`trustPolicy`); tek istisna,
   adıyla yazılan acil bir güvenlik düzeltmesidir. Workflow'lardaki HER action
   bir commit'e sabitlenir. CI her push'ta ve haftada bir tüm git geçmişinde
   anahtar (gitleaks), tüm lock dosyalarında bilinen açık (osv-scanner) arar.
   Bulut sağlayıcısı destekliyorsa CI saklanan bir anahtar olmadan giriş yapar
   (OIDC). Ulaşılabilen yüksek ya da kritik açık 7 gün içinde kapatılır.
13. KAPI: `node scripts/check-security.mjs` CI'da ve her release'ten önce
   çalışır. Uygulamadaki anahtarları, kapatılmış sertifika kontrolünü,
   şifresiz adresleri, düz depodaki token'ları, değerlerle birleştirilmiş
   SQL'i, ham HTML'i, zayıf rastgele sayıları, eksik başlıkları, girişi de
   içeren yedekleri ve fazla yetkili workflow'ları bulur. İstisna,
   `scripts/security-exceptions.json` içinde yazılı bir neden ister ve görünür
   kalır. Araç kalıpları görür, niyeti görmez: erişim kuralları, iş mantığı ve
   ödeme yolları yine elle ve negatif testlerle zorlanır (Bölüm 19.5).
14. İşe yaramayan eklenmez: kendi icadı şifreleme yok; varsayılan olarak
   certificate pinning yok (yenilenen sertifika herkesi dışarıda bırakır;
   yalnızca yedek pin ve uzaktan kapatma ile); ürün gerçekten gerektirmiyorsa
   root'lu telefon engeli yok. Güvenlik uygulamayı yavaşlatmaz, kullanımını
   zorlaştırmaz.
