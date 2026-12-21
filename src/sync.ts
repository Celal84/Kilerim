// Evdekilerle paylaşım: GitHub Gist üzerinden eşitleme (SABLON kuralı).
// Her cihaza aynı Gist ID ve token girilir; herkes aynı listeyi görür.

import { ayniIcerik, birlestir, duzelt, type Veri } from './store';

export const DOSYA = 'Kilerim_sync.json';
const AYAR = 'kilerim.sync';

export interface SyncAyar {
  gistId: string;
  token: string;
  sonEsitleme?: string;
}

export type SyncDurum = 'kapali' | 'esit' | 'bekliyor' | 'hata';

// Gist ID ve token ayrı ayrı saklanır (iPhone'da ikisini aynı anda kopyala-yapıştır yapmak zor).
const GIST = 'kilerim.gistId';
const TOKEN = 'kilerim.gistToken';
const SON = 'kilerim.sonEsitleme';

function eskiyiTasi(): void {
  // 1.0–1.3 sürümleri ikisini tek kayıtta tutuyordu
  const eski = localStorage.getItem(AYAR);
  if (!eski) return;
  try {
    const a = JSON.parse(eski);
    if (a?.gistId && !localStorage.getItem(GIST)) localStorage.setItem(GIST, a.gistId);
    if (a?.token && !localStorage.getItem(TOKEN)) localStorage.setItem(TOKEN, a.token);
    if (a?.sonEsitleme) localStorage.setItem(SON, a.sonEsitleme);
  } catch {
    /* yok say */
  }
  localStorage.removeItem(AYAR);
}

export function syncParcalari(): { gistId: string; token: string; sonEsitleme?: string } {
  eskiyiTasi();
  return {
    gistId: localStorage.getItem(GIST) ?? '',
    token: localStorage.getItem(TOKEN) ?? '',
    sonEsitleme: localStorage.getItem(SON) ?? undefined,
  };
}

/** Eşitleme yalnızca ikisi de kayıtlıysa açıktır. */
export function syncAyarOku(): SyncAyar | null {
  const p = syncParcalari();
  return p.gistId && p.token ? p : null;
}

export function gistIdKaydet(id: string): void {
  const t = gistIdTemizle(id);
  if (t) localStorage.setItem(GIST, t);
  else localStorage.removeItem(GIST);
}

export function tokenKaydet(t: string): void {
  const x = t.trim();
  if (x) localStorage.setItem(TOKEN, x);
  else localStorage.removeItem(TOKEN);
}

export function syncAyarYaz(a: SyncAyar | null): void {
  if (!a) {
    [GIST, TOKEN, SON, AYAR].forEach((k) => localStorage.removeItem(k));
    return;
  }
  gistIdKaydet(a.gistId);
  tokenKaydet(a.token);
  if (a.sonEsitleme) localStorage.setItem(SON, a.sonEsitleme);
}

export function gistIdTemizle(girdi: string): string {
  const t = girdi.trim().replace(/\/+$/, '');
  const m = t.match(/([0-9a-f]{20,})$/i);
  return m ? m[1] : t;
}

export class SyncHatasi extends Error {}

function hataMetni(durum: number): string {
  if (durum === 401) return 'Token geçersiz';
  if (durum === 404) return 'Gist bulunamadı';
  if (durum === 403 || durum === 429) return 'GitHub limiti, sonra tekrar denenecek';
  return `GitHub hatası (${durum})`;
}

async function istek(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  let r: Response;
  try {
    r = await fetch(url, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        ...(init.headers || {}),
      },
    });
  } catch {
    throw new SyncHatasi('Çevrimdışı');
  }
  if (!r.ok) throw new SyncHatasi(hataMetni(r.status));
  return r;
}

export async function gistOku(a: SyncAyar): Promise<Veri | null> {
  const r = await istek(`https://api.github.com/gists/${a.gistId}`, a.token);
  const g = await r.json();
  const f = g.files?.[DOSYA];
  if (!f) {
    // Dosya yoksa gistteki ilk dosyayı dene (kullanıcı farklı adla açmış olabilir)
    const ilk = Object.values(g.files || {})[0] as { content?: string } | undefined;
    if (!ilk) return null;
    return icerikCoz(ilk.content);
  }
  let icerik: string = f.content;
  if (f.truncated && f.raw_url) {
    const raw = await istek(f.raw_url, a.token, { headers: { Accept: 'text/plain' } });
    icerik = await raw.text();
  }
  return icerikCoz(icerik);
}

function icerikCoz(icerik: string | undefined): Veri | null {
  if (!icerik) return null;
  try {
    const j = JSON.parse(icerik);
    if (!j || !Array.isArray(j.records)) return null;
    return duzelt(j);
  } catch {
    return null;
  }
}

export async function gistYaz(a: SyncAyar, v: Veri): Promise<void> {
  await istek(`https://api.github.com/gists/${a.gistId}`, a.token, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ files: { [DOSYA]: { content: JSON.stringify(v, null, 1) } } }),
  });
}

/** Çek → birleştir → gerekiyorsa gönder. Birleşmiş veriyi döndürür. */
export async function esitle(a: SyncAyar, yerel: Veri): Promise<Veri> {
  const uzak = await gistOku(a);
  if (!uzak) {
    await gistYaz(a, yerel);
    return yerel;
  }
  const bir = birlestir(yerel, uzak);
  if (!ayniIcerik(bir, uzak)) await gistYaz(a, bir);
  return bir;
}

export async function baglantiTest(a: SyncAyar): Promise<string> {
  const r = await istek(`https://api.github.com/gists/${a.gistId}`, a.token);
  const g = await r.json();
  const dosyalar = Object.keys(g.files || {});
  return dosyalar.includes(DOSYA)
    ? 'Bağlantı tamam'
    : `Bağlantı tamam (gistte ${DOSYA} yok, ilk eşitlemede oluşturulacak)`;
}

export function tokenMaske(t: string): string {
  return t ? `••••${t.slice(-4)}` : '';
}
