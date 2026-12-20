// Yiyecek ve malzeme kütüphanesi: hazır ürünler, varsayılan birim, tahmini raf ömrü ve görsel.
// Görseller public/urunler/<gorsel>.png (scripts/urun-gorselleri.py ile tasarım görsellerinden kesilir).

import { normal } from './recipes';

export const BIRIMLER = ['adet', 'kg', 'g', 'lt', 'ml', 'bağ', 'paket', 'kavanoz', 'şişe', 'kutu'] as const;
export type Birim = (typeof BIRIMLER)[number];

export interface KatalogUrun {
  ad: string;
  kategori: string;
  birim: Birim;
  /** Tahmini raf ömrü (gün) */
  omur: number;
  yer: string;
  gorsel?: string;
  simge: string;
  /** Kartta gösterilen kısa açıklama: Taze, Kuru gıda… */
  tur: string;
}

type Satir = [ad: string, birim: Birim, omur: number, simge: string, gorsel?: string];

const BUZ = 'Buzdolabı';
const SEPET = 'Meyve sebze sepeti';
const KILER = 'Kiler';
const BAHARAT = 'Baharat dolabı';
const DONDURUCU = 'Derin dondurucu';

function grup(kategori: string, yer: string, tur: string, satirlar: Satir[]): KatalogUrun[] {
  return satirlar.map(([ad, birim, omur, simge, gorsel]) => ({ ad, kategori, birim, omur, yer, tur, simge, gorsel }));
}

