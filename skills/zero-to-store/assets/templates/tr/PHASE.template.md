# Faz {{NO}}: {{FAZ_ADI}}

> Durum: [ ] · Bağlı: {{ONCUL_FAZLAR}} · Bloklar: {{SONRAKI_FAZLAR}} ·
> Paralel grup: {{GRUP}} · Tahmin: {{SURE}} · Gerçekleşen: —

## Amaç ve Kapsam
- Yapılacak: ...
- YAPILMAYACAK (kapsam dışı): ...
- **Kurallar:** ilk satırdan önce okunacak `docs/RULES.md` bölümleri: 2, 19, ... (ekranlar: 3, 4 · veri: 13, 20 · giriş: 5 · satın alma ve reklam: 8 · push: 9 · panel: 7 · web sitesi: 6, 10 · yayın: 12)

## Dosyalar / Klasör Yapısı
- Bu faz SADECE şu klasörlerde çalışır: `apps/mobile/lib/features/xxx/`, `apps/panel/src/features/xxx/`, ...
- Commit scope'u: `feat(mobile)`, `feat(panel)`, `feat(web)`, `feat(supabase)` — uygulama başına ayrı commit
- Ortak dosyalara dokunma ihtiyacı (router/DI/ARB/migration): ... —
  entegrasyon adımında ana session birleştirir.

## Base Yapılar, Component'ler, Paketler
- ...

## DB / API / Kanallar
- ...

## Kesişen Konular (RULES.md Bölüm 17.3.1 — hepsi doldurulur, ilgisizse "yok")
- **Analytics event'leri:** event_adı(parametreler) — ne zaman
- **Crashlytics:** breadcrumb/non-fatal noktaları
- **i18n:** metin anahtarları + diller
- **Back tuşu:** ekran bazında
- **Loading/empty/error/offline:** ekran bazında
- **Reklam:** format + yerleşim + premium muafiyeti / yok
- **Bildirim:** payload route + tıklama hedefi / yok
- **RLS/güvenlik:** etkilenen tablolar / yok
- **Admin panel senkronu:** gereken panel ekranı / yok
- **Önceden verilen kararlar:** bu fazın yeniden açmayacağı seçimler ve gerekçeleri (RULES Bölüm 17.11) / yok
- **Tasarım:** bu fazın uyguladığı artboard'lar (`docs/design/DESIGN.md`) / yok
- **Anahtarlar ve hesaplar:** bu fazın neye ihtiyacı var ve kim alacak — Claude (nasıl: `hub/SECRETS.md`) ya da kullanıcı (İhtiyaç Merkezi kayıt id'si + `onlyUser` gerekçesi) / yok
- **Docs güncellemesi:** faz sonunda güncellenecek docs/ dosyaları

## Test Matrisi
<!-- RULES Bölüm 19: koddan ÖNCE, docs/TESTING.md kataloğundan yazılır.
Tür: normal, edge (geçerli ama uç) ya da negatif (çalışmamalı ya da ters gidiyor). Her özellikte
üçü de vardır; edge + negatif satırlar normallerden fazladır.
Test: `test dosyası` → testin adı ya da "elle: neden otomatikleştirilemiyor". Hub dosyanın içine
bakar: boş, atlanan ya da olmayan test sayılmaz.
Faz yeni bir davranış eklemiyorsa tablo yerine "yok — gerekçe" yazılır.
Örnek:
| T4 | negatif | kaydetme isteği zaman aşımına uğrar | çevrilmiş hata, çift kayıt yok, tekrar dene çalışır | `apps/mobile/test/features/profile/save_test.dart` → a timeout saves nothing twice | -->
| # | Tür | Durum | Beklenen sonuç | Test |
|---|---|---|---|---|
| T1 | normal | ... | ... | ... |
| T2 | edge | ... | ... | ... |
| T3 | negatif | ... | ... | ... |

## Bitti Kriterleri
<!-- İş ilerledikçe işaretle: Proje Merkezi ilerlemeyi bu kutulardan canlı gösterir. -->
- [ ] Ekranı olan fazlar: `test/design` görüntüleri artboard'larla karşılaştırıldı; farklar düzeltildi ya da `docs/design/REVIEW.md` içinde açıklandı (Bölüm 3.13)
- [ ] ...
- [ ] Test matrisinin her satırı geçiyor, edge ve negatif satırlar dahil
- [ ] Her kritik negatif test, koruması kaldırılınca bir kez kırılırken görüldü (RULES Bölüm 19.7)
- [ ] Android emulator + iOS simulator'da doğrulandı
- [ ] Ana session denetimi geçti (kurallar + kesişen konular kodda mevcut)
- [ ] İlgili docs/ dosyaları güncellendi, PLAN.md indeksi işaretlendi

## Bağımlılıklar
- Önceki fazlardan gelen: ...
- Sonraki faza devredilen: ...
