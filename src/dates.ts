// Tarih yardımcıları: durum renkleri ve kameradan okunan metinden son kullanma tarihi çıkarma.
// Tarihler "YYYY-MM-DD" biçiminde, yerel gün olarak tutulur.

export type Durum = 'gecti' | 'kritik' | 'yakin' | 'iyi' | 'yok';

export function bugunStr(d: Date = new Date()): string {
  return isoGun(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function isoGun(y: number, m: number, g: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(g).padStart(2, '0')}`;
}

function gunSayisi(iso: string): number {
  const [y, m, g] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, g) / 86400000;
}

/** Son kullanma tarihine kalan gün (geçmişse negatif). */
export function kalanGun(skt: string, bugun: string = bugunStr()): number {
  return Math.round(gunSayisi(skt) - gunSayisi(bugun));
}

/** Geçmiş: kırmızı, 0-3 gün: turuncu, 4-7 gün: sarı, sonrası: yeşil. */
export function durum(skt: string | undefined, bugun: string = bugunStr()): Durum {
  if (!skt) return 'yok';
  const k = kalanGun(skt, bugun);
  if (k < 0) return 'gecti';
  if (k <= 3) return 'kritik';
  if (k <= 7) return 'yakin';
  return 'iyi';
}

export type Grup = 'gecti' | 'yaklasan' | 'diger';

/** Ana sayfa grupları: geçmiş (kırmızı), 7 gün içinde yaklaşan (sarı), diğerleri (yeşil). */
export function grup(skt: string | undefined, bugun: string = bugunStr()): Grup {
  const d = durum(skt, bugun);
  if (d === 'gecti') return 'gecti';
  if (d === 'kritik' || d === 'yakin') return 'yaklasan';
  return 'diger';
}

export function kalanMetin(skt: string | undefined, bugun: string = bugunStr()): string {
  if (!skt) return 'Tarih yok';
  const k = kalanGun(skt, bugun);
  if (k < -1) return `${-k} gün geçti`;
  if (k === -1) return 'Dün geçti';
  if (k === 0) return 'Bugün son gün';
  if (k === 1) return 'Yarın son gün';
  if (k < 60) return `${k} gün kaldı`;
  if (k < 730) return `${Math.round(k / 30)} ay kaldı`;
  return `${Math.round(k / 365)} yıl kaldı`;
}

export function gunEkle(iso: string, gun: number): string {
  const [y, m, g] = iso.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1, g + gun));
  return isoGun(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function tarihGoster(iso: string | undefined): string {
  if (!iso) return '';
  const [y, m, g] = iso.split('-');
  return `${g}.${m}.${y}`;
}

function ayinSonGunu(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function gecerli(y: number, m: number, g: number): boolean {
  return m >= 1 && m <= 12 && g >= 1 && g <= ayinSonGunu(y, m);
}

function yil(s: string): number {
  const n = Number(s);
  return s.length === 2 ? 2000 + n : n;
}

/**
 * Kameradan okunan metindeki tarih adaylarını bulur.
 * Desteklenen: 12.05.2027, 12/05/27, 12-05-2027, 12 05 2027, 05/2027, 05.27 (ay.yıl), 2027-05-12.
 * Ay/yıl biçiminde ayın son günü alınır (paketlerde "TETT 05/2027" böyle okunur).
 * Akla yatkın aralık: bugünden 1 yıl önce ile 15 yıl sonrası.
 */
export function metindenTarihler(metin: string, bugun: string = bugunStr()): string[] {
  const t = metin
    .toUpperCase()
    .replace(/[OQD]/g, '0')
    .replace(/[IL|!]/g, '1')
    .replace(/S/g, '5')
    .replace(/B/g, '8')
    .replace(/[,;:]/g, '.');
  const sonuc: string[] = [];
  const ekle = (iso: string) => {
    const k = kalanGun(iso, bugun);
    if (k >= -366 && k <= 15 * 366 && !sonuc.includes(iso)) sonuc.push(iso);
  };
  const ayr = '[./\\- ]';
  let m: RegExpExecArray | null;

  // YYYY-MM-DD
  const r0 = new RegExp(`(?<!\\d)(20\\d{2})${ayr}(\\d{1,2})${ayr}(\\d{1,2})(?!\\d)`, 'g');
  while ((m = r0.exec(t))) {
    const y = +m[1], a = +m[2], g = +m[3];
    if (gecerli(y, a, g)) ekle(isoGun(y, a, g));
  }
  // GG.AA.YYYY / GG.AA.YY
  const r1 = new RegExp(`(?<!\\d)(\\d{1,2})${ayr}(\\d{1,2})${ayr}(20\\d{2}|\\d{2})(?!\\d)`, 'g');
  while ((m = r1.exec(t))) {
    const g = +m[1], a = +m[2], y = yil(m[3]);
    if (gecerli(y, a, g)) ekle(isoGun(y, a, g));
  }
  // Bitişik GGAAYYYY ya da GGAAYY (ör. 120527)
  const r2 = /(?<!\d)(\d{2})(\d{2})(20\d{2}|\d{2})(?!\d)/g;
  while ((m = r2.exec(t))) {
    const g = +m[1], a = +m[2], y = yil(m[3]);
    if (gecerli(y, a, g)) ekle(isoGun(y, a, g));
  }
  // AA/YYYY ya da AA.YY (yalnızca gün içermeyen yerlerde)
  if (sonuc.length === 0) {
    const r3 = new RegExp(`(?<![\\d./\\-])(\\d{1,2})${ayr}(20\\d{2}|\\d{2})(?![\\d./\\-])`, 'g');
    while ((m = r3.exec(t))) {
      const a = +m[1], y = yil(m[2]);
      if (a >= 1 && a <= 12) ekle(isoGun(y, a, ayinSonGunu(y, a)));
    }
  }
  return sonuc;
}
