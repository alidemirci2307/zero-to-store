<p align="center">
  <img src="docs/images/banner.png" alt="zero-to-store — uygulama fikrinden App Store ve Google Play'e" width="100%">
</p>

<p align="center">
  <a href="https://github.com/alidemirci2307/zero-to-store/releases"><img src="https://img.shields.io/github/v/release/alidemirci2307/zero-to-store?label=release&color=7c3aed" alt="Release"></a>
  <a href="https://github.com/alidemirci2307/zero-to-store/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/alidemirci2307/zero-to-store/ci.yml?label=CI" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e" alt="MIT"></a>
  <img src="https://img.shields.io/badge/Claude%20Code-plugin-d97757" alt="Claude Code plugin">
  <img src="https://img.shields.io/badge/lang-EN%20%C2%B7%20TR-0ea5e9" alt="İngilizce ve Türkçe">
</p>

<p align="center"><a href="README.md">English</a> · <b>Türkçe</b></p>

**zero-to-store**, bir mobil uygulama fikrini App Store ve Google Play'e kadar
götüren bir Claude Code plugin'idir. Claude ürünü seninle görüşerek netleştirir,
fazlara böler, Claude Design'da seninle tasarlar; Flutter uygulamasını
seçtiğin backend, admin panel ve web sitesiyle paralel olarak geliştirir ve
tamamen otomatik, çok dilli store release'leriyle yayına alır. Arkasındaki kural seti net tercihleri olan, üretim kalitesinde
bir standarttır. Her şeyi yerel **Proje Merkezi**'nden canlı izlersin.

## Neden

- **Neredeyse hiçbir şey sormaz.** `/zero-to-store:kickoff <fikrin>`. En
  fazla dört soruluk tek bir tur, her birinde önerilen cevap, sonra tek onay.
  Geri kalan her şey, tek tabloda görüp değiştirebildiğin bir en iyi pratik
  varsayılanı alır. Onayla ve git: Claude planı durmadan uygular, kararları
  kendisi verir ve her birini bildirir.
- **Senden asla anahtar istemez.** Bir kez giriş yaparsın. Claude anahtarları
  kendisi oluşturur ve onları CLI'dan, indirmeden ya da panodan gereken yere,
  değeri kimseye, Claude'a bile göstermeyen bir araçla taşır.
- **Uygulamanı bozmaya çalışır.** Her faz bir edge ve negatif test matrisiyle
  başlar: kopan bağlantı, iptal edilen ödeme, başkasının verisi, çift
  dokunma, gece yarısı. Bunlar olmadan faz bitti sayılmaz; bir test bile
  geçmezse release derlenmez.
- **Yığın senin seçimin.** Supabase Cloud, kendi sunucunda self-hosted
  Supabase, Firebase ya da hiç backend olmadan; Hostinger, Firebase Hosting,
  Cloudflare Pages ya da kendi sunucun. Her araç güncel kararlı sürümüyle
  başlar. Bir kural ürününe uymuyorsa senin sözün geçer ve istisna yazılır.
- **Kodlanmadan önce tasarlanır.** Claude Design ile her ekran Claude'da
  tasarlanır, sen inceleyip onaylarsın: zengin animasyonlu onboarding,
  store'a uygun paywall, reklam yerleşimleri, her durum, açık ve koyu tema.
  Claude üç yön çizer, üretilmiş uygulama görüntüsünden kaçınır ve yapılan
  ekranların görüntüsünü tasarımla karşılaştırır.
- **Baştan paralel.** Ekranlar, backend ve panel ortak sözleşmeler üzerinde
  birlikte başlar; hub, bitiş tarihini belirleyen zinciri gösterir.
  Session'ın senin seçtiğin modelle yönetir; subagent'lar en yeni Sonnet ile
  ya da adını verdiğin modelle çalışır.
- **Denetlenen temiz mimari.** Uygulama, çalışan ve testli bir örnek
  özellikten başlar. Bir katman aşılınca, dosya 300 satırı geçince ya da
  ekrana metin veya renk gömülünce bir script CI'ı ve release'i durdurur.