export const KATALOG: KatalogUrun[] = [
  ...grup('Sebze', BUZ, 'Taze', [
    ['Domates', 'kg', 7, '🍅', 'domates'],
    ['Salatalık', 'kg', 7, '🥒', 'salatalik'],
    ['Sivri biber', 'kg', 6, '🌶️', 'sivri-biber'],
    ['Kapya biber', 'kg', 7, '🫑'],
    ['Brokoli', 'adet', 5, '🥦', 'brokoli'],
    ['Karnabahar', 'adet', 7, '🥦'],
    ['Mantar', 'g', 4, '🍄', 'mantar'],
    ['Patlıcan', 'kg', 6, '🍆', 'patlican'],
    ['Kabak', 'kg', 7, '🥒', 'kabak'],
    ['Marul', 'adet', 4, '🥬', 'marul'],
    ['Ispanak', 'bağ', 4, '🥬', 'ispanak'],
    ['Maydanoz', 'bağ', 5, '🌿'],
    ['Dereotu', 'bağ', 4, '🌿'],
    ['Taze nane', 'bağ', 5, '🌿'],
    ['Roka', 'bağ', 3, '🥬'],
    ['Taze soğan', 'bağ', 5, '🧅'],
    ['Pırasa', 'kg', 10, '🥬'],
    ['Lahana', 'adet', 20, '🥬'],
    ['Havuç', 'kg', 18, '🥕', 'havuc'],
    ['Taze fasulye', 'kg', 4, '🫛'],
    ['Bezelye', 'kg', 3, '🫛'],
    ['Mısır', 'adet', 3, '🌽'],
  ]),
  ...grup('Sebze', SEPET, 'Kuru', [
    ['Patates', 'kg', 45, '🥔', 'patates'],
    ['Soğan', 'kg', 45, '🧅', 'sogan'],
    ['Sarımsak', 'adet', 60, '🧄', 'sarimsak'],
  ]),
  ...grup('Meyve', SEPET, 'Taze', [
    ['Muz', 'kg', 5, '🍌', 'muz'],
    ['Elma', 'kg', 20, '🍎', 'elma'],
    ['Armut', 'kg', 7, '🍐'],
    ['Portakal', 'kg', 14, '🍊', 'portakal'],
    ['Mandalina', 'kg', 10, '🍊'],
    ['Limon', 'adet', 20, '🍋', 'limon'],
    ['Avokado', 'adet', 4, '🥑', 'avokado'],
    ['Üzüm', 'kg', 5, '🍇'],
    ['Şeftali', 'kg', 4, '🍑'],
    ['Karpuz', 'adet', 10, '🍉'],
    ['Kavun', 'adet', 7, '🍈'],
    ['Nar', 'adet', 30, '🍎'],
  ]),
  ...grup('Meyve', BUZ, 'Taze', [
    ['Çilek', 'kg', 3, '🍓', 'cilek'],
    ['Kiraz', 'kg', 4, '🍒'],
  ]),
  ...grup('Süt ürünü', BUZ, 'Süt ürünü', [
    ['Süt', 'lt', 5, '🥛', 'sut'],
    ['Ayran', 'lt', 10, '🥛'],
    ['Yoğurt', 'kg', 12, '🥣', 'yogurt'],
    ['Yumurta', 'adet', 21, '🥚', 'yumurta'],
    ['Kaşar peyniri', 'g', 45, '🧀', 'kasar'],
    ['Beyaz peynir', 'g', 30, '🧀', 'beyaz-peynir'],
    ['Lor peyniri', 'g', 5, '🧀'],
    ['Tereyağı', 'g', 60, '🧈', 'tereyagi'],
    ['Kaymak', 'g', 5, '🥛'],
    ['Krema', 'ml', 7, '🥛'],
  ]),
  ...grup('Et / Tavuk / Balık', BUZ, 'Taze', [
    ['Tavuk', 'kg', 2, '🍗'],
    ['Kıyma', 'kg', 2, '🥩'],
    ['Dana eti', 'kg', 3, '🥩'],
    ['Balık', 'kg', 1, '🐟'],
    ['Sucuk', 'g', 30, '🌭'],
    ['Hindi füme', 'g', 10, '🥓'],
  ]),
  ...grup('Bakliyat / Tahıl', KILER, 'Kuru gıda', [
    ['Kırmızı mercimek', 'kg', 365, '🫘', 'kirmizi-mercimek'],
    ['Yeşil mercimek', 'kg', 365, '🫘'],
    ['Bulgur', 'kg', 365, '🌾', 'bulgur'],
    ['Pirinç', 'kg', 365, '🍚', 'pirinc'],
    ['Makarna', 'paket', 730, '🍝', 'makarna'],
    ['Nohut', 'kg', 365, '🫘', 'nohut'],
    ['Kuru fasulye', 'kg', 365, '🫘'],
    ['Un', 'kg', 240, '🌾', 'un'],
    ['Şeker', 'kg', 730, '🍬'],
    ['Yulaf', 'g', 270, '🌾'],
    ['Ekmek', 'adet', 3, '🍞'],
  ]),
  ...grup('Baharat', BAHARAT, 'Baharat', [
    ['Pul biber', 'g', 365, '🌶️', 'pul-biber'],
    ['Kimyon', 'g', 365, '🫙', 'kimyon'],
    ['Karabiber', 'g', 730, '🫙', 'karabiber'],
    ['Kekik', 'g', 365, '🌿', 'kekik'],
    ['Kuru nane', 'g', 365, '🌿'],
    ['Tarçın', 'g', 730, '🫙'],
    ['Toz kırmızı biber', 'g', 365, '🌶️'],
    ['Sumak', 'g', 365, '🫙'],
    ['Tuz', 'kg', 1825, '🧂'],
  ]),
  ...grup('Konserve / Sos', KILER, 'Kavanoz / şişe', [
    ['Domates salçası', 'kavanoz', 365, '🥫'],
    ['Biber salçası', 'kavanoz', 365, '🥫'],
    ['Zeytinyağı', 'lt', 540, '🫒'],
    ['Ayçiçek yağı', 'lt', 365, '🌻'],
    ['Zeytin', 'kg', 180, '🫒'],
    ['Bal', 'kavanoz', 730, '🍯'],
    ['Reçel', 'kavanoz', 365, '🍓'],
    ['Ketçap', 'şişe', 180, '🍅'],
    ['Mayonez', 'şişe', 90, '🥚'],
  ]),
  ...grup('İçecek', KILER, 'İçecek', [
    ['Su', 'lt', 365, '💧'],
    ['Meyve suyu', 'lt', 180, '🧃'],
    ['Gazlı içecek', 'lt', 180, '🥤'],
    ['Çay', 'g', 540, '🍵'],
    ['Kahve', 'g', 365, '☕'],
  ]),
  ...grup('Dondurulmuş', DONDURUCU, 'Dondurulmuş', [
    ['Dondurulmuş sebze', 'paket', 180, '🧊'],
    ['Dondurma', 'kutu', 180, '🍨'],
  ]),
];

