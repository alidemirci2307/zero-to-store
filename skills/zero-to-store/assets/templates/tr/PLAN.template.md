# PLAN — {{PROJE_ADI}} Yol Haritası (İNDEKS)

> Bu dosya indekstir (≤200 satır). Faz detayları `docs/plan/phase-XX-*.md`
> dosyalarındadır. Biten fazlar İŞARETLENİR, silinmez. Subagent görevleri
> faz dosyalarındaki tanımlardan verilir.
> Durum: [ ] bekliyor · [~] ne sürüyor · [x] YYYY-AA-GG · [iptal] gerekçe
> Proje Merkezi bu dosyayı canlı okur: tablo sütunlarını DEĞİŞTİRME;
> süreler `2s`, `1.5s`, `1s30d`, `45d` biçiminde (s=saat, d=dakika).

## Bağımlılık Grafiği
```
P01 sözleşmeler (tipler, sahteler, DB şeması, token'lar, router)
 ├─> P02 giriş ekranları     ├─> P06 giriş + hesap data katmanı
 ├─> P03 onboarding          ├─> P07 özellik A data katmanı
 ├─> P04 özellik A ekranları ├─> P08 admin panel
 ├─> P05 ayarlar, yasal      └─> P09 release kurulumu, store metinleri
 └────────── hepsi ────────────> P10 özellikler arası yolculuklar, yayın
```
Paralel gruplar: G1 = {P01} · G2 = {P02 … P09} · G3 = {P10}. Faz, grubu değil kendi
"Bağlı" fazları bitince başlar (RULES Bölüm 17.4.1). En uzun zincirde faz başına en fazla
2s; zinciri `node hub/server.mjs --status` gösterir.
<!-- Claude Design seçildiyse (RULES Bölüm 3.6): tasarım fazı G1'de P01 ile
birlikte yürür ve her arayüz fazı onun onayına bağlıdır. -->

## Faz İndeksi
| # | Faz | Durum | Bağlı | Grup | Tahmin | Başlangıç | Bitiş | Süre | Dosya |
|---|---|---|---|---|---|---|---|---|---|
| 01 | Temel altyapı | [ ] | — | G1 | 2s | | | | [phase-01](docs/plan/phase-01-altyapi.md) |
| 02 | Auth | [ ] | 01 | G2 | 1.5s | | | | [phase-02](docs/plan/phase-02-auth.md) |

## İstatistik
- Tamamlanan: 0 / N faz (0%)
- Toplam geçen süre: — · Ortalama faz süresi: —
- Tahmini kalan süre: — (paralel gruplar dikkate alınarak)
- 30 dakikadan uzun duraklamalar ve nedeni: —
- Son güncelleme: —

## Faz Tamamlanma Günlüğü
<!-- Her satır "- " ile başlar. Örnek:
- [x] P01 — 2026-09-01 10:00 → 12:10 (2s10d; subagent 1s40d, denetim 30d). Test 31 (8 normal · 13 edge · 10 negatif), TODO +1, ihtiyaç +0, karar +2 -->