- **Hızlı ve belleği yormayan.** Bir ekran bellekte bir şey bırakırsa test
  düşer. Tam boy görseller, döngüdeki istekler, eksik index'ler ve `OFFSET`
  yayından önce bulunur; Postgres, MySQL, SQLite, Firestore ya da MongoDB
  fark etmez.
- **Güncel OWASP standartlarında güvenlik.** Uygulamadaki anahtarlar,
  değerlerle birleştirilmiş SQL, eksik başlıklar, sızmış anahtarlar ve bilinen
  açığı olan paketler CI'ı durdurur; yeni paket sürümleri 3 gün bekler.
- **Bozmaya çalışan testler.** Her faz uç ve negatif durumlarını koddan önce
  listeler. Boş ya da atlanan test sayılmaz; kapsam katman katman ölçülür.
- **Uygulama yayınlatan kurallar.** İlk günden i18n, çevrimdışı durumlar, zorunlu güncelleme, hesap silme,
  ATT + UMP onayı, privacy manifest ve store veri güvenliği cevapları.
- **Dahili ASO ve SEO.** Anahtar kelime araştırması, iki mağazada
  benzersizliği kontrol edilen uygulama adları, her dil için doğrulanan metin
  limitleri ve her dilde otomatik üretilen modern store görselleri.
- **Otomatik pilotta release.** Play internal + closed testing ve TestFlight
  "testers" grubu. Test build'leri yeniden derlenmeden production'a terfi
  eder. Her release bir git tag'i ve bir GitHub Release yedeğidir.
- **Asla yanlış hesap yok.** Store hesapları bir kez kesinleştirilir. Konsolda
  birden fazla hesap görünürse Claude durup sorar; API anahtarları başka bir
  hesaba aitse release iptal olur.
- **Yayından sonra da çalışır.** İsteğe bağlı günlük bir rutin çökmeleri,
  Play vitals verilerini, yorumları ve ASO sıralarını izler. Verilerle
  kanıtlanmış sorunları düzeltir, önce test kanallarına çıkarır ve çökme
  artışında kademeli yayını durdurur. Hepsini Proje Merkezi'nin Operasyon
  sekmesinden izlersin.
- **Ayak işlerini Claude yapar.** Konsol kurulumları, bütün listeye verdiğin
  tek onaydan sonra CLI'lar, MCP'ler ve giriş yapmış tarayıcın üzerinden
  yürür. Bir adım İhtiyaç Merkezi'ne ancak neden senin yapman gerektiğiyle
  birlikte düşer: giriş, ödeme, sözleşme, doğrulama.
- **Ne olduğunu hep bilirsin.** Proje Merkezi yol haritasını canlı gösterir,
  Claude'un senden neye ihtiyacı olduğunu adım adım listeler ve Claude'un
  senin yerine hallettiklerini işaretler.

## Ekran görüntüleri

**Proje Merkezi — canlı yol haritası**

![Proje Merkezi yol haritası](docs/images/hub-plan.jpg)

**İhtiyaç Merkezi — Claude'un senden beklediği her şey ve nereden bulunacağı**

![İhtiyaç Merkezi](docs/images/hub-needs.jpg)

**Store görselleri — her dil ve her store boyutu için otomatik üretilir**

![Üretilen store görselleri](docs/images/store-screenshots.jpg)

## Hızlı başlangıç

Claude Code plugin'i olarak kur:

```text
/plugin marketplace add alidemirci2307/zero-to-store
/plugin install zero-to-store@zero-to-store
```

Sonra boş bir klasör aç ve uygulamanı anlat:

```text
/zero-to-store:kickoff Yemek planlama uygulaması: haftalık plan, tarifler, otomatik alışveriş listesi, reklamsız premium
```

Diğer kurulum yolları:

- **Terminal:** `claude plugin marketplace add alidemirci2307/zero-to-store && claude plugin install zero-to-store@zero-to-store`
- **skills.sh:** `npx skills add alidemirci2307/zero-to-store`
- **Elle:** repoyu klonla ve `./install.sh` (kişisel) ya da `./install.sh --project` çalıştır

