# Test — {{PROJE_ADI}}

> Bu projede testler nasıl seçilir, yazılır ve kanıtlanır (RULES Bölüm 19).
> Bir faz planlanırken Bölüm 3'teki katalog baştan sona gezilir ve geçerli
> olan her durum fazın Test Matrisi'ne kopyalanır. Başlangıçta bu projede
> olmayan alanları sil.

## 1. Testler nerede durur
| Seviye | Klasör | Araç | Buraya ne girer |
|---|---|---|---|
| Birim | `apps/mobile/test/` (`lib/` ile aynı düzen) | `flutter_test` | use case'ler, doğrulayıcılar, dönüştürücüler, sürüm karşılaştırma |
| Widget | `apps/mobile/test/` | `flutter_test` | her ekran her durumuyla, formlar, %200 metin |
| Yolculuk | `apps/mobile/integration_test/` | `integration_test`; sistem pencereleri için Patrol | asla bozulmaması gereken birkaç akış |
| Veritabanı | `supabase/tests/` | pgTAP, `supabase test db`; başka veritabanında kendi test aracı | her tablonun erişim kuralları, kısıtlar, fonksiyonlar, 20.000 satırda sorgu planları |
| Fonksiyonlar | `supabase/functions/tests/` | `deno test` | durum kodları, bozuk gövdeler, tekrarlar |
| Panel ve web | `apps/panel`, `apps/web` | Vitest; yolculuklar için Playwright | roller, formlar, sunucu hataları |
| Elle | faz dosyasında `elle:` satırı | gerçek cihaz | push, sandbox satın alma, kamera, TalkBack ve VoiceOver |

## 2. Durumlar nasıl bulunur
- **Sınıflar:** her girdiyi aynı davranan gruplara ayır, her gruptan bir durum al.
- **Sınırlar:** her sınırın hemen altını, kendisini ve hemen üstünü dene (0, 1, en çok, en çok + 1).
- **Birleşimler:** sonucu iki ya da daha çok koşul belirliyorsa tüm birleşimlerin tablosunu yaz.
- **Durumlar:** izinli ve izinsiz durum geçişlerini listele (iki kez ödemek, kaydederken çıkış yapmak).
- **Deneyim:** bu projedeki her hata bir satır olur; çökme raporlarını ve yorumları da oku.
- **Geniş girdiler** (ayrıştırıcılar, fiyatlar, tarihler): bir kuralı çok sayıda üretilmiş değerle dene (`kiri_check`).

## 3. Katalog
### Girdi
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Zorunlu alan boş ya da yalnızca boşluk | alanın yanında mesaj, istek gönderilmez | negatif |
| En uzun değer ve bir fazlası | kabul edilir; uygulamada ve sunucuda reddedilir | edge |
| Emoji, sağdan sola metin, Türkçe İ/ı, çok uzun kelime | değişmeden kaydedilir ve gösterilir, taşma olmaz | edge |
| `<script>`, SQL benzeri metin, `=1+1` gibi bir formül | her yerde düz metin sayılır, panelde ve dışa aktarımda da | negatif |
| Sayı: 0, negatif, ondalık virgül, çok büyük | işlenir ya da açık bir mesajla reddedilir | edge |

### Ağ ve sunucu
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Açılışta internet yok | kayıtlı içerik ya da tekrar dene butonlu çevrimdışı ekran, çökme yok | negatif |
| Wi-Fi bağlı ama internet yok | çevrimdışı gibi davranır, sonsuz dönen çark olmaz | edge |
| İstek hiç cevap vermez | zaman aşımından sonra mesaj, çark durur, tekrar dene çalışır | negatif |
| 500, 503, HTML sayfası ya da bozuk JSON | anlaşılır, çevrilmiş hata; non-fatal olarak loglanır | negatif |
| Sunucu kaydettikten sonra bağlantı kopar | tekrar deneme ikinci bir kayıt oluşturmaz | negatif |
| Kullanıcı ekrandan çıktıktan sonra cevap gelir | yok sayılır, hata olmaz | edge |

### Giriş ve oturum
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Kullanıcı Google ya da Apple penceresini kapatır | ekrana dönülür, hata penceresi çıkmaz | negatif |
| Erişim token'ının süresi dolmuş | bir kez sessizce yenilenir, istek tekrarlanır | edge |
| Yenileme token'ı iptal ya da hesap başka cihazda silinmiş | giriş ekranı, yerel veri temizlenir | negatif |
| Aynı telefonda A çıkar, B girer | A'dan hiçbir şey görünmez, A'nın push token'ı kapalıdır | negatif |
| Apple "E-postamı Gizle" ya da isim verilmemiş | hesap bunlar olmadan çalışır | edge |
| İnternetsizken ya da abonelik varken hesap silme | hiçbir şey yarım silinmez; abonelik uyarısı gösterilir | negatif |

