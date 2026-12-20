# Kilerim

Evdeki baharatların, meyvelerin, sebzelerin ve paketli gıdaların son kullanma tarihlerini takip eden iPhone uygulaması (web sürümü de var).

- **Web:** https://celal84.github.io/Kilerim/ (Safari → Paylaş → Ana Ekrana Ekle)
- **iPhone uygulaması:** App Store / TestFlight (`docs/app-store.md`)

## Özellikler
- Ana sayfa: tarihi geçenler (kırmızı, ünlemli), yaklaşanlar (sarı, 7 gün), diğerleri (yeşil). Liste ya da sanal dolap (raf) görünümü.
- Temalar: Otomatik, Krem, Nane, Koyu.
- Kütüphane (`src/katalog.ts`): hazır ürünler; birim (sıvı lt, yumurta adet, sebze kg, maydanoz bağ…), tahmini raf ömrü, yer ve fotoğraf. Fotoğraflar `scripts/urun-gorselleri.py` ile `tasarim/` görsellerinden kırpılır (yeniden örnekleme yok).
- Dolap yerleri (Buzdolabı, Derin dondurucu, Kiler, Baharat dolabı, Meyve sebze sepeti; düzenlenebilir), arama.
- Barkod okutma → ürün adı (Open Food Facts, anahtar gerekmez). Bilinmeyen barkodun adı bir kez yazılınca hatırlanır.
- Paketteki son kullanma tarihini kamerayla okuma (Tesseract, cihaz üzerinde, internetsiz).
- Tarih yazmayan ürünler için kategoriye göre tahmini raf ömrü.
- Bitmek üzere olan ürünlerle basit tarif önerileri (uygulama içinde, internetsiz).
- Evdekilerle paylaşım: GitHub Gist eşitlemesi (SABLON kuralı). Ayarlar ekranında adım adım anlatılır.
- Yedek indir/yükle, Güncelle butonu.

## Geliştirme
```
npm install
npm run dev        # yerel
npm test           # birim testleri
npm run build      # web derleme (dist/)
npm run build:ios  # web derleme + iOS kabuğunu eşitle
```
Kod: `src/dates.ts` (renkler, OCR metninden tarih), `src/store.ts` (veri, birleştirme), `src/sync.ts` (Gist), `src/recipes.ts` (tarifler), `src/scanner.ts` (kamera, barkod, OCR), `src/update.ts` (Güncelle), `src/main.ts` (arayüz).