## Nasıl çalışır

1. **Önce hafıza.** CLAUDE.md, kurallar, TODO.md ve Proje Merkezi her şeyden
   önce oluşturulup commit'lenir.
2. **Başlangıç görüşmesi.** En fazla tek kısa tur: backend, gelir modeli,
   web ve admin panel, diller ve ülkeler; yalnızca fikrinin cevaplamadıkları.
   Gerisi değiştirebileceğin bir varsayılan alır. Anahtar ve şifre hiçbir
   yerde istenmez.
3. **İskelet ve araçlar.** Yalnızca seçtiğin uygulamaları içeren bir
   monorepo, private bir GitHub reposu ve yığınının gerektirdiği araçların
   kontrolü.
4. **Plan.** ASO araştırmasıyla bulunan, iki mağazada benzersiz uygulama adı
   ve paket adı, kelimeler, reklam ve bildirim planları ve test matrisli,
   bağımlılık grafikli, paralel gruplu detaylı fazlar. Tek onay, Claude'un
   senin için kuracağı her şeyin listesi dahil hepsini kapsar.
5. **Kurulumu Claude yapar.** Firebase, store konsolları, AdMob, RevenueCat,
   anahtarlar ve GitHub secret'ları; CLI'lar, MCP'ler ve Chrome üzerinden.
   Yalnızca gerçekten sana gereken işler İhtiyaç Merkezi'ne gider.
6. **Tasarım.** Claude Design ile bir tasarım sistemi ve tüm ekranlar
   Claude'da oluşturulur. Arayüz işi senin onayından sonra başlar; backend ve
   release işleri bu sırada ilerler.
7. **Geliştirme.** Fazlar paralel subagent'larda yürür. Her grup entegrasyon,
   kural denetimi ve edge ile negatif testlerle biter; ilerleme Proje
   Merkezi'nde canlı görünür.
8. **Release.** Bir güvenlik fazı, sonra `./release.sh mobile all internal` → test →
   `./release.sh mobile all promote`. Web ve panel tag ile deploy edilir:
   `./release.sh web`.
9. **Operasyon (isteğe bağlı).** Yerel bir günlük rutin kararlılığı,
   yorumları ve ASO'yu kontrol eder, rapor yazar ve kısa bir özet gönderir.
   Otonomi seviyesini sen seçersin; varsayılan, düzeltmeleri yalnızca test
   kanallarına çıkarır.

## İçinde neler var

| Parça | Ne yapar |
|---|---|
| `skills/zero-to-store/references/rules.md` | 20 bölümlük kural seti (İngilizce; `rules.tr.md` Türkçe, CI ile senkron tutulur) |
| `skills/zero-to-store/references/store-facts.md` | Güncel store gereksinimleri ve son tarihler; tarihli ve resmî linkli |
| `assets/repo/` | Monorepo iskeleti: `release.sh`, release scriptleri, değişen uygulamaya göre CI, tag ile deploy, pnpm workspace |
| `assets/project-hub/` | Bağımlılıksız yerel web uygulaması: canlı yol haritası + İhtiyaç Merkezi (EN/TR arayüz) ve anahtarları göstermeden taşıyan `secret.mjs` |
| `assets/store-screenshots/` | Her dil × cihaz için Flutter çekimi + store boyutlarında çerçeveli görseller |
| `assets/templates/` | Metadata/ASO doğrulamalı Fastfile, CLAUDE/PLAN/PHASE/TODO, edge/negatif test kataloğu, erişim kuralı testi, Claude Design brief'i ve günlük operasyon şablonları (EN + TR) |
| `commands/kickoff.md` | `/zero-to-store:kickoff` komutu |

## Release komutları (projende)

