# Google Play (Android) – Kilerim

- Kabuk: Capacitor 8.6 Android. `android/` repoda tutulmaz; `Celal84/play-yayin` merkez hattı her yayında `cap add android` ile üretir.
- Paket adı: `com.celal84.kilerim` (iOS bundle ID ile aynı). Sürüm `package.json` → `version`.
- Yayın: `play-yayin` deposunda `./yayinla.sh --test <Kilerim yolu>` (dahili test) ya da `./yayinla.sh <Kilerim yolu>` (üretim). Claude'a "Kilerim'i Play'de yayınla" demek yeter.
- İzin: yalnızca `CAMERA` (`magaza/play/izinler.txt`): barkod ve tarih okuma, önce uygulama içi açıklama ekranı.
- Mağaza: iOS metinleri (`magaza/metadata/tr/`) ortak; `magaza/play/short_description.txt` Play'e özel kısa açıklama.
- Güncelle butonu: Android'de GitHub'daki son release'e bakar, Play sayfasını açar.

## Uygulama başına bir kez (Play Console)
1. Uygulama oluştur: ad "Kilerim", Türkçe, Uygulama, Ücretsiz.
2. `./yayinla.sh --test` ile AAB üret, Artifacts'tan indir, Dahili test → Yeni sürüm ile elle yükle.
3. Uygulama içeriği: gizlilik politikası `https://celal84.github.io/Kilerim/gizlilik.html`, reklam yok, veri güvenliği "veri toplanmıyor", içerik derecelendirmesi, hedef kitle.
4. Ülkeler: Türkiye.
