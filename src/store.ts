// Veri modeli ve yerel kayıt. Biçim SABLON'daki ortak eşitleme biçimiyle aynıdır.

export interface Urun {
  ad: string;
  kategori: string;
  yer: string;
  miktar?: string;
  skt?: string; // YYYY-MM-DD
  barkod?: string;
  not?: string;
  eklenme: string; // ISO
}

export interface Kayit {
  id: string;
  updatedAt: string;
  deleted: boolean;
  data: Urun;
}

export interface Ayarlar {
  yerler: string[];
  /** Kullanıcının kendi yazdığı kategoriler (hazır listeye ek). */
  kategoriler: string[];
  barkodlar: Record<string, { ad: string; kategori?: string }>;
  /** Yer ve kategorilerin tek tek ekleme/kaldırma zamanı (birleştirmede hiçbiri kaybolmasın diye). */
  yerZaman?: Record<string, Damga>;
  kategoriZaman?: Record<string, Damga>;
}

export interface Damga {
  z: string; // ISO
  sil?: boolean;
}

export interface Veri {
  app: 'Kilerim';
  schemaVersion: 1;
  updatedAt: string;
  updatedBy: string;
  records: Kayit[];
  settings: { updatedAt: string; data: Ayarlar };
}

export const KATEGORILER = [
  'Baharat',
  'Meyve',
  'Sebze',
  'Süt ürünü',
  'Et / Tavuk / Balık',
  'Bakliyat / Tahıl',
  'Konserve / Sos',
  'Atıştırmalık',
  'İçecek',
  'Dondurulmuş',
  'Diğer',
] as const;

/** Paketinde tarih yazmayan ürünler için önerilen raf ömrü (gün). */
export const TAHMINI_OMUR: Record<string, number> = {
  Baharat: 365,
  Meyve: 7,
  Sebze: 7,
  'Süt ürünü': 7,
  'Et / Tavuk / Balık': 3,
  'Bakliyat / Tahıl': 365,
  'Konserve / Sos': 365,
  Atıştırmalık: 90,
  İçecek: 180,
  Dondurulmuş: 90,
  Diğer: 30,
};

export const KATEGORI_SIMGE: Record<string, string> = {
  Baharat: '🌶️',
  Meyve: '🍎',
  Sebze: '🥕',
  'Süt ürünü': '🥛',
  'Et / Tavuk / Balık': '🍗',
  'Bakliyat / Tahıl': '🌾',
  'Konserve / Sos': '🥫',
  Atıştırmalık: '🍪',
  İçecek: '🧃',
  Dondurulmuş: '🧊',
  Diğer: '📦',
};

export function kategoriSimge(k: string): string {
  return KATEGORI_SIMGE[k] ?? '🏷️';
}

const YER_SIMGE: Record<string, string> = {
  Buzdolabı: '❄️',
  'Derin dondurucu': '🧊',
  Kiler: '🏠',
  'Baharat dolabı': '🧂',
  'Meyve sebze sepeti': '🧺',
};

export function yerSimge(y: string): string {
  return YER_SIMGE[y] ?? '📍';
}

export const VARSAYILAN_YERLER = ['Buzdolabı', 'Derin dondurucu', 'Kiler', 'Baharat dolabı', 'Meyve sebze sepeti'];

const ANAHTAR = 'kilerim.veri';
const CIHAZ = 'kilerim.cihaz';

export function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

let geciciKimlik = '';

export function cihazId(): string {
  const id = localStorage.getItem(CIHAZ) || geciciKimlik || uuid();
  geciciKimlik = id;
  if (localStorage.getItem(CIHAZ) !== id) yazabilirse(CIHAZ, id);
  return id;
}

export function bosVeri(): Veri {
  return {
    app: 'Kilerim',
    schemaVersion: 1,
    updatedAt: new Date(0).toISOString(),
    updatedBy: '',
    records: [],
    settings: { updatedAt: new Date(0).toISOString(), data: { yerler: [...VARSAYILAN_YERLER], kategoriler: [], barkodlar: {} } },
  };
}

/** Son açılıştaki sağlam liste (ana kayıt bozulursa buna dönülür). */
const YEDEK = 'kilerim.veri.yedek';
/** Okunamayan kayıt silinmez, buraya ayrılır. */
const BOZUK = 'kilerim.veri.bozuk';

export type YuklemeDurumu = 'tamam' | 'bos' | 'kurtarildi' | 'bozuk';
let durum: YuklemeDurumu = 'bos';

