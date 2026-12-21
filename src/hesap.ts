// Kilerim hesabı: kayıt/giriş, Pro durumu (30 gün deneme, Pro), 2 cihaz ve cihazlar arası eşitleme.
// Sunucu: sunucu/ klasöründeki Cloudflare Worker. Adresi derlemede VITE_SUNUCU ile verilir.

import { birlestir, cihazId, duzelt, type Veri } from './store';
import { islemler, magazaProMu, platform, type MagazaIslem } from './magaza';

export const SUNUCU: string = (import.meta.env.VITE_SUNUCU as string | undefined)?.replace(/\/+$/, '') ?? '';
const ANAHTAR = 'kilerim.hesap';
export const UCRETSIZ_URUN = 10;

export interface Cihaz {
  cihazId: string;
  ad: string;
  sonGorulme: string;
  bu?: boolean;
}

export interface Hesap {
  kullaniciAdi: string;
  /** Mağaza satın alımını hesaba bağlamak için (Apple appAccountToken) */
  hesapUuid?: string;
  durum: 'pro' | 'deneme' | 'ucretsiz';
  bitis: string | null;
  kalanGun: number | null;
  maksCihaz: number;
  ucretsizUrun: number;
  cihazlar: Cihaz[];
  denemeKullanildi?: boolean;
}

export interface Plan {
  id: string;
  ad: string;
  fiyat: string;
  ozellikler: string[];
  deneme?: string;
}

interface Kayitli {
  token: string;
  hesap: Hesap;
  sonEsitleme?: string;
}

export class HesapHatasi extends Error {
  constructor(
    public kod: string,
    mesaj: string,
    public ek: Record<string, unknown> = {},
  ) {
    super(mesaj);
  }
}

export function sunucuVar(): boolean {
  return !!SUNUCU;
}

function oku(): Kayitli | null {
  try {
    const k = JSON.parse(localStorage.getItem(ANAHTAR) || 'null');
    return k?.token && k?.hesap ? k : null;
  } catch {
    return null;
  }
}

function yaz(k: Kayitli | null): void {
  if (k) localStorage.setItem(ANAHTAR, JSON.stringify(k));
  else localStorage.removeItem(ANAHTAR);
}

export function hesap(): Hesap | null {
  return oku()?.hesap ?? null;
}

export function sonHesapEsitleme(): string | undefined {
  return oku()?.sonEsitleme;
}

/** Pro ya da deneme süresi devam ediyor mu? Hesap, ya da bu cihazdaki mağaza satın alımı. İnternet yokken son bilinen bitiş tarihine bakar. */
export function proMu(): boolean {
  if (magazaProMu()) return true;
  const h = hesap();
  if (!h || h.durum === 'ucretsiz') return false;
  return !h.bitis || Date.parse(h.bitis) > Date.now();
}

export function urunSiniri(): number {
  return hesap()?.ucretsizUrun ?? UCRETSIZ_URUN;
}

export function cihazAdi(): string {
  const ua = navigator.userAgent;
  if (/iPad/.test(ua)) return 'iPad';
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android telefon' : 'Android tablet';
  if (/Mac/.test(ua)) return 'Mac';
  if (/Windows/.test(ua)) return 'Windows';
  return 'Cihaz';
}

