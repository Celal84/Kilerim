# Değişiklikler

## Plan – 21.12.2026 (yayınlanmadı)
- Uygulama içi satın alma: Kilerim Pro tek seferlik (99,99 ₺); iPhone'da 30 gün deneme 0 ₺'lik ürünle; "Satın alımları geri yükle", iPhone'da "Kod kullan" (Apple teklif kodları). Hesap gerekmez; hesap açıksa satın alma hesaba bağlanır, 2. cihazda da açılır. Sunucu satın alımları Apple (App Store Server API) ve Google Play'e doğrulatır, bir satın alma tek hesaba bağlanır. Kurulum: docs/satin-alma.md.
- Paylaşım: Gist ID ve token ayrı ayrı kaydedilir (her birinin yanında 📋 yapıştır ve Kaydet); yedek dosyası bunları da içerir (isteğe bağlı, uyarıyla), yüklemede sorulur.
- Hesap: kullanıcı adı + şifreyle kayıt/giriş, kayıtta planlar, 30 gün Pro deneme, hesap başına 2 cihaz ve cihazlar arası otomatik eşitleme, şifre değiştirme, hesabı silme.
- Pro: ücretsiz sürümde en fazla 10 ürün; kamerayla barkod/tarih okuma ve 307 tarifin tamamı Pro.
- Yönetim sayfası (sunucu/yonetim): hesap açıp Pro verme, süre uzatma, şifre sıfırlama, cihaz çıkarma. Kurulum: docs/sunucu.md.
- Düzeltme: alttan açılan sayfalardaki seçim kutuları dokunuşla seçilemiyordu.
- Tarif kütüphanesi 36'dan 307 tarife çıktı (Türk mutfağı ağırlıklı: çorbalar, etli yemekler, zeytinyağlılar, bakliyat, pilavlar, hamur işleri, kahvaltılıklar, mezeler, tatlılar…).
- Tarifler sayfasında tüm tarifler: arama (tarif ya da malzeme), 17 kategori, evde malzemesi en çok olan önce, "Daha fazla göster".
- Yeni uygulama simgesi: filizli kavanoz ve durum renkleri (kırmızı, sarı, yeşil); başlıkta da logo.
- Sanal dolap belirginleşti: buzdolabı kasası, kapı kolu, tavan ışığı, kalın cam raflar, raf etiketleri.

## 1.3.0 – 20.12.2026
- Yiyecek & Malzeme Kütüphanesi: 91 hazır ürün; dokununca ad, kategori, yer, birim ve tahmini tarih hazır gelir.
- Miktar artık sayı + birim (adet, kg, g, lt, ml, bağ, paket, kavanoz, şişe, kutu). Birim kendiliğinden seçilir: sıvılar lt, yumurta adet, sebze kg, maydanoz bağ…
- Ürün adını yazarken kütüphaneden öneri; tanınan üründe kategori, yer ve birim kendiliğinden gelir.
- Ürün kartlarında, sanal dolapta ve formda gerçek ürün fotoğrafları (35 ürün; tasarım görsellerinden kalite kaybı olmadan kesildi).
- Alt menünün ortasında "Hızlı ekle" düğmesi.

## 1.2.0 – 20.12.2026
- Sanal dolap görünümü: ürünler kategorilere göre raflarda (Liste / Sanal dolap arasında geçiş, seçim hatırlanır).
- Tarihi geçen ürünlerde kırmızı ünlem işareti ve ⚠ uyarısı.
- Tariflerde renk açıklaması (sarı acil, yeşil evde var, gri eksik) ve tarif simgeleri.
- Ürün formunda simgeler (kategori, yer, tarih).
- Açılış ekranında meyve-sebze fotoğrafı.
- Ayarlar'da tema seçimi: Otomatik, Krem, Nane, Koyu.

## 1.1.0 – 20.12.2026
- Kategori ve yer için "Kendin yaz" seçeneği; yazılanlar listeye eklenir (Ayarlar'dan kaldırılabilir).
- Ana sayfa modern kartlara geçti: üstte özet kartı, ürünler "Tarihi geçenler" (kırmızı), "Son kullanması yaklaşanlar" (sarı) ve "Diğerleri" (yeşil) başlıklarında.
- Ürün kartlarında kategori simgesi.

## 1.0.0 – 20.12.2026
- İlk sürüm: dolap yerlerine göre ürün listesi, son kullanma tarihine göre renkler (geçti / 3 gün / 7 gün).
- Barkod okuma (Open Food Facts'ten ürün adı), paketteki tarihi kamerayla okuma (cihaz üzerinde OCR).
- Tarihi yaklaşan ürünlerle basit tarif önerileri.
- Evdekilerle paylaşım: GitHub Gist ile eşitleme.
- Yedek indirme/yükleme, Güncelle butonu, internetsiz çalışma.
