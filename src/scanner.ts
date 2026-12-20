// Kamera: barkod okuma ve paket üzerindeki son kullanma tarihini okuma (OCR).
// Her ikisi de cihaz üzerinde çalışır; görüntü hiçbir yere gönderilmez.

import { metindenTarihler } from './dates';

let akis: MediaStream | null = null;

export function kameraVarMi(): boolean {
  return !!navigator.mediaDevices?.getUserMedia;
}

export async function kameraAc(video: HTMLVideoElement): Promise<void> {
  akis = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });
  video.srcObject = akis;
  video.setAttribute('playsinline', 'true');
  video.muted = true;
  await video.play();
  // Destekleyen cihazlarda sürekli odaklama
  const iz = akis.getVideoTracks()[0];
  try {
    const yetenek = (iz.getCapabilities?.() ?? {}) as { focusMode?: string[] };
    if (yetenek.focusMode?.includes('continuous')) {
      await iz.applyConstraints({ advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet] });
    }
  } catch {
    /* yok say */
  }
}

export function kameraKapat(video?: HTMLVideoElement): void {
  akis?.getTracks().forEach((t) => t.stop());
  akis = null;
  if (video) video.srcObject = null;
}

// ---------- Barkod ----------

type Durdur = () => void;

export async function barkodTara(video: HTMLVideoElement, bulundu: (kod: string) => void): Promise<Durdur> {
  const BD = (window as unknown as { BarcodeDetector?: new (o: unknown) => { detect(v: unknown): Promise<{ rawValue: string }[]> } }).BarcodeDetector;
  if (BD) {
    const d = new BD({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] });
    let devam = true;
    const dongu = async () => {
      if (!devam) return;
      try {
        const s = await d.detect(video);
        if (s[0]?.rawValue) {
          devam = false;
          bulundu(s[0].rawValue);
          return;
        }
      } catch {
        /* kare hazır değil */
      }
      setTimeout(dongu, 200);
    };
    dongu();
    return () => (devam = false);
  }
  // iPhone (Safari) BarcodeDetector desteklemez: ZXing ile çöz
  const { BrowserMultiFormatReader } = await import('@zxing/browser');
  const { DecodeHintType, BarcodeFormat } = await import('@zxing/library');
  const ipuclari = new Map();
  ipuclari.set(DecodeHintType.POSSIBLE_FORMATS, [
    BarcodeFormat.EAN_13,
    BarcodeFormat.EAN_8,
    BarcodeFormat.UPC_A,
    BarcodeFormat.UPC_E,
    BarcodeFormat.CODE_128,
    BarcodeFormat.CODE_39,
    BarcodeFormat.ITF,
    BarcodeFormat.QR_CODE,
  ]);
  ipuclari.set(DecodeHintType.TRY_HARDER, true);
  const okuyucu = new BrowserMultiFormatReader(ipuclari, { delayBetweenScanAttempts: 150 });
  let bitti = false;
  const kontrol = await okuyucu.decodeFromVideoElement(video, (sonuc) => {
    if (sonuc && !bitti) {
      bitti = true;
      kontrol.stop();
      bulundu(sonuc.getText());
    }
  });
  return () => {
    bitti = true;
    kontrol.stop();
  };
}

