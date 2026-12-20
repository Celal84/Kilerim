// Tema seçenekleri (cihaza özel; eşitlenmez).
import { Capacitor } from '@capacitor/core';

export type Tema = 'otomatik' | 'krem' | 'nane' | 'koyu';

export const TEMALAR: { id: Tema; ad: string; zemin: string; ana: string }[] = [
  { id: 'otomatik', ad: 'Otomatik', zemin: 'linear-gradient(135deg,#f6efe4 50%,#15120f 50%)', ana: '#2f6b4f' },
  { id: 'krem', ad: 'Krem', zemin: '#f6efe4', ana: '#2f6b4f' },
  { id: 'nane', ad: 'Nane', zemin: '#edf4ef', ana: '#1f7a57' },
  { id: 'koyu', ad: 'Koyu', zemin: '#15120f', ana: '#4fb683' },
];

const ANAHTAR = 'kilerim.tema';
const sistemKoyu = () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;

export function temaOku(): Tema {
  const t = localStorage.getItem(ANAHTAR) as Tema | null;
  return t && TEMALAR.some((x) => x.id === t) ? t : 'otomatik';
}

export function temaYaz(t: Tema): void {
  localStorage.setItem(ANAHTAR, t);
  temaUygula();
}

/** Seçili temayı sayfaya uygular; otomatikte sistemin açık/koyu ayarını izler. */
export function temaUygula(): void {
  const secim = temaOku();
  const etkin = secim === 'otomatik' ? (sistemKoyu() ? 'koyu' : 'krem') : secim;
  document.documentElement.dataset.tema = etkin;
  const renk = etkin === 'koyu' ? '#15120f' : etkin === 'nane' ? '#edf4ef' : '#f6efe4';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', renk);
  if (Capacitor.isNativePlatform()) {
    import('@capacitor/status-bar')
      .then(({ StatusBar, Style }) => StatusBar.setStyle({ style: etkin === 'koyu' ? Style.Dark : Style.Light }))
      .catch(() => {});
  }
}

let dinleniyor = false;
if (!dinleniyor && typeof window !== 'undefined' && window.matchMedia) {
  dinleniyor = true;
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
    if (temaOku() === 'otomatik') temaUygula();
  });
}