async function istek<T>(yol: string, secenek: { yontem?: string; govde?: unknown; oturumlu?: boolean } = {}): Promise<T> {
  if (!SUNUCU) throw new HesapHatasi('sunucu_yok', 'Hesap sunucusu henüz kurulmadı.');
  const basliklar: Record<string, string> = { 'Content-Type': 'application/json' };
  const k = oku();
  if (secenek.oturumlu !== false && k) basliklar.Authorization = `Bearer ${k.token}`;
  let r: Response;
  try {
    r = await fetch(SUNUCU + yol, {
      method: secenek.yontem ?? (secenek.govde ? 'POST' : 'GET'),
      headers: basliklar,
      body: secenek.govde ? JSON.stringify(secenek.govde) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new HesapHatasi('cevrimdisi', 'İnternet bağlantısı yok.');
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && j.hata === 'oturum') yaz(null);
    throw new HesapHatasi(j.hata ?? 'bilinmeyen', j.mesaj ?? `Sunucu hatası (${r.status})`, j);
  }
  return j as T;
}

export async function planlar(): Promise<Plan[]> {
  try {
    return (await istek<{ planlar: Plan[] }>('/planlar', { oturumlu: false })).planlar;
  } catch {
    return [
      { id: 'ucretsiz', ad: 'Ücretsiz', fiyat: '0 ₺', ozellikler: [`En fazla ${UCRETSIZ_URUN} ürün`, 'Renkli son kullanma takibi', 'Sanal dolap ve kütüphane', 'Bitmek üzere olanlarla tarif önerisi'] },
      { id: 'pro', ad: 'Pro', fiyat: 'Yakında mağazadan', ozellikler: ['Sınırsız ürün', 'Barkod ve son kullanma tarihini kamerayla okuma', '300+ tarifin tamamı', '2 cihazda aynı liste'], deneme: '30 gün ücretsiz dene' },
    ];
  }
}

export async function kayitOl(kullaniciAdi: string, sifre: string): Promise<{ hesap: Hesap; mesaj?: string }> {
  const r = await istek<{ token: string; hesap: Hesap; mesaj?: string }>('/kayit', {
    govde: { kullaniciAdi, sifre, cihazId: cihazId(), cihazAdi: cihazAdi(), platform: platform() },
    oturumlu: false,
  });
  yaz({ token: r.token, hesap: r.hesap });
  await satinAlimlariBagla().catch(() => {});
  return r;
}

export async function girisYap(kullaniciAdi: string, sifre: string, cikarilacakCihaz?: string): Promise<Hesap> {
  const r = await istek<{ token: string; hesap: Hesap }>('/giris', {
    govde: { kullaniciAdi, sifre, cihazId: cihazId(), cihazAdi: cihazAdi(), cikarilacakCihaz },
    oturumlu: false,
  });
  yaz({ token: r.token, hesap: r.hesap });
  await satinAlimlariBagla().catch(() => {});
  return oku()?.hesap ?? r.hesap;
}

/**
 * Bu cihazdaki mağaza satın alımlarını (Pro, iPhone denemesi) hesaba bağlar; sunucu Apple/Google'a doğrulatır.
 * Böylece hesabın diğer cihazında da Pro açılır.
 */
export async function satinAlimlariBagla(liste: MagazaIslem[] = islemler()): Promise<Hesap | null> {
  const k = oku();
  if (!k || !liste.length || platform() === 'web' && import.meta.env.VITE_SAHTE_MAGAZA !== '1') return k?.hesap ?? null;
  let son: Hesap | null = k.hesap;
  for (const i of liste) {
    try {
      const r = await istek<{ hesap: Hesap }>('/satin-alma', {
        govde: { platform: platform() === 'web' ? 'ios' : platform(), urun: i.urun, islemId: i.islemId },
      });
      son = r.hesap;
    } catch (e) {
      if (!(e instanceof HesapHatasi) || e.kod !== 'baska_hesap') throw e;
    }
  }
  const g = oku();
  if (g && son) yaz({ ...g, hesap: son });
  return son;
}

export async function hesapYenile(): Promise<Hesap | null> {
  const k = oku();
  if (!k) return null;
  const r = await istek<{ hesap: Hesap }>('/hesap');
  yaz({ ...k, hesap: r.hesap });
  return r.hesap;
}

export async function cikisYap(): Promise<void> {
  try {
    await istek('/cikis', { govde: {} });
  } catch {
    /* çevrimdışıysa yerelde çıkış yeter */
  }
  yaz(null);
}

export async function cihazCikar(id: string): Promise<Hesap> {
  const k = oku()!;
  const r = await istek<{ hesap: Hesap }>('/cihaz-cikar', { govde: { cihazId: id } });
  yaz({ ...k, hesap: r.hesap });
  return r.hesap;
}

export async function sifreDegistir(eski: string, yeni: string): Promise<void> {
  await istek('/sifre', { govde: { eski, yeni } });
}

export async function hesabiSil(sifre: string): Promise<void> {
  await istek('/hesap', { yontem: 'DELETE', govde: { sifre } });
  yaz(null);
}

/** Hesabın cihazları arasında eşitleme: çek → birleştir → farklıysa gönder. */
export async function hesapVerisiniEsitle(yerel: Veri): Promise<Veri> {
  const k = oku();
  if (!k) return yerel;
  const r = await istek<{ icerik: Veri | null }>('/veri');
  const birlesik = r.icerik ? birlestir(yerel, duzelt(r.icerik)) : yerel;
  const farkli = !r.icerik || JSON.stringify([r.icerik.records, r.icerik.settings]) !== JSON.stringify([birlesik.records, birlesik.settings]);
  if (farkli) await istek('/veri', { yontem: 'PUT', govde: { icerik: birlesik } });
  const g = oku();
  if (g) yaz({ ...g, sonEsitleme: new Date().toISOString() });
  return birlesik;
}
