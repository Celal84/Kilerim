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

export function cihazId(): string {
  let id = localStorage.getItem(CIHAZ);
  if (!id) {
    id = uuid();
    localStorage.setItem(CIHAZ, id);
  }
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

export function yukle(): Veri {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (!ham) return bosVeri();
    return duzelt(JSON.parse(ham));
  } catch {
    return bosVeri();
  }
}

/** Eksik alanları tamamlar (eski ya da yarım gelen veriler için). */
export function duzelt(v: Partial<Veri> | null | undefined): Veri {
  const b = bosVeri();
  if (!v || typeof v !== 'object') return b;
  const ayar = v.settings?.data;
  return {
    ...b,
    updatedAt: v.updatedAt ?? b.updatedAt,
    updatedBy: v.updatedBy ?? '',
    records: Array.isArray(v.records) ? v.records.filter((r) => r && r.id && r.data) : [],
    settings: {
      updatedAt: v.settings?.updatedAt ?? b.settings.updatedAt,
      data: {
        yerler: Array.isArray(ayar?.yerler) && ayar!.yerler.length ? ayar!.yerler : b.settings.data.yerler,
        kategoriler: Array.isArray(ayar?.kategoriler) ? ayar!.kategoriler.filter((k) => typeof k === 'string') : [],
        barkodlar: ayar?.barkodlar && typeof ayar.barkodlar === 'object' ? ayar.barkodlar : {},
      },
    },
  };
}

export function kaydet(v: Veri): void {
  localStorage.setItem(ANAHTAR, JSON.stringify(v));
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
  const settings = a.settings.updatedAt >= b.settings.updatedAt ? a.settings : b.settings;
  // Barkod adları iki taraftan da korunur
  const barkodlar = { ...(a.settings === settings ? b : a).settings.data.barkodlar, ...settings.data.barkodlar };
  return {
    ...a,
    updatedAt: a.updatedAt > b.updatedAt ? a.updatedAt : b.updatedAt,
    updatedBy: a.updatedAt > b.updatedAt ? a.updatedBy : b.updatedBy,
    records,
    settings: { updatedAt: settings.updatedAt, data: { ...settings.data, barkodlar } },
  };
}

/** Verinin içeriği (zaman damgaları hariç üst bilgi) aynı mı? */
export function ayniIcerik(a: Veri, b: Veri): boolean {
  const ozet = (v: Veri) => JSON.stringify([v.records, v.settings]);
  return ozet(a) === ozet(b);
}