### İzinler
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Bir kez reddedildi, kalıcı reddedildi | uygulama çalışır, Ayarlar yolu sunulur, tekrar tekrar sorulmaz | negatif |
| Uygulama arka plandayken Ayarlar'dan geri alındı | sonraki kullanımda doğru ele alınır | edge |
| Sınırlı fotoğraf erişimi, yaklaşık konum | özellik eldeki izinle çalışır | edge |
| Analitik reddedildi ya da soru henüz cevaplanmadı | hiçbir event ve kullanıcı id'si gönderilmez, her özellik çalışır | negatif |

### Satın alma
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Kullanıcı ödeme penceresini iptal eder | hata yok, premium yok | negatif |
| Ödeme beklemede (yavaş kart, Satın Almak İçin Sor) | premium ancak onaydan sonra; ret olursa kilitli kalır | edge |
| Kart reddedildi, store'a ulaşılamıyor | açık mesaj, premium yok | negatif |
| İade, süre bitişi, ödeme yeniden denemesi, ek süre | premium, entitlement'ı izler | negatif |
| Hiç satın alma yokken ya da ikinci hesapta geri yükleme | açık mesaj; premium yanlışlıkla paylaşılmaz | negatif |
| Ödeme ile onay arasında uygulama kapanır | premium sonraki açılışta görünür | edge |
| Webhook iki kez ya da yanlış sırayla gelir | son durum doğrudur | edge |

### Reklam
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Consent reddedildi, izleme reddedildi | kişiselleştirilmemiş reklam ya da hiç; uygulama eksiksiz çalışır | negatif |
| Reklam yüklenmez | boş delik kalmaz, bekletmez | negatif |
| Reklam yüklüyken kullanıcı premium olur | reklam gösterilmez | edge |
| Ödüllü reklam erken kapatılır | ödül yok, hata yok | negatif |

### Push ve deep link
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Uygulama açık, arka planda, kapalı | üçünde de doğru ekran açılır | edge |
| Payload'da alan eksik ya da bilinmiyor | güvenli başlangıç ekranı, çökme yok | negatif |
| Hedef silinmiş ya da başkasına ait | "bulunamadı", hiçbir ayrıntı sızmaz | negatif |
| Hedef giriş istiyor ve kullanıcı çıkış yapmış | önce giriş, sonra hedef | edge |

### Yaşam döngüsü ve cihazlar
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Form yarımken sistem uygulamayı kapatır | taslak geri gelir ya da temiz başlar | edge |
| Döndürme, bölünmüş ekran, katlanır telefonun açılması, %200 metin | hiçbir şey kesilmez, veri kaybolmaz | edge |
| Az depolama, az bellek, pil tasarrufu | açık mesaj, bozuk dosya kalmaz | negatif |
| Store'daki önceki sürümün üstüne güncelleme | veri taşınır, oturum açık kalır | edge |

### Zaman, dil, bölge
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Cihaz saati yanlış ya da elle değiştirilmiş | ödül ve süre bitişine sunucu saati karar verir | negatif |
| 23:59'dan 00:00'a, 29 Şubat, yaz saati geçişi, yeni saat dilimi | gün atlanmaz, iki kez sayılmaz | edge |
| Desteklenmeyen dil, sağdan sola dil, 0, 1, 2, 5 için çoğul biçimler | yedek dil, aynalı yerleşim, doğru çoğul | edge |

### Cihazdaki veri ve eş zamanlılık
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Yerel veritabanı ya da önbellek bozuk | atılır ve yeniden yüklenir | negatif |
| Boş liste, tek öğe, 10.000 öğe | boş durum; akıcı kaydırma | edge |
| Kaydet ya da satın al'a çift dokunma | tek işlem | negatif |
| İki arama, eski cevap sonra gelir | yeni sonuç kalır | edge |
| Aynı kayıt iki cihazda düzenlenir | belirlenen kural kazanır, sessiz kayıp olmaz | edge |

### Veritabanı ve fonksiyonlar
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| A kullanıcısı B'nin satırını okur, değiştirir ya da siler | 0 satır ve B'nin satırı aynen durur (hata fırlatılmaz) | negatif |
| A, B adına satır ekler | 42501 hatası | negatif |
| Çıkış yapmış istemci özel bir tabloyu okur | 0 satır ya da izin hatası | negatif |
| İstemci `role`, `is_premium`, `created_at` yazar | reddedilir ya da yok sayılır | negatif |
| Fonksiyon token'sız ya da başka kullanıcının id'siyle çağrılır | 401, 403 | negatif |
| Fonksiyona bozuk gövde, dev gövde, çok fazla çağrı | 400, 413, 429 ve hiçbir şey yazılmaz | negatif |

