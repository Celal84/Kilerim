// Evdekilerle paylaşım: GitHub Gist üzerinden eşitleme (SABLON kuralı).
// Her cihaza aynı Gist ID ve token girilir; herkes aynı listeyi görür.

import { ayniIcerik, birlestir, duzelt, type Veri } from './store';
import { kasaOku, kasaYaz, yerelDepoVar } from './yerel';

export const DOSYA = 'Kilerim_sync.json';
export interface SyncAyar {
  gistId: string;
  token: string;
  sonEsitleme?: string;
}

export type SyncDurum = 'kapali' | 'esit' | 'bekliyor' | 'hata';

// Gist ID ve token ayrı ayrı saklanır (iPhone'da ikisini aynı anda kopyala-yapıştır yapmak zor).
const GIST = 'kilerim.gistId';
const TOKEN = 'kilerim.gistToken'; // web; iPhone ve Android'de güvenli anahtar deposu kullanılır
const SON = 'kilerim.sonEsitleme';
const AYAR = 'kilerim.sync'; // 1.0–1.3.0 ikisini tek kayıtta tutuyordu

/** Güvenli depodan okunan token (yalnızca telefonda). */
let kasaToken = '';

function yazabilirse(anahtar: string, deger: string | undefined): void {
  try {
    if (deger) localStorage.setItem(anahtar, deger);
    else localStorage.removeItem(anahtar);
  } catch {
    /* yer yok */
  }
}

function eskiyiTasi(): void {
  const eski = localStorage.getItem(AYAR);
  if (!eski) return;
  try {
    const a = JSON.parse(eski);
    // Önce yeni yerlere yaz; yazılamazsa eski kayıt silinmez
    if (a?.gistId && !localStorage.getItem(GIST)) localStorage.setItem(GIST, a.gistId);
    if (a?.token && !localStorage.getItem(TOKEN)) localStorage.setItem(TOKEN, a.token);
    if (a?.sonEsitleme) localStorage.setItem(SON, a.sonEsitleme);
  } catch (e) {
    if (!(e instanceof SyntaxError)) return;
  }
  localStorage.removeItem(AYAR);
}

/**
 * Telefonda açılışta bir kez: token'ı güvenli depodan okur, eski sürümden kalan düz kaydı oraya taşır.
 * Keychain uygulama silinince temizlenmez; `yeniKurulum` ise kalan token silinir.
 */
export async function tokenHazirla(yeniKurulum: boolean): Promise<void> {
  if (!yerelDepoVar()) return;
  eskiyiTasi();
  try {
    const duz = localStorage.getItem(TOKEN);
    if (duz) {
      await kasaYaz(duz);
      if ((await kasaOku()) === duz) localStorage.removeItem(TOKEN);
      kasaToken = duz;
    } else if (yeniKurulum) {
      await kasaYaz('');
    } else {
      kasaToken = await kasaOku();
    }
  } catch {
    /* depo açılamadı: düz kayıt varsa yerinde kalır ve kullanılmaya devam eder */
  }
}

export function syncParcalari(): { gistId: string; token: string; sonEsitleme?: string } {
  eskiyiTasi();
  return {
    gistId: localStorage.getItem(GIST) ?? '',
    token: kasaToken || (localStorage.getItem(TOKEN) ?? ''),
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
  if (t !== localStorage.getItem(GIST)) yazabilirse(SON, undefined);
  yazabilirse(GIST, t);
}

export async function tokenKaydet(t: string): Promise<void> {
  const x = t.trim();
  if (yerelDepoVar()) {
    await kasaYaz(x);
    kasaToken = x;
    localStorage.removeItem(TOKEN);
  } else yazabilirse(TOKEN, x);
}

export function sonEsitlemeYaz(zaman: string): void {
  yazabilirse(SON, zaman);
}

export async function paylasimiKapat(): Promise<void> {
  [GIST, TOKEN, SON, AYAR].forEach((k) => localStorage.removeItem(k));
  kasaToken = '';
  if (yerelDepoVar()) await kasaYaz('');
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
  const f = g.files?.[DOSYA] as GistDosya | undefined;
  if (f) return icerikCoz(await dosyaMetni(f, a.token));
  // Kilerim dosyası yok: kullanıcı farklı adla açmış olabilir. Başka uygulamanın Gist'ine dokunma.
  for (const d of Object.values(g.files || {}) as GistDosya[]) {
    let v: Veri | null = null;
    try {
      v = icerikCoz(await dosyaMetni(d, a.token));
    } catch (e) {
      if (e instanceof SyncHatasi && e.message === BASKA_UYGULAMA) throw e;
    }
    if (v) return v;
  }
  return null;
}

interface GistDosya {
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

export const BASKA_UYGULAMA = 'Bu Gist başka bir uygulamaya ait. Kilerim için ayrı bir Gist aç';

async function dosyaMetni(f: GistDosya, token: string): Promise<string> {
  if (!f.truncated || !f.raw_url) return f.content ?? '';
  const raw = await istek(f.raw_url, token, { headers: { Accept: 'text/plain' } });
  return raw.text();
}

/** Boş Gist'te null; içerik okunamazsa hata (üstüne yazılıp ortak liste silinmesin). */
function icerikCoz(icerik: string): Veri | null {
  if (!icerik.trim()) return null;
  let j: Partial<Veri> | null;
  try {
    j = JSON.parse(icerik);
  } catch {
    throw new SyncHatasi('Gist içeriği okunamadı. İçeriğini {} yapıp tekrar dene');
  }
  if (!j || typeof j !== 'object') return null;
  if (j.app && j.app !== 'Kilerim') throw new SyncHatasi(BASKA_UYGULAMA);
  return Array.isArray(j.records) ? duzelt(j) : null;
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
