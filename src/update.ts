// "Güncelle" butonu: açılışta yeni sürüm var mı bakar, güncelleme butona basınca yapılır.
// Web ve Android: GitHub'daki son release. iPhone uygulaması: App Store'daki sürüm.

import { Capacitor } from '@capacitor/core';

export const SURUM: string = __APP_VERSION__;
const REPO = 'Celal84/Kilerim';
const BUNDLE = 'com.celal84.kilerim';
const PLAY_ADRESI = `https://play.google.com/store/apps/details?id=${BUNDLE}`;

export function yerelMi(): boolean {
  return Capacitor.isNativePlatform();
}

export function surumKarsilastir(a: string, b: string): number {
  const pa = a.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = b.replace(/^[^\d]*/, '').split('.').map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) > (pb[i] ?? 0) ? 1 : -1;
  }
  return 0;
}

export interface YeniSurum {
  surum: string;
  adres?: string;
}

/** Release adı "Kilerim_v1.2.0" biçimindedir. */
export function releaseSurumu(etiket: string): string | null {
  const m = etiket.match(/(\d+\.\d+\.\d+)/);
  return m ? m[1] : null;
}

export async function yeniSurumVarMi(): Promise<YeniSurum | null> {
  try {
    if (Capacitor.getPlatform() === 'ios') {
      const r = await fetch(`https://itunes.apple.com/lookup?bundleId=${BUNDLE}&country=tr&t=${Date.now()}`);
      const j = await r.json();
      const app = j.results?.[0];
      if (app?.version && surumKarsilastir(app.version, SURUM) > 0) return { surum: app.version, adres: app.trackViewUrl };
      return null;
    }
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    const s = releaseSurumu(j.tag_name || j.name || '');
    if (s && surumKarsilastir(s, SURUM) > 0) {
      return Capacitor.getPlatform() === 'android' ? { surum: s, adres: PLAY_ADRESI } : { surum: s };
    }
    return null;
  } catch {
    return null;
  }
}

export async function guncelle(y: YeniSurum | null): Promise<void> {
  if (yerelMi()) {
    if (y?.adres) window.open(y.adres, '_blank');
    return;
  }
  try {
    const kayitlar = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(kayitlar.map((k) => k.unregister()));
    if ('caches' in window) {
      const adlar = await caches.keys();
      await Promise.all(adlar.map((a) => caches.delete(a)));
    }
  } catch {
    /* yok say */
  }
  const u = new URL(location.href);
  u.searchParams.set('v', y?.surum ?? String(Date.now()));
  location.replace(u.toString());
}

export function servisIsciKaydet(): void {
  if (yerelMi() || !('serviceWorker' in navigator) || location.hostname === 'localhost') return;
  navigator.serviceWorker.register(`./sw.js?v=${SURUM}`).catch(() => {});
}