/** Kategoriye göre varsayılan birim (kütüphanede olmayan ürünler için). */
export const KATEGORI_BIRIM: Record<string, Birim> = {
  Baharat: 'g',
  Meyve: 'kg',
  Sebze: 'kg',
  'Süt ürünü': 'adet',
  'Et / Tavuk / Balık': 'kg',
  'Bakliyat / Tahıl': 'kg',
  'Konserve / Sos': 'adet',
  Atıştırmalık: 'paket',
  İçecek: 'lt',
  Dondurulmuş: 'paket',
  Diğer: 'adet',
};

const SIVI = /(süt|ayran|kefir|su\b|suyu|yağı|yağ\b|sirke|soslu? içecek|içecek|şurup|limonata|gazoz|kola|boza|şalgam)/;

/** Ada göre kütüphanedeki ürünü bulur ("Süzme yoğurt" → Yoğurt). */
export function katalogBul(ad: string): KatalogUrun | undefined {
  const n = normal(ad);
  if (!n) return undefined;
  const tam = KATALOG.find((k) => normal(k.ad) === n);
  if (tam) return tam;
  // Son kelimeye bak (Türkçede asıl ürün sondadır): "süzme yoğurt", "köy yumurtası"
  const kelimeler = n.split(/\s+/);
  const son = kelimeler[kelimeler.length - 1];
  const tekKelime = KATALOG.filter((k) => !normal(k.ad).includes(' '));
  return (
    tekKelime.find((k) => normal(k.ad) === son) ??
    tekKelime.find((k) => {
      const kn = normal(k.ad);
      return kn.length >= 3 && son.startsWith(kn) && son.length - kn.length <= 3;
    })
  );
}

/** Ürün için uygun birim: kütüphane → sıvı tahmini → kategori. */
export function birimOner(ad: string, kategori: string): Birim {
  const k = katalogBul(ad);
  if (k) return k.birim;
  if (SIVI.test(normal(ad))) return 'lt';
  return KATEGORI_BIRIM[kategori] ?? 'adet';
}

export function gorselYolu(ad: string): string | undefined {
  const g = katalogBul(ad)?.gorsel;
  return g ? `./urunler/${g}.png` : undefined;
}

export function omurMetni(gun: number): string {
  if (gun < 14) return `~${gun} gün`;
  if (gun < 60) return `~${Math.round(gun / 7)} hafta`;
  if (gun < 365) return `~${Math.round(gun / 30)} ay`;
  return `~${Math.round(gun / 365)} yıl`;
}

/** "1,5 kg" → { sayi: '1,5', birim: 'kg' }; birim tanınmazsa tümü sayı alanında kalır. */
export function miktarCoz(m: string | undefined): { sayi: string; birim?: Birim } {
  if (!m) return { sayi: '' };
  const t = m.trim();
  const e = t.match(/^([\d.,/½¼¾]+)\s*(.*)$/);
  if (!e) return { sayi: t };
  const b = e[2].trim().toLocaleLowerCase('tr');
  const es: Record<string, Birim> = { l: 'lt', litre: 'lt', gr: 'g', gram: 'g', kilo: 'kg', demet: 'bağ', tane: 'adet' };
  const birim = (BIRIMLER as readonly string[]).includes(b) ? (b as Birim) : es[b];
  return birim ? { sayi: e[1], birim } : { sayi: t };
}
