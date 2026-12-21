// Uygulama içi satın alma (App Store / Google Play) — @capgo/native-purchases.
// Pro: tek seferlik satın alma. iPhone'da 30 günlük deneme Apple kuralı gereği 0 ₺'lik ayrı bir üründür.
// Satın almak için hesap gerekmez; hesap açıksa satın alma sunucuya bağlanır ve hesabın diğer cihazında da Pro açılır.

import { Capacitor } from '@capacitor/core';

export const URUN_PRO = 'com.celal84.kilerim.pro';
export const URUN_DENEME = 'com.celal84.kilerim.deneme30'; // yalnızca iOS, 0 ₺
export const DENEME_GUN = 30;
const ANAHTAR = 'kilerim.magaza';

export type Platform = 'ios' | 'android' | 'web';

export function platform(): Platform {
  const p = Capacitor.getPlatform();
  return p === 'ios' || p === 'android' ? p : 'web';
}

export interface MagazaIslem {
  urun: string;
  islemId: string; // iOS: transactionId, Android: purchaseToken
  tarih: string; // ISO
}

export interface MagazaUrun {
  id: string;
  fiyat: string;
  ad: string;
}

/** Mağaza sağlayıcısı: gerçek eklenti ya da denemeler için sahte sağlayıcı. */
export interface Saglayici {
  urunler(ids: string[]): Promise<MagazaUrun[]>;
  satinAl(id: string, hesapUuid?: string): Promise<MagazaIslem>;
  satinAlimlar(): Promise<MagazaIslem[]>;
  kodKullan?(): Promise<void>;
}

interface Durum {
  pro?: MagazaIslem;
  deneme?: MagazaIslem;
}

function oku(): Durum {
  try {
    return JSON.parse(localStorage.getItem(ANAHTAR) || '{}') ?? {};
  } catch {
    return {};
  }
}

function yaz(d: Durum): void {
  localStorage.setItem(ANAHTAR, JSON.stringify(d));
}

/** Bu cihazda mağazadan alınmış Pro ya da süren deneme var mı? */
export function magazaProMu(): boolean {
  const d = oku();
  if (d.pro) return true;
  return !!d.deneme && Date.parse(d.deneme.tarih) + DENEME_GUN * 86400000 > Date.now();
}

export function magazaDurumu(): { pro: boolean; denemeBitis?: string; denemeKullanildi: boolean } {
  const d = oku();
  const bitis = d.deneme ? new Date(Date.parse(d.deneme.tarih) + DENEME_GUN * 86400000).toISOString() : undefined;
  return { pro: !!d.pro, denemeBitis: bitis, denemeKullanildi: !!d.deneme };
}

export function islemler(): MagazaIslem[] {
  const d = oku();
  return [d.pro, d.deneme].filter(Boolean) as MagazaIslem[];
}

function kaydetIslem(i: MagazaIslem) {
  const d = oku();
  if (i.urun === URUN_PRO) d.pro = i;
  if (i.urun === URUN_DENEME && (!d.deneme || i.tarih < d.deneme.tarih)) d.deneme = i;
  yaz(d);
}

// ---------- sağlayıcılar ----------
let saglayici: Saglayici | null = null;

async function eklenti(): Promise<Saglayici> {
  const { NativePurchases, PURCHASE_TYPE } = await import('@capgo/native-purchases');
  type T = { productIdentifier: string; transactionId: string; purchaseToken?: string; purchaseDate?: string };
  const donustur = (t: T): MagazaIslem => ({
    urun: t.productIdentifier,
    islemId: platform() === 'android' ? (t.purchaseToken ?? t.transactionId) : t.transactionId,
    tarih: t.purchaseDate ? new Date(t.purchaseDate).toISOString() : new Date().toISOString(),
  });
  return {
    async urunler(ids) {
      const r = await NativePurchases.getProducts({ productIdentifiers: ids, productType: PURCHASE_TYPE.INAPP });
      return r.products.map((p) => ({ id: p.identifier, fiyat: p.priceString, ad: p.title }));
    },
    async satinAl(id, hesapUuid) {
      const t = await NativePurchases.purchaseProduct({
        productIdentifier: id,
        productType: PURCHASE_TYPE.INAPP,
        quantity: 1,
        appAccountToken: hesapUuid,
      });
      return donustur(t as unknown as T);
    },
    async satinAlimlar() {
      const r = await NativePurchases.getPurchases({ productType: PURCHASE_TYPE.INAPP });
      return (r.purchases as unknown as T[]).map(donustur).filter((i) => i.urun === URUN_PRO || i.urun === URUN_DENEME);
    },
    async kodKullan() {
      await NativePurchases.presentOfferCodeRedeemSheet();
    },
  };
}

/** Yalnızca denemeler için (VITE_SAHTE_MAGAZA=1 derlemesi): gerçek ödeme yapılmaz. */
function sahte(): Saglayici {
  const alinan: MagazaIslem[] = [];
  return {
    async urunler(ids) {
      return ids.map((id) => ({ id, fiyat: id === URUN_PRO ? '₺99,99' : '₺0,00', ad: id }));
    },
    async satinAl(id) {
      const i = { urun: id, islemId: `test-${id}-${Date.now()}`, tarih: new Date().toISOString() };
      alinan.push(i);
      return i;
    },
    async satinAlimlar() {
      return [...alinan];
    },
  };
}

export function satinAlmaVar(): boolean {
  return platform() !== 'web' || import.meta.env.VITE_SAHTE_MAGAZA === '1';
}

async function al(): Promise<Saglayici> {
  if (!saglayici) saglayici = import.meta.env.VITE_SAHTE_MAGAZA === '1' ? sahte() : await eklenti();
  return saglayici;
}

export async function fiyatlar(): Promise<Record<string, string>> {
  if (!satinAlmaVar()) return {};
  try {
    const ids = platform() === 'ios' || import.meta.env.VITE_SAHTE_MAGAZA === '1' ? [URUN_PRO, URUN_DENEME] : [URUN_PRO];
    const u = await (await al()).urunler(ids);
    return Object.fromEntries(u.map((x) => [x.id, x.fiyat]));
  } catch {
    return {};
  }
}

export async function proSatinAl(hesapUuid?: string): Promise<MagazaIslem> {
  const i = await (await al()).satinAl(URUN_PRO, hesapUuid);
  kaydetIslem(i);
  return i;
}

/** iPhone: 0 ₺'lik deneme ürünü (bir Apple kimliğinde bir kez). */
export async function denemeBaslat(hesapUuid?: string): Promise<MagazaIslem> {
  const i = await (await al()).satinAl(URUN_DENEME, hesapUuid);
  kaydetIslem(i);
  return i;
}

/** "Satın alımları geri yükle": mağazadaki satın alımları bu cihaza yeniden yazar. */
export async function geriYukle(): Promise<MagazaIslem[]> {
  const liste = await (await al()).satinAlimlar();
  liste.forEach(kaydetIslem);
  return liste;
}

export async function kodKullan(): Promise<void> {
  const s = await al();
  if (!s.kodKullan) throw new Error('Kod kullanma bu cihazda yok');
  await s.kodKullan();
  await geriYukle();
}

export function denemeMetni(): string {
  return platform() === 'ios' ? `${DENEME_GUN} gün ücretsiz dene` : `Kayıt ol, ${DENEME_GUN} gün ücretsiz dene`;
}
