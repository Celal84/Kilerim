# Kilerim hesap sunucusu (Cloudflare)

Kayıt/giriş, 30 gün Pro deneme, Pro süresi, hesap başına 2 cihaz, cihazlar arası liste eşitleme, hesap silme ve senin kullandığın **yönetim sayfası**. Kod: `sunucu/` (Cloudflare Workers + D1, ücretsiz plan yeterli).

## Bir kez kurulum (bilgisayarda, `sunucu/` klasöründe)
1. `npm install`
2. `npx wrangler login` (Cloudflare hesabınla tarayıcıda onayla)
3. `npx wrangler d1 create kilerim` → çıkan `database_id`'yi `wrangler.jsonc` içine yaz
4. `npm run db:uzak` (tabloları oluşturur)
5. `npx wrangler secret put YONETIM_ANAHTARI` → uzun, tahmin edilemez bir anahtar gir (yönetim sayfasının şifresi; kimseyle paylaşma)
6. `npm run deploy` → adres `https://kilerim-sunucu.<hesap-adın>.workers.dev` olur
7. Uygulamayı bu adresle derle: `VITE_SUNUCU=https://kilerim-sunucu.<hesap-adın>.workers.dev npm run build:ios` (GitHub Actions/merkez hatlar için `VITE_SUNUCU` değişkeni eklenir)

## Pro vermek (yönetim sayfası)
`https://kilerim-sunucu.<hesap-adın>.workers.dev/yonetim` → yönetim anahtarını gir.
- **Yeni hesap aç ve Pro ver**: kullanıcı adı yaz, süreyi seç (30 gün / 3 ay / 1 yıl / süresiz). Şifre boşsa okunması kolay bir şifre üretilir (ör. `kavu-tepe-limo-47`). "Mesajı kopyala" ile kişiye gönder.
- **Var olan hesaba Pro**: listede "+1 yıl", "+30 gün", "Süresiz"; "Pro kaldır".
- **Şifre sıfırla**: yeni şifre üretir, hesabı tüm cihazlardan çıkarır.
- **Cihazlar**: hesaba bağlı cihazları gör, birini çıkar.
- **Sil**: hesabı ve listesini kalıcı siler.

## Kurallar
- Kayıtta 30 gün Pro deneme; aynı cihazla ikinci hesap açılırsa deneme verilmez.
- Hesap en fazla 2 cihazda açık (`MAKS_CIHAZ`); üçüncüde kullanıcı birini çıkarır.
- Ücretsiz sürümde en fazla 10 ürün (`UCRETSIZ_URUN`); kamerayla okuma ve tüm tarifler Pro.
- 8 hatalı girişte hesap 15 dakika kilitlenir. Şifreler PBKDF2 (100.000 tur) ile saklanır, oturum anahtarlarının yalnızca özeti tutulur.

## Yerelde deneme
`printf 'YONETIM_ANAHTARI=deneme\n' > .dev.vars && npm run db:yerel && npm run dev` → `http://127.0.0.1:8787`; uygulama: `VITE_SUNUCU=http://127.0.0.1:8787 npm run dev`.

## Mağaza kuralları (önemli)
- **App Store 3.1.1**: Uygulama içindeki özellikler uygulamanın kendi kodlarıyla/şifreleriyle açılamaz. Yayından önce Pro, App Store **uygulama içi satın alma** olarak da sunulmalı (3.1.3(b) çok platformlu hizmet). Ücretsiz vermek için App Store Connect **teklif kodları** (offer codes) kullanılabilir. Satın alma eklenince sunucuya makbuz doğrulama (`pro_kaynak = app_store`) eklenecek.
- **Google Play**: Uygulama içinde satılan dijital özellik Google Play Faturalandırma ile satılmalı; ücretsiz Pro hesapları vermek sorun değil.
- **Hesap silme**: Apple ve Google, hesap açılan uygulamalarda uygulama içinden hesap silmeyi şart koşar (Ayarlar → Hesabım → Hesabı sil, hazır).
- **Gizlilik**: Artık kullanıcı adı, cihaz adı ve liste sunucuda tutuluyor. App Store "Uygulama Gizliliği" ve Play "Veri güvenliği" formları "Veri toplanmıyor"dan güncellenmeli (Kullanıcı içeriği + Tanımlayıcılar, izleme yok, kullanıcıyla ilişkili).
