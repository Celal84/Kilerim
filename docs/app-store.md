# App Store (iOS) – Kilerim

- Kabuk: Capacitor 8.6 iOS (`ios/`, SPM). Web: Vite → `dist/` → `npx cap sync ios` (paket içinde, internetsiz açılır; tarih okuma dosyaları `public/tess/` derlemede kopyalanır).
- Bundle ID: `com.celal84.kilerim`. Yalnız iPhone, yalnız dikey. Kategori: Yemek ve İçecek.
- Sürüm: `package.json` → `version`. `npm run build:ios` web derleme + iOS eşitleme.
- Yayın: `ios-yayin` merkez hattı (`./yayinla.sh <bu depo>`); mağaza sayfası `magaza/` klasöründen otomatik yazılır.
- Simge/açılış: `python3 scripts/ikon.py`. Ekran görüntüleri: `npm run build && npx vite preview --port 4173 &` sonra `python3 scripts/ekran-goruntuleri.py`.
- Gizlilik/destek sayfası: `public/gizlilik.html` → GitHub Pages `https://celal84.github.io/Kilerim/gizlilik.html` (Pages kaynağı: GitHub Actions, `.github/workflows/pages.yml`).

## İzinler
- Kamera (`NSCameraUsageDescription`): barkod ve son kullanma tarihi okuma. Önce uygulama içinde açıklama ekranı gösterilir.
- Fotoğraflar (`NSPhotoLibraryUsageDescription`): "Fotoğraftan" ile okuma.

## Uygulama Gizliliği yanıtı (App Store Connect, bir kez)
Veri toplanmıyor; izleme yok. (Barkod numarası Open Food Facts'e sorulur, kişiyle ilişkilendirilmez. Paylaşım kullanıcının kendi GitHub Gist'inde.)

## Uygulama başına bir kez (App Store Connect sitesi)
1. Uygulama kaydı: ad "Kilerim", birincil dil Türkçe, bundle ID `com.celal84.kilerim`, SKU `kilerim`.
2. Fiyat ve Bulunabilirlik: Ücretsiz, yalnızca Türkiye.
3. Uygulama Gizliliği: "Veri toplamıyoruz", Gizlilik Politikası URL'si yukarıdaki adres.