export function yuklemeDurumu(): YuklemeDurumu {
  return durum;
}

export function bozukVeri(): string | null {
  return localStorage.getItem(BOZUK);
}

/** Kayıt metnini çözer; Kilerim listesi değilse null. */
export function coz(ham: string | null | undefined): Veri | null {
  if (!ham) return null;
  try {
    const j = JSON.parse(ham);
    return j && typeof j === 'object' && Array.isArray(j.records) ? duzelt(j) : null;
  } catch {
    return null;
  }
}

function yazabilirse(anahtar: string, deger: string): void {
  try {
    localStorage.setItem(anahtar, deger);
  } catch {
    /* yer yok: ana kayıt daha önemli */
  }
}

export function yukle(): Veri {
  const ham = localStorage.getItem(ANAHTAR);
  const v = coz(ham);
  if (ham && v) {
    durum = 'tamam';
    yazabilirse(YEDEK, ham);
    return v;
  }
  if (ham) yazabilirse(BOZUK, ham);
  const y = coz(localStorage.getItem(YEDEK));
  durum = y ? 'kurtarildi' : ham ? 'bozuk' : 'bos';
  return y ?? bosVeri();
}

const metin = (x: unknown): string | undefined => (typeof x === 'string' && x.trim() ? x : typeof x === 'number' ? String(x) : undefined);
const metinler = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((k): k is string => typeof k === 'string' && !!k.trim()))] : []);

function gercekTarih(x: unknown): string | undefined {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return undefined;
  const t = new Date(`${x}T00:00:00Z`);
  return !isNaN(t.getTime()) && t.toISOString().startsWith(x) ? x : undefined;
}

/** Tek bir kaydı denetler: adı olmayan (Kilerim'e ait olmayan) kayıt alınmaz, eksik alanlar tamamlanır. */
function kayitDuzelt(r: unknown): Kayit | null {
  const k = r as Kayit;
  if (!k || typeof k !== 'object' || typeof k.id !== 'string' || !k.id || !k.data || typeof k.data !== 'object') return null;
  const ad = metin(k.data.ad);
  if (!ad) return null;
  const zaman = metin(k.updatedAt) ?? new Date(0).toISOString();
  return {
    ...k,
    updatedAt: zaman,
    deleted: k.deleted === true,
    data: {
      ...k.data,
      ad,
      kategori: metin(k.data.kategori) ?? 'Diğer',
      yer: metin(k.data.yer) ?? 'Kiler',
      miktar: metin(k.data.miktar),
      skt: gercekTarih(k.data.skt),
      barkod: metin(k.data.barkod),
      not: metin(k.data.not),
      eklenme: metin(k.data.eklenme) ?? zaman,
    },
  };
}

function damgalar(x: unknown): Record<string, Damga> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  return Object.fromEntries(
    Object.entries(x as Record<string, Damga>)
      .filter(([, d]) => d && typeof d.z === 'string')
      .map(([ad, d]) => [ad, d.sil ? { z: d.z, sil: true } : { z: d.z }]),
  );
}

function barkodDuzelt(x: unknown): Ayarlar['barkodlar'] {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  return Object.fromEntries(Object.entries(x as Ayarlar['barkodlar']).filter(([, b]) => b && typeof b.ad === 'string' && b.ad));
}

/** Eksik alanları tamamlar, bozuk kayıtları ayıklar (eski, yarım ya da başka yerden gelen veriler için). */
export function duzelt(v: Partial<Veri> | null | undefined): Veri {
  const b = bosVeri();
  if (!v || typeof v !== 'object') return b;
  const ayar = v.settings?.data;
  const yerler = metinler(ayar?.yerler);
  return {
    ...b,
    updatedAt: metin(v.updatedAt) ?? b.updatedAt,
    updatedBy: metin(v.updatedBy) ?? '',
    records: Array.isArray(v.records) ? v.records.map(kayitDuzelt).filter((r): r is Kayit => !!r) : [],
    settings: {
      updatedAt: metin(v.settings?.updatedAt) ?? b.settings.updatedAt,
      data: {
        yerler: yerler.length ? yerler : b.settings.data.yerler,
        kategoriler: metinler(ayar?.kategoriler),
        barkodlar: barkodDuzelt(ayar?.barkodlar),
        yerZaman: damgalar(ayar?.yerZaman),
        kategoriZaman: damgalar(ayar?.kategoriZaman),
      },
    },
  };
}