/** Fotoğraftan barkod (kamera açılamazsa). */
export async function fotodanBarkod(dosya: File): Promise<string | null> {
  const { BrowserMultiFormatReader } = await import('@zxing/browser');
  const url = URL.createObjectURL(dosya);
  try {
    const s = await new BrowserMultiFormatReader().decodeFromImageUrl(url);
    return s.getText();
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface UrunBilgi {
  ad: string;
  kategori?: string;
}

/** Barkoddan ürün adı: Open Food Facts (ücretsiz, anahtar gerekmez). */
export async function barkodUrun(kod: string): Promise<UrunBilgi | null> {
  if (!/^\d{8,14}$/.test(kod)) return null;
  try {
    const r = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${kod}.json?fields=product_name,product_name_tr,brands,categories_tags`,
    );
    if (!r.ok) return null;
    const j = await r.json();
    if (j.status !== 1 || !j.product) return null;
    const p = j.product;
    const ad = (p.product_name_tr || p.product_name || '').trim();
    if (!ad) return null;
    const marka = (p.brands || '').split(',')[0].trim();
    const markaIlk = marka.split(/\s+/)[0].toLocaleLowerCase('tr');
    const tamAd = marka && marka.length <= 20 && !ad.toLocaleLowerCase('tr').includes(markaIlk) ? `${marka} ${ad}` : ad;
    return { ad: tamAd, kategori: kategoriTahmin(p.categories_tags || []) };
  } catch {
    return null;
  }
}

function kategoriTahmin(etiketler: string[]): string | undefined {
  const e = etiketler.join(' ');
  const kurallar: [RegExp, string][] = [
    [/spices|condiments|herbs/, 'Baharat'],
    [/dairies|milks|cheeses|yogurts|butters/, 'Süt ürünü'],
    [/meats|poultr|fishes|seafood/, 'Et / Tavuk / Balık'],
    [/fruits(?!-juices)/, 'Meyve'],
    [/vegetables/, 'Sebze'],
    [/legumes|cereals|pastas|rices|flours|breads/, 'Bakliyat / Tahıl'],
    [/canned|sauces|tomato-pastes|pickles|jams/, 'Konserve / Sos'],
    [/snacks|biscuits|chocolates|confectioneries|chips/, 'Atıştırmalık'],
    [/beverages|juices|waters|teas|coffees/, 'İçecek'],
    [/frozen/, 'Dondurulmuş'],
  ];
  for (const [r, k] of kurallar) if (r.test(e)) return k;
  return undefined;
}

// ---------- Tarih okuma (OCR) ----------

type Isci = { recognize: (img: HTMLCanvasElement) => Promise<{ data: { text: string } }>; setParameters: (p: Record<string, string>) => Promise<unknown> };
let isciSoz: Promise<Isci> | null = null;

function temel(): string {
  return new URL('./', document.baseURI).href;
}

export function ocrHazirla(ilerleme?: (oran: number) => void): Promise<Isci> {
  if (!isciSoz) {
    isciSoz = (async () => {
      const T = await import('tesseract.js');
      const isci = await T.createWorker('eng', 1, {
        workerPath: `${temel()}tess/worker.min.js`,
        corePath: `${temel()}tess/`,
        langPath: `${temel()}tess/`,
        gzip: true,
        workerBlobURL: false,
        logger: (m: { status: string; progress: number }) => ilerleme?.(m.progress ?? 0),
      });
      await isci.setParameters({
        tessedit_char_whitelist: '0123456789./- ',
        tessedit_pageseg_mode: '6' as never,
      });
      return isci as unknown as Isci;
    })();
    isciSoz.catch(() => (isciSoz = null));
  }
  return isciSoz;
}

/** Videodaki çerçeve içini (orta bant) keser, gri ve kontrastlı hale getirir. */
export function kareKes(kaynak: HTMLVideoElement | HTMLImageElement, tamami = false): HTMLCanvasElement {
  const w = kaynak instanceof HTMLVideoElement ? kaynak.videoWidth : kaynak.naturalWidth;
  const h = kaynak instanceof HTMLVideoElement ? kaynak.videoHeight : kaynak.naturalHeight;
  const kw = tamami ? w : Math.round(w * 0.8);
  const kh = tamami ? h : Math.round(h * 0.28);
  const kx = Math.round((w - kw) / 2);
  const ky = Math.round((h - kh) / 2);
  const olcek = Math.min(1, 1600 / kw);
  const c = document.createElement('canvas');
  c.width = Math.round(kw * olcek);
  c.height = Math.round(kh * olcek);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(kaynak, kx, ky, kw, kh, 0, 0, c.width, c.height);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  let min = 255, max = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    d[i] = g;
    if (g < min) min = g;
    if (g > max) max = g;
  }
  const aralik = Math.max(1, max - min);
  for (let i = 0; i < d.length; i += 4) {
    const g = ((d[i] - min) / aralik) * 255;
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Görüntüden tarih adayları. Açık ve ters (koyu zemin) halini de dener. */
export async function tarihOku(c: HTMLCanvasElement): Promise<{ adaylar: string[]; metin: string }> {
  const isci = await ocrHazirla();
  const r1 = await isci.recognize(c);
  let metin = r1.data.text;
  let adaylar = metindenTarihler(metin);
  if (adaylar.length === 0) {
    const ters = document.createElement('canvas');
    ters.width = c.width;
    ters.height = c.height;
    const ctx = ters.getContext('2d')!;
    ctx.filter = 'invert(1)';
    ctx.drawImage(c, 0, 0);
    const r2 = await isci.recognize(ters);
    metin += '\n' + r2.data.text;
    adaylar = metindenTarihler(metin);
  }
  return { adaylar, metin: metin.trim() };
}

export function dosyadanResim(dosya: File): Promise<HTMLImageElement> {
  return new Promise((coz, red) => {
    const img = new Image();
    img.onload = () => coz(img);
    img.onerror = red;
    img.src = URL.createObjectURL(dosya);
  });
}
