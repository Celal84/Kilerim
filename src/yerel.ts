// Telefona özgü saklama: listenin ikinci kopyası (uygulama klasöründe dosya), token için güvenli
// anahtar deposu (iOS Keychain / Android Keystore) ve yedek için paylaş menüsü. Web'de kullanılmaz.

import { Capacitor } from '@capacitor/core';
import { coz, type Veri } from './store';

/** VITE_YEREL_DENEME=1 yalnızca denemeler içindir: eklentilerin tarayıcı karşılıklarıyla aynı yolu çalıştırır. */
export function yerelDepoVar(): boolean {
  return Capacitor.isNativePlatform() || import.meta.env.VITE_YEREL_DENEME === '1';
}

// Yazma yarıda kesilirse diğeri sağlam kalsın diye iki dosya sırayla kullanılır.
const DOSYALAR = ['kilerim-kopya-1.json', 'kilerim-kopya-2.json'];
let sira = 0;
let yazma: Promise<void> = Promise.resolve();

export interface Kopya {
  zaman: string;
  gistId?: string;
  veri: Veri;
}

async function dosyaSistemi() {
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
  return { Filesystem, Directory, Encoding };
}

/** En yeni sağlam kopyayı döndürür. */
export async function kopyaOku(): Promise<Kopya | null> {
  const { Filesystem, Directory, Encoding } = await dosyaSistemi();
  let en: Kopya | null = null;
  for (const [i, path] of DOSYALAR.entries()) {
    try {
      const r = await Filesystem.readFile({ path, directory: Directory.Library, encoding: Encoding.UTF8 });
      const j = JSON.parse(String(r.data));
      const veri = coz(JSON.stringify(j.veri));
      if (veri && typeof j.zaman === 'string' && (!en || j.zaman > en.zaman)) {
        en = { zaman: j.zaman, gistId: j.gistId || undefined, veri };
        sira = 1 - i;
      }
    } catch {
      /* dosya yok ya da yarım */
    }
  }
  return en;
}

/** Yazmalar sıraya girer; hata listeyi etkilemez (ana kayıt ayrıca durur). */
export function kopyaYaz(veri: Veri, gistId?: string): Promise<void> {
  const data = JSON.stringify({ zaman: new Date().toISOString(), gistId, veri });
  yazma = yazma.then(async () => {
    try {
      const { Filesystem, Directory, Encoding } = await dosyaSistemi();
      await Filesystem.writeFile({ path: DOSYALAR[sira], directory: Directory.Library, encoding: Encoding.UTF8, data });
      sira = 1 - sira;
    } catch {
      /* sonraki değişiklikte yeniden denenir */
    }
  });
  return yazma;
}

/** Metni dosya olarak telefonun paylaş menüsüne verir (Dosyalar'a kaydet, AirDrop…). */
export async function dosyaPaylas(ad: string, icerik: string): Promise<void> {
  const { Filesystem, Directory, Encoding } = await dosyaSistemi();
  const { Share } = await import('@capacitor/share');
  const { uri } = await Filesystem.writeFile({ path: ad, directory: Directory.Cache, encoding: Encoding.UTF8, data: icerik });
  try {
    await Share.share({ files: [uri] });
  } finally {
    await Filesystem.deleteFile({ path: ad, directory: Directory.Cache }).catch(() => {});
  }
}

// ---------- Güvenli anahtar deposu ----------
const TOKEN = 'gistToken';

export async function kasaOku(): Promise<string> {
  const { SecureStorage } = await kasaHazir();
  return (await SecureStorage.getItem(TOKEN)) ?? '';
}

export async function kasaYaz(token: string): Promise<void> {
  const { SecureStorage } = await kasaHazir();
  if (token) await SecureStorage.setItem(TOKEN, token);
  else await SecureStorage.removeItem(TOKEN);
}

// Eklenti nesnesi bir kutu içinde döner: Capacitor vekil nesnesini doğrudan döndürmek await'i takar.
async function kasaHazir() {
  const { SecureStorage, KeychainAccess } = await import('@aparajita/capacitor-secure-storage');
  await SecureStorage.setKeyPrefix('kilerim_');
  await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
  return { SecureStorage };
}