| Komut | Sonuç |
|---|---|
| `./release.sh mobile all internal` | Play internal + closed testing, TestFlight "testers" grubu, `mobile/vX.Y.Z` tag'i, AAB/IPA'lı ön sürüm |
| `./release.sh mobile all promote` | Test edilen aynı build production'a çıkar (Play'de kademeli, App Store incelemesi) |
| `./release.sh web` / `./release.sh panel` | `web/vX.Y.Z` tag'i → CI deploy eder ve `dist.zip` ekler |
| `./release.sh changes mobile` | Son iki sürüm arasındaki commit'ler, dosya özeti ve notlar |
| `./release.sh rollout 0.5` / `./release.sh halt` | Play'deki kademeli yayını genişletir ya da durdurur ve iOS kademeli yayınını duraklatır |

## Gereksinimler

- Claude Code (Opus veya Sonnet), Node 24+ (26 LTS), Git, GitHub CLI
- Mobil için: Flutter, Xcode (iOS), Android SDK, Ruby + Bundler (fastlane)
- Google Chrome (store görseli üretimi)
- Yayın aşamasında Apple Developer ve Google Play Console hesapları

## Güncelleme

Yeni sürümler [Releases](https://github.com/alidemirci2307/zero-to-store/releases)
ve [CHANGELOG.md](CHANGELOG.md) üzerinden duyurulur. Güncellemek için:

```text
claude plugin update zero-to-store@zero-to-store
```

Ya da otomatik güncellemeyi aç: `/plugin` → Marketplaces → zero-to-store → Enable auto-update.
Mevcut projeler kuralların ve hub'ın kendi kopyasını tutar. Birini güncellemek
için Claude'a "bu projeyi en güncel zero-to-store'a yükselt" demen yeterli.

## SSS

- **Başka dillerde çalışır mı?** Claude seninle soruları da dahil her mesajda
  kendi dilinde konuşur ve dili CLAUDE.md'ye yazar, böylece sonraki
  session'lar da korur. Kurallar ve şablonlar İngilizce ve Türkçe gelir;
  proje dokümanları ve Project Hub sayfası senin dilini izler.
- **Her parçaya ihtiyacım var mı?** Hayır. Yalnızca istediğin uygulamalar
  oluşturulur. Web sitesi istemesen de küçük, yalnızca yasal sayfalardan
  oluşan bir site (gizlilik, koşullar, destek, hesap silme) yayınlanır, çünkü
  iki mağaza da bu URL'leri ister.
- **Supabase kullanmak zorunda mıyım?** Hayır. Önerilen varsayılan Supabase
  Cloud'dur; ama Supabase'i kendi sunucuna kurabilir, Firebase kullanabilir,
  kendi API'ni getirebilir ya da backend'siz ilerleyebilirsin; kurallar buna
  uyum sağlar (kurallar Bölüm 13.11).
- **Claude benim yerime neyi yapamaz?** Giriş yapmak, şifre ya da 2FA kodu
  yazmak, geliştirici hesabı açmak, ücret ödemek, sözleşme kabul etmek,
  kimlik doğrulamasından geçmek ve CAPTCHA çözmek. Geri kalan her şeyi
  hazırlar ve tek onayla yapar.
- **Claude anahtarlarımı görebilir mi?** Hayır. `hub/secret.mjs` anahtarı
  CLI'dan, indirmeden ya da panodan alır, biçimini denetler, yerine koyar
  (env, GitHub Secrets, `fastlane/keys/`) ve kopyayı siler. Değeri değil,
  yalnızca "saved, format ok" yazar; projenin ayarları da Claude'un gizli
  dosyaları açmasını engeller.
- **İmzalama anahtarım ve store anahtarlarım repoda mı duruyor?** Yalnızca
  şifreli bir kopyası. Kurtarma anahtarı senin şifre yöneticinde durur;
  onunla yeni bir bilgisayar dosyaları tek komutla geri alır.

## Katkı

Issue ve pull request'ler memnuniyetle karşılanır — bkz. [CONTRIBUTING.md](CONTRIBUTING.md).
Kural değişiklikleri hem `rules.md`'de hem `rules.tr.md`'de yapılmalıdır; CI
iki dosyanın yapısının eşleştiğini kontrol eder.

## Lisans

[MIT](LICENSE) © Ali Demirci. zero-to-store sana zaman kazandırdıysa bir ⭐ başkalarının da bulmasına yardım eder.
