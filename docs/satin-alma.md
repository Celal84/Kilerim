# Kilerim Pro: uygulama içi satın alma kurulumu

Uygulama ve sunucu tarafı hazır (taslak dalda). Satın almanın gerçekten çalışması için aşağıdaki adımları **senin** hesaplarında yapman gerekiyor. Sıra önemli: ① → ② → ③ → ④.

## Karar özeti
| | |
|---|---|
| Ürün | **Kilerim Pro**, tek seferlik (Tüketilmeyen / Non-Consumable). Bir kez ödenir, hep açık kalır, abonelik değil. |
| Fiyat | **99,99 ₺** (App Store Connect / Play Console'dan istediğin an değişir; sunucudaki `PRO_FIYAT` metnini de güncelle) |
| Deneme | **30 gün.** iPhone'da Apple kuralı gereği 0 ₺'lik ayrı ürün (`deneme30`); Android'de hesap açınca. |
| Hesap | Satın almak için hesap **gerekmez**. Hesap açıksa satın alma hesaba bağlanır, 2. cihazda da Pro açılır. |
| Ücretsiz Pro vermek | Yönetim sayfası (docs/sunucu.md) ya da iPhone'da Apple **teklif kodları** ("Kod kullan" düğmesi). |
| Ürün kimlikleri | `com.celal84.kilerim.pro` ve (yalnız iOS) `com.celal84.kilerim.deneme30` |

---

## ① Vergi (Türkiye) — önce bu
> Mali müşavir değilim; başlamadan bir mali müşavire danış.
1. Vergi dairesinden (İnternet Vergi Dairesi'nden de olur) **GVK mükerrer 20/B "mobil uygulama geliştiriciliği" istisna belgesi** al.
2. Bu iş için **ayrı bir banka hesabı** aç, istisna belgesini bankaya ver. Bütün App Store / Google Play geliri bu hesaba gelmeli; banka %15 keser, beyanname yok (2026 sınırı 5.300.000 TL).
3. Hesap bilgisini, başlangıç tarihinden itibaren bir ay içinde vergi dairesine bildir.

## ② Apple (App Store Connect → Business)
1. **Paid Apps Agreement**'ı imzala (yalnızca hesap sahibi; geri alınamaz).
2. **Vergi formu:** Türkiye'de yaşayan birey olarak **W-8BEN**. ABD vatandaşı/mukimi olmadığını beyan et; ABD–Türkiye vergi anlaşmasını seç. Ekrana **W-9** gelirse doldurma, Apple'a yaz.
3. **Banka:** ①'de açtığın özel hesabın IBAN'ı.
4. **Küçük İşletme Programı**'na başvur (komisyon %30 yerine %15): developer.apple.com/app-store/small-business-program
5. **Ürünleri oluştur:** Kilerim → Uygulama İçi Satın Almalar → (+)
   - **Kilerim Pro** — Tür: *Tüketilmeyen*; Ürün kimliği `com.celal84.kilerim.pro`; Fiyat: 99,99 ₺'ye en yakın basamak; Bulunabilirlik: Türkiye; Türkçe ad "Kilerim Pro", açıklama "Sınırsız ürün, kamerayla okuma, 300+ tarif"; İnceleme için ekran görüntüsü: Pro ekranı (`magaza/iap/kilerim_pro_inceleme.png`).
   - **Kilerim Pro – 30 Günlük Deneme** — Tür: *Tüketilmeyen*; Ürün kimliği `com.celal84.kilerim.deneme30`; Fiyat: **Ücretsiz (0 ₺)**; açıklama "30 gün boyunca tüm Pro özellikleri, ücretsiz. Süre bitince kendiliğinden kapanır, ücret alınmaz."
6. **Doğrulama anahtarı:** Users and Access → Integrations → **In-App Purchase** → (+) anahtar oluştur → `.p8` dosyasını indir (bir kez inebilir, sakla). Key ID ve sayfadaki Issuer ID'yi not et. Bunları sunucuya ben ya da sen `wrangler secret put` ile girersin (`APPLE_IAP_KEY`, `APPLE_IAP_KEY_ID`, `APPLE_ISSUER_ID`). Dosyayı sohbete ya da repoya koyma.
7. **Test hesabı:** Users and Access → Sandbox → test kullanıcısı ekle (gerçek olmayan bir e-posta). iPhone'da Ayarlar → App Store → Sandbox Hesabı ile girilir; bu hesapla yapılan satın almalar ücretsizdir.
8. Ürünler **ilk kez uygulamanın yeni sürümüyle birlikte** incelemeye gider (sürüm sayfasında "Uygulama İçi Satın Almalar" bölümünden ikisini de ekle).
9. (İsteğe bağlı) **Teklif kodları:** Kilerim Pro ürününde Offer Codes → ücretsiz, tek kullanımlık kodlar üret; kişiye ver, uygulamada "Kod kullan" ile girer. Kodlar en fazla 6 ay geçerlidir.

## ③ Google Play (Play Console)
1. **Ödeme profili** (satıcı hesabı) aç; banka olarak ①'deki hesap.
2. Kilerim → Gelir elde et → Ürünler → Uygulama içi ürünler → **`com.celal84.kilerim.pro`**, 99,99 ₺, etkinleştir. (Android'de deneme hesapla verildiği için ayrı deneme ürünü yok.)
3. **Doğrulama için servis hesabı:** Google Cloud'da bir servis hesabı ve JSON anahtarı oluştur → Play Console → Kullanıcılar ve izinler → servis hesabının e-postasını davet et, "Finansal verileri görüntüle" ve "Siparişleri ve abonelikleri yönet" izinlerini ver → JSON'u sunucuya `GOOGLE_SERVIS_HESABI` olarak gir.
4. **Lisans test kullanıcıları:** Ayarlar → Lisans testi → kendi Gmail adresin (ücretsiz test satın alması).

## ④ Bundan sonrası (ben yaparım)
- Sunucuyu Cloudflare'e kurmak (docs/sunucu.md) ve anahtarları girmek.
- Uygulamayı sunucu adresiyle derleyip TestFlight'a göndermek; sandbox hesabıyla satın alma, deneme ve geri yüklemeyi gerçek iPhone'da denemek.
- App Store "Uygulama Gizliliği": **Satın Almalar** (satın alma geçmişi) ve **Kullanıcı İçeriği** + **Tanımlayıcılar** (hesap açanlar için, kullanıcıyla ilişkili, izleme yok). Play "Veri güvenliği" formu da aynı.
- İnceleme notu ve mağaza açıklaması (Pro ve fiyat bilgisi) — `magaza/` hazır.

## Kurallar (neden böyle?)
- **App Store 3.1.1:** Özellik açmak için uygulama içi satın alma şart; kendi kodun/şifren tek başına yetmez. Ücretsiz zaman sınırlı deneme, 0 ₺'lik tüketilmeyen ürünle verilir.
- **"Satın alımları geri yükle"** düğmesi zorunlu (var).
- **Hesap zorunlu değil:** Satın alma hesap açmaya bağlanmadı; Apple, hesap gerektirmeyen bir şey için kayıt zorunluluğunu reddedebiliyor.
- **Hesap silme** uygulama içinde (var).
