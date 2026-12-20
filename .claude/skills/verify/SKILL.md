---
name: verify
description: Uygulamayı gerçekten çalıştırıp değişikliği uçtan uca dene. Bir değişikliği bitmiş saymadan ve sürüm yayınlamadan önce kullan.
---

Amaç: Değişikliğin kullanıcının göreceği şekilde çalıştığını göstermek. `scripts/check.sh` derlemeyi ve testleri kontrol eder; bu skill uygulamayı açıp kullanır.

Repoda hangi tür proje varsa yalnızca o bölümü uygula. Hiçbiri uymuyorsa uygulamayı en yakın yolla çalıştır ve ne yaptığını raporla.

## Web / PWA (index.html, package.json, vite vb.)
1. Uygulamayı başlat (`npm run dev`, `npm run preview` ya da `python3 -m http.server 8000`) ve adres 200 dönene kadar bekle.
2. Headless tarayıcıyla değişen sayfanın ekran görüntüsünü al:
   `npx -y playwright install chromium` (ilk seferde), sonra `npx -y playwright screenshot --full-page --viewport-size=390,844 <adres> verify-mobil.png`
3. Değişen akışı Playwright ile adım adım dene (buton, form, hesaplama sonucu). Tarayıcı konsolunda hata varsa raporla.
4. Başlıkta sürüm numarasının göründüğünü kontrol et.

## Android APK
1. Emülatör var mı bak: `emulator -list-avds`. Varsa:
   - `emulator -avd <ad> -no-window -no-audio &`, ardından `adb wait-for-device` ve `adb shell getprop sys.boot_completed` 1 olana kadar bekle.
   - `adb install -r <apk>`, `adb shell monkey -p <paket> -c android.intent.category.LAUNCHER 1`
   - Birkaç saniye bekle, `adb exec-out screencap -p > verify-apk.png` ile ekran görüntüsü al.
   - `adb logcat -d | grep -E "FATAL|AndroidRuntime"` boş olmalı.
2. Emülatör yoksa (bulut oturumlarında genelde yoktur): APK'yı derle, `aapt2 dump badging <apk>` ile paket adı, sürüm ve izinleri kontrol et ve emülatörde denenemediğini açıkça yaz.

## Windows / Python
1. Bağımlılıkları kur, varsa testleri çalıştır (`pytest`).
2. Uygulamayı başlat ya da ana modülü içe aktararak açılışta hata olmadığını göster. Ağ veya ekran gerektiren kısımlar burada denenemiyorsa bunu yaz.

## ESP32 / Arduino
1. Kodu derle (`arduino-cli compile` ya da `pio run`). Kart tanımı ve kütüphaneler eksikse kur.
2. Karta yükleme yapma; donanım kullanıcıdadır. Derlemenin geçtiğini ve bellek kullanımını raporla.

## Rapor
Çalıştırdığın komutları, gördüğün sonucu ve ekran görüntülerinin yolunu yaz. Bunlar olmadan "çalışıyor" deme. Denenemeyen bir adım varsa nedenini söyle.
