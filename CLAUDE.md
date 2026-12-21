# CLAUDE.md

Bu dosya yalnızca koddan anlaşılamayan kuralları içerir. Kesin yasaklar `.claude/settings.json` içinde, kontroller `scripts/check.sh` ve GitHub Actions'ta.

## Kontrol
- İş, `scripts/check.sh` geçmeden bitmiş sayılmaz. Projeye özel derleme ve test adımlarını bu dosyaya ekle.
- Aynı kontroller her push ve PR'da `.github/workflows/check.yml` ile çalışır.
- Davranışı değişen her işte, bitirmeden önce `verify` skill'iyle uygulamayı çalıştırıp dene.
- Soru gerekiyorsa işe başlamadan önce hepsini tek seferde sor.

## Sürüm yayınlama
Yeni sürüm hazır olduğunda ya da APK istendiğinde, ayrıca söylenmesini beklemeden uygula.
1. Değişiklikler commit/push edilmiş olmalı.
2. Sürüm: hata düzeltme → son rakam (1.2.3 → 1.2.4), yeni özellik → ortadaki rakam (1.2.3 → 1.3.0). Emin değilsen tek kısa soru sor. Yeni sürümü repodaki sürüm dosyasına yaz.
3. Adlandırma her zaman `UygulamaAdı_vX.Y.Z`.
4. GitHub'da `UygulamaAdı_vX.Y.Z` adıyla release/tag aç.

**Web:** Sürüm uygulamanın başlığında görünür (ör. "Emsal Hesabı v1.3.0"). Yalnızca GitHub'da durur, Drive'a kopyalanmaz.

**APK:**
- `UygulamaAdı_vX.Y.Z.apk` hem GitHub release'ine hem Drive'daki "Claude Apk" klasörüne yüklenir.
- Drive: önce yeni sürümü yükle. Başarılıysa aynı uygulamanın eski dosyasını çöpe at (kalıcı silme yok); başka uygulamaların dosyalarına dokunma. Yükleme başarısızsa eskiye dokunma ve bildir.

**Bildirim:** Sonunda tek cümle: uygulama, eski → yeni sürüm, kayıt yeri (web: GitHub, APK: Drive).

## Güncelle butonu
Her uygulamada "Güncelle" butonu olur. Açılışta GitHub'daki son release kontrol edilir, yeni sürüm varsa butonda gösterilir; güncelleme butona basınca yapılır. APK'lar GitHub release'inden indirilir.

## Android APK
- İmza anahtarı (keystore) ve şifresi repoya asla girmez. GitHub Actions secret'larında durur: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`. Anahtar yeni üretildiyse kullanıcıya `gh secret set` ile eklemesini söyle ve bir yedeğini kendisinde tutmasını hatırlat.
- Uygulama başına tek, kalıcı anahtar; her sürüm aynı anahtarla imzalanır (değişirse güncelleme üstüne kurulmaz).
- Dağıtılan APK imzalı release derlemesidir, debug değil.
- Manifest'te yalnızca kullanılan izinler olur. Hassas izinden (erişilebilirlik, bildirim, konum, kamera) önce ne için kullanıldığını anlatan ekran gösterilir.
- Paket adı ve imza sertifikasının SHA-256 parmak izi README'ye yazılır.

## Gizli bilgiler
Token, API anahtarı ve Gist ID koda, commit'e, release'e veya uygulama paketine gömülmez. Kullanıcı ekrandan girer ya da secret olarak tanımlanır.

## Yeni repo ve eşitleme
- Yeni repolar bu şablondan açılır.
- Mevcut bir repoda yeni güncelleme ya da sürüm istendiğinde, önce o reponun CLAUDE.md'sinin ortak kısmını `Celal84/SABLON` reposundaki güncel CLAUDE.md ile eşitle. Repoya özel bölümleri koru. Kontrol dosyalarını (check.sh, hook, settings) ekleme.

## Platformlar arası eşitleme (GitHub Gist)
Ne zaman: Kullanıcı verisi saklayan her uygulamada (kayıt, ayar, liste, hesap sonucu vb.). Veri tutmayan uygulamalarda gerekmez; emin değilsen başta sor.
Amaç: Aynı uygulamanın Web, APK (Android), iOS ve Windows sürümleri aynı veriyi görsün.

### Kullanıcının yapacağı (uygulama başına bir kez)
- GitHub'da gizli (secret) Gist oluşturur, içine `UygulamaAdı_sync.json` dosyası koyar (içerik: `{}`).
- Uygulama için ayrı bir token oluşturur (fine-grained, yalnızca "Gists: Read and write").
- Her cihazda uygulamanın Ayarlar ekranına Gist ID ve token girer.