/** Listeyi telefona yazar. Yer kalmadıysa false döner. */
export function kaydet(v: Veri): boolean {
  const ham = JSON.stringify(v);
  try {
    localStorage.setItem(ANAHTAR, ham);
    return true;
  } catch {
    try {
      // Ana kayda yer açmak için eski kopyayı bırak
      localStorage.removeItem(YEDEK);
      localStorage.setItem(ANAHTAR, ham);
      return true;
    } catch {
      return false;
    }
  }
}

type ListeAdi = 'yerler' | 'kategoriler';
const zamanAlani = (l: ListeAdi) => (l === 'yerler' ? 'yerZaman' : 'kategoriZaman');

export function listeyeEkle(v: Veri, l: ListeAdi, ad: string): void {
  const z = simdi();
  if (!v.settings.data[l].includes(ad)) v.settings.data[l].push(ad);
  (v.settings.data[zamanAlani(l)] ??= {})[ad] = { z };
  v.settings.updatedAt = z;
}

export function listedenSil(v: Veri, l: ListeAdi, ad: string): void {
  const z = simdi();
  v.settings.data[l] = v.settings.data[l].filter((x) => x !== ad);
  (v.settings.data[zamanAlani(l)] ??= {})[ad] = { z, sil: true };
  v.settings.updatedAt = z;
}

export function simdi(): string {
  return new Date().toISOString();
}

/** İki cihazın verisini birleştirir: aynı id'de updatedAt'i yeni olan kazanır. */
export function birlestir(a: Veri, b: Veri): Veri {
  const harita = new Map<string, Kayit>();
  for (const r of [...a.records, ...b.records]) {
    const var_ = harita.get(r.id);
    if (!var_ || r.updatedAt > var_.updatedAt) harita.set(r.id, r);
  }
  const sinir = new Date(Date.now() - 90 * 86400000).toISOString();
  const records = [...harita.values()].filter((r) => !(r.deleted && r.updatedAt < sinir));
  records.sort((x, y) => x.id.localeCompare(y.id));
  return {
    ...a,
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
    updatedBy: a.updatedAt > b.updatedAt ? a.updatedBy : b.updatedBy,
    records,
    settings: ayarBirlestir(a.settings, b.settings),
  };
}

function listeBirlestir(yeni: Ayarlar, eski: Ayarlar, l: ListeAdi): { liste: string[]; zaman: Record<string, Damga> } {
  const yz = yeni[zamanAlani(l)] ?? {};
  const ez = eski[zamanAlani(l)] ?? {};
  const zaman: Record<string, Damga> = {};
  for (const ad of [...new Set([...Object.keys(yz), ...Object.keys(ez)])].sort()) {
    const y = yz[ad];
    const e = ez[ad];
    zaman[ad] = !e || (y && y.z >= e.z) ? y : e;
  }
  return { liste: [...new Set([...yeni[l], ...eski[l]])].filter((ad) => !zaman[ad]?.sil), zaman };
}

/** Yer ve kategoriler tek tek birleşir: bir cihazda eklenen, ötekinin ayarı daha yeni diye kaybolmaz. */
function ayarBirlestir(a: Veri['settings'], b: Veri['settings']): Veri['settings'] {
  const [yeni, eski] = a.updatedAt >= b.updatedAt ? [a, b] : [b, a];
  const birlesik = { ...eski.data.barkodlar, ...yeni.data.barkodlar };
  const barkodlar = Object.fromEntries(Object.entries(birlesik).sort(([x], [y]) => (x < y ? -1 : 1)));
  // Ayarlarına hiç dokunulmamış cihazın varsayılan listesi, kaldırılmış yerleri geri getirmesin
  const dokunulmamis = Date.parse(eski.updatedAt) === 0 && !Object.keys(eski.data.yerZaman ?? {}).length;
  const y = listeBirlestir(yeni.data, dokunulmamis ? { ...eski.data, yerler: [] } : eski.data, 'yerler');
  const k = listeBirlestir(yeni.data, eski.data, 'kategoriler');
  return {
    updatedAt: yeni.updatedAt,
    data: {
      yerler: y.liste.length ? y.liste : yeni.data.yerler,
      kategoriler: k.liste,
      barkodlar,
      yerZaman: y.zaman,
      kategoriZaman: k.zaman,
    },
  };
}

/** Verinin içeriği (zaman damgaları hariç üst bilgi) aynı mı? */
export function ayniIcerik(a: Veri, b: Veri): boolean {
  const ozet = (v: Veri) => JSON.stringify([v.records, v.settings]);
  return ozet(a) === ozet(b);
}