### Zorunlu güncelleme ve ayarlar
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Sürüm minimuma eşit, bir altı ve bir üstü | açılır, engellenir, açılır | edge |
| 1.9.0 ile 1.10.0 karşılaştırması | 1.10.0 daha yenidir (metin değil, sayı) | edge |
| Ayar yok, boş ya da okunamıyor | uygulama normal açılır | negatif |

### Admin panel
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Normal kullanıcı panel adresini açar ya da API'sini çağırır | yalnızca menü değil, sunucu reddeder | negatif |
| İki yönetici aynı kaydı düzenler | çakışma gösterilir | edge |
| Herkese push: yanlış kitle, çift tıklama | sayılı önizleme, onay, tek gönderim | negatif |

### Yapay zekâ özellikleri ve kullanıcı içeriği
| Durum | Beklenen sonuç | Tür |
|---|---|---|
| Model yavaş, sınır aşıldı ya da reddediyor | açık mesaj, uygulama kullanılabilir kalır | negatif |
| Cevap boş, yarım ya da kararlaştırılan biçimde değil | sonuç gibi gösterilmez, kaydedilmez | negatif |
| Girdi talimatları değiştirmeye çalışır | başkasının verisi çıkmaz, uygulamanın kendi kontrolü olmadan işlem yapılmaz | negatif |
| Sağlayıcıya veri gönderme izni reddedildi | özellik kapalı, gerisi çalışır | negatif |
| Bildirilen içerik, engellenen kullanıcı | hemen gizlenir, moderasyon listesine düşer | negatif |

## 4. Zor durumlar nasıl oluşturulur
| Durum | Testte | Cihazda |
|---|---|---|
| Küçük ekran, %200 metin | `tester.view.physicalSize`, `tester.platformDispatcher.textScaleFactorTestValue = 2` | Ayarlar'da yazı boyutu |
| Zaman aşımı, 500, bozuk JSON | sahte repository ya da `package:http/testing.dart` içindeki `MockClient` | `adb shell svc wifi disable`, `adb shell svc data disable` |
| Bekleme süresi, debounce | `fakeAsync` ve `async.elapse(...)` | — |
| Gece yarısı, artık gün | `withClock(Clock.fixed(...), ...)`; yaz saati için `TZ=America/New_York flutter test` | Ayarlar'da tarih ve saat dilimi |
| Arka plan, sistemin kapatması | `tester.binding.handleAppLifecycleStateChanged(...)` | arka plandayken `adb shell am kill <paket>` |
| İzin reddi | sahte izin servisi | `adb shell pm revoke <paket> <izin>`, `xcrun simctl privacy booted revoke <servis> <bundle>` |
| Bozuk deep link | `router.go('/item/unknown')` | `adb shell am start -W -a android.intent.action.VIEW -d "<url>" <paket>`, `xcrun simctl openurl booted "<url>"` |
| Push payload'ı | payload ayrıştırıcının birim testi | `xcrun simctl push booted <bundle> payload.json` |
| Satın alma durumları | RevenueCat Test Store, StoreKit yapılandırma dosyası | Play lisans test kullanıcıları, "reddedilen" ve "yavaş" test kartları |
| Erişilebilirlik | `meetsGuideline(textContrastGuideline)`, `labeledTapTargetGuideline`, `androidTapTargetGuideline` | TalkBack, VoiceOver |
| Panelde sunucu hataları | Playwright `route.fulfill({ status: 500 })`, `route.abort()` | — |

- Riverpod 3, exception ile başarısız olan bir provider'ı kendisi tekrar dener: 10 kez, yaklaşık 38 saniye ve bu sürede hep "yükleniyor" gösterir. Uygulamanın `retry` ayarını bilinçli seç (ör. 2 kısa deneme) ki kullanıcı dönen çark yerine hatayı görsün. Hata testlerinde `ProviderContainer.test(retry: (_, _) => null)` kullan.
- Erişim kuralları: kullanıcı verisi olan her tablo için skill'in `rls_test.sql.template` dosyasını `supabase/tests/<tablo>_rls.test.sql` olarak kopyala.

## 5. Negatif test neyi kanıtlamalı
- Kullanıcının dilinde doğru mesajı; yalnızca "çökmedi" yetmez.
- Hiçbir şeyin yazılmadığını, ücretlendirilmediğini, gönderilmediğini; yalnızca ekrana değil veriye bak.
- Çıkış yolunun çalıştığını: tekrar dene, geri dön, yeniden giriş yap.
- Hata koduyla birlikte `x_failed` event'inin gönderildiğini (RULES Bölüm 14.5).
- Kırılabildiğini: korumayı bir kez kaldır, testin kırmızıya döndüğünü gör, korumayı geri koy.

## 6. Komutlar
```bash
cd apps/mobile && flutter analyze && flutter test
supabase db start && supabase test db
deno test --allow-env --allow-net supabase/functions/tests
pnpm --filter ./apps/panel test
```