### Token saklama
- Web: localStorage (Ayarlar'da "ortak bilgisayarda kullanma" uyarısı)
- Android: EncryptedSharedPreferences / Keystore
- iOS: Keychain
- Windows: Credential Manager (DPAPI)
- Token log'a, hata mesajına veya ekrana açık yazılmaz (yalnızca son 4 karakter).

### Veri formatı (tüm platformlarda aynı)
```json
{
  "app": "UygulamaAdı",
  "schemaVersion": 1,
  "updatedAt": "2026-12-05T10:00:00Z",
  "updatedBy": "cihazId",
  "records": [
    { "id": "uuid", "updatedAt": "ISO-8601 UTC", "deleted": false, "data": {} }
  ],
  "settings": { "updatedAt": "ISO-8601 UTC", "data": {} }
}
```
- Her kaydın benzersiz `id` (UUID) ve `updatedAt` (UTC) alanı olur.
- Silinen kayıt listeden çıkarılmaz, `deleted: true` yapılır. 90 günden eski silinmiş kayıtlar temizlenebilir.
- Her cihaz ilk açılışta kalıcı bir `cihazId` üretir.
- Format değişirse `schemaVersion` artırılır ve eski formatı dönüştüren kod yazılır.

### Eşitleme akışı
1. Çek: `GET https://api.github.com/gists/{gistId}` (`Authorization: Bearer {token}`). `truncated: true` ise içeriği `raw_url`'den oku.
2. Birleştir: aynı `id` için `updatedAt`'i yeni olan kazanır; yalnızca bir tarafta olan kayıt diğerine eklenir.
3. Gönder: sonuç farklıysa `PATCH https://api.github.com/gists/{gistId}`.
4. Birleşmiş veriyi yerelde kaydet, son eşitleme zamanını sakla.

### Ne zaman eşitlenir
- Açılışta ve uygulama tekrar öne geldiğinde.
- Her değişiklikten ~5 sn sonra (art arda değişiklikler tek gönderimde).
- Ayarlar'daki "Şimdi eşitle" butonuyla.
- İnternet yoksa yerelde çalışmaya devam eder; değişiklikler kuyrukta bekler.

### Arayüz ve sınırlar
- Ayarlar: Gist ID, token, "Bağlantıyı test et", "Şimdi eşitle", son eşitleme zamanı, durum (✓ eşit / ⏳ bekliyor / ⚠ hata).
- Hata mesajları Türkçe: 401 → "Token geçersiz", 404 → "Gist bulunamadı", 403/429 → "GitHub limiti, sonra tekrar denenecek", ağ hatası → "Çevrimdışı".
- Gist yalnızca metin/JSON içindir; fotoğraf, PDF gibi dosyaları koyma.
- Dosyayı ~1 MB altında tut; büyürse `UygulamaAdı_sync_1.json` … diye böl.
- Eşitleme tek bir `sync` modülünde toplanır; tüm platformlar aynı formatı ve birleştirme kuralını kullanır.

## Bu repoya özel (Kilerim)
- iPhone uygulaması (Capacitor 8.6 iOS, bundle ID `com.celal84.kilerim`) + aynı kodun web sürümü (GitHub Pages, `.github/workflows/pages.yml`) + Android (Google Play, paket adı aynı).
- Android kabuğu repoda tutulmaz; `play-yayinla` skill'i ve `Celal84/play-yayin` merkez hattı (`./yayinla.sh`) her yayında üretir. İzinler `magaza/play/izinler.txt`, Play'e özel metinler `magaza/play/`. Ayrıntılar `docs/google-play.md`.
- Sürüm `package.json` → `version`; ekranda "Kilerim vX.Y.Z". iOS yayını `ios-yayinla` skill'i ve `Celal84/ios-yayin` merkez hattıyla; ayrıntılar `docs/app-store.md`.
- Güncelle butonu: web ve Android → GitHub'daki son release (`Kilerim_vX.Y.Z`; Android'de Play sayfasını açar), iOS → App Store sürümü (iTunes lookup).
- Paylaşım GitHub Gist ile (`src/sync.ts`, dosya `Kilerim_sync.json`).
- Arayüz değişince `scripts/ekran-goruntuleri.py` ile `magaza/ekranlar/tr/` yenilenir.
- `tasarim/`: Gemini'de hazırlanan tasarım taslakları (uygulamaya uyarlandı; mağazaya doğrudan konmaz). Açılış ekranı `tasarim/gemini_yigin.png`'den `scripts/ikon.py` ile üretilir.
- Ürün fotoğrafları (`public/urunler/`) kullanıcının hazırladığı `tasarim/gemini_kutuphane*.png` görsellerinden `scripts/urun-gorselleri.py` ile kesilir; kalite düşürülmez (yeniden boyutlandırma/sıkıştırma yok). Yeni ürün eklenince `src/katalog.ts` güncellenir.
- Tarifler `src/tarifler/*.ts` dosyalarında satır satır (`Ad|kategori|süre|simge|malzemeler|yapılış`); yeni tarif eklemek için satır eklemek yeter. Simge `scripts/logo.py` (a/b/c seçenekleri, uygulanan: a).
- Hesap ve Pro: `src/hesap.ts` + `sunucu/` (Cloudflare Worker + D1). Sunucu adresi derlemede `VITE_SUNUCU`; boşsa hesap özellikleri "yakında" görünür. Pro kuralları: ücretsiz 10 ürün, kamera ve tüm tarifler Pro, kayıtta 30 gün deneme, hesap başına 2 cihaz. Kurulum ve mağaza kuralları `docs/sunucu.md`. iOS'ta Pro yayından önce uygulama içi satın almayla da sunulmalı (App Store 3.1.1).
- Satın alma: `src/magaza.ts` (@capgo/native-purchases), sunucu doğrulaması `sunucu/src/magaza.js`. Ürünler `com.celal84.kilerim.pro` (tek seferlik) ve iOS'ta `com.celal84.kilerim.deneme30` (0 ₺ deneme). Senin yapacakların: `docs/satin-alma.md`. Denemeler için `VITE_SAHTE_MAGAZA=1` (uygulama) ve `SAHTE_DOGRULAMA=1` (sunucu `.dev.vars`) — üretimde asla açılmaz.
