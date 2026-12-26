import { describe, expect, it } from 'vitest';
import { durum, grup, gunEkle, kalanGun, kalanMetin, metindenTarihler } from './dates';
import { ayniIcerik, birlestir, bosVeri, duzelt, listedenSil, listeyeEkle, type Kayit, type Veri } from './store';
import { TARIFLER, tarifOner, tarifSimge } from './recipes';
import { gistIdTemizle } from './sync';

const BUGUN = '2026-12-20';

describe('durum renkleri', () => {
  it('geçmiş, 3 gün, 7 gün ve sonrası', () => {
    expect(durum('2026-12-19', BUGUN)).toBe('gecti');
    expect(durum('2026-12-20', BUGUN)).toBe('kritik');
    expect(durum('2026-12-23', BUGUN)).toBe('kritik');
    expect(durum('2026-12-24', BUGUN)).toBe('yakin');
    expect(durum('2026-12-27', BUGUN)).toBe('yakin');
    expect(durum('2026-12-28', BUGUN)).toBe('iyi');
    expect(durum(undefined, BUGUN)).toBe('yok');
  });
  it('kalan gün ve metin', () => {
    expect(kalanGun('2027-01-01', BUGUN)).toBe(12);
    expect(kalanMetin('2026-12-20', BUGUN)).toBe('Bugün son gün');
    expect(kalanMetin('2026-12-21', BUGUN)).toBe('Yarın son gün');
    expect(kalanMetin('2026-12-15', BUGUN)).toBe('5 gün geçti');
    expect(gunEkle('2026-12-30', 3)).toBe('2027-01-02');
  });
});

describe('kameradan okunan metinden tarih', () => {
  const t = (s: string) => metindenTarihler(s, BUGUN);
  it('yaygın biçimler', () => {
    expect(t('SKT 12.05.2027')).toEqual(['2027-05-12']);
    expect(t('TETT: 03/11/27')).toEqual(['2027-11-03']);
    expect(t('EXP 2027-08-15')).toEqual(['2027-08-15']);
    expect(t('12 05 2027')).toEqual(['2027-05-12']);
    expect(t('120527')).toEqual(['2027-05-12']);
  });
  it('yalnızca ay/yıl: ayın son günü', () => {
    expect(t('TETT 02/2028')).toEqual(['2028-02-29']);
    expect(t('05.27')).toEqual(['2027-05-31']);
  });
  it('OCR karışıklıkları ve saçma tarihler', () => {
    expect(t('S KT 1O.O6.2O27')).toEqual(['2027-06-10']);
    expect(t('31.02.2027')).toEqual([]);
    expect(t('01.01.1999')).toEqual([]);
    expect(t('Parti 4471 L23')).toEqual([]);
  });
  it('üretim ve son kullanma birlikte: ikisi de aday', () => {
    expect(t('ÜT 01.06.2026 SKT 01.06.2027')).toEqual(['2026-06-01', '2027-06-01']);
  });
});

function kayit(id: string, ad: string, updatedAt: string, ek: Partial<Kayit> = {}, skt?: string): Kayit {
  return { id, updatedAt, deleted: false, data: { ad, kategori: 'Diğer', yer: 'Kiler', skt, eklenme: updatedAt }, ...ek };
}

describe('eşitleme birleştirmesi', () => {
  it('yeni olan kazanır, iki taraftakiler korunur, silinenler taşınır', () => {
    const z = new Date().toISOString();
    const once = new Date(Date.now() - 60000).toISOString();
    const a: Veri = { ...bosVeri(), records: [kayit('1', 'Süt', once), kayit('2', 'Peynir', z)] };
    const b: Veri = {
      ...bosVeri(),
      records: [kayit('1', 'Süt (yarım)', z), kayit('3', 'Yumurta', z), kayit('2', 'Peynir', once, { deleted: true })],
    };
    const s = birlestir(a, b);
    expect(s.records.map((r) => [r.id, r.data.ad, r.deleted])).toEqual([
      ['1', 'Süt (yarım)', false],
      ['2', 'Peynir', false],
      ['3', 'Yumurta', false],
    ]);
  });
  it('90 günden eski silinmiş kayıtlar temizlenir', () => {
    const eski = new Date(Date.now() - 100 * 86400000).toISOString();
    const a: Veri = { ...bosVeri(), records: [kayit('1', 'X', eski, { deleted: true })] };
    expect(birlestir(a, bosVeri()).records).toHaveLength(0);
  });
  it('barkod adları iki taraftan da korunur', () => {
    const a = bosVeri();
    const b = bosVeri();
    a.settings.data.barkodlar = { '111': { ad: 'Un' } };
    b.settings.data.barkodlar = { '222': { ad: 'Şeker' } };
    b.settings.updatedAt = new Date().toISOString();
    expect(Object.keys(birlestir(a, b).settings.data.barkodlar).sort()).toEqual(['111', '222']);
  });
});

describe('tarif önerisi', () => {
  it('bitmek üzere olan ürünü kullanan tarifler önce gelir', () => {
    const z = new Date().toISOString();
    const r = [
      kayit('1', 'Domates', z, {}, '2026-12-21'),
      kayit('2', 'Yumurta', z, {}, '2027-01-10'),
      kayit('3', 'Sivri biber', z, {}, '2026-12-25'),
    ];
    const o = tarifOner(r, BUGUN);
    expect(o[0].tarif.ad).toBe('Menemen');
    expect(o[0].eslesen.map((e) => e.urun)).toEqual(['Yumurta', 'Domates', 'Sivri biber']);
  });
  it('acil ürün yoksa öneri yok; tarihi geçmiş ürün kullanılmaz', () => {
    const z = new Date().toISOString();
    expect(tarifOner([kayit('1', 'Domates', z, {}, '2027-03-01')], BUGUN)).toEqual([]);
    expect(tarifOner([kayit('1', 'Domates', z, {}, '2026-12-10')], BUGUN)).toEqual([]);
  });
  it('"biber salçası" biber yerine geçmez ama "domates salçası" salça olur', () => {
    const z = new Date().toISOString();
    const o = tarifOner([kayit('1', 'Biber salçası', z, {}, '2026-12-22'), kayit('2', 'Patates', z, {}, '2026-12-22')], BUGUN, 50);
    const yemek = o.find((x) => x.tarif.ad === 'Patates yemeği')!;
    expect(yemek.eslesen.map((e) => e.malzeme)).toContain('salça');
    expect(yemek.eslesen.map((e) => e.malzeme)).not.toContain('biber');
  });
});

describe('gist adresi', () => {
  it('adres ya da ID kabul edilir', () => {
    expect(gistIdTemizle('https://gist.github.com/Celal84/4f1c9a0b1c2d3e4f5a6b7c8d9e0f1a2b/')).toBe('4f1c9a0b1c2d3e4f5a6b7c8d9e0f1a2b');
    expect(gistIdTemizle(' 4f1c9a0b1c2d3e4f5a6b7c8d9e0f1a2b ')).toBe('4f1c9a0b1c2d3e4f5a6b7c8d9e0f1a2b');
  });
});

describe('Gist eşitleme akışı', () => {
  it('uzaktaki kayıtları alır, yereldekileri gönderir', async () => {
    const { esitle, DOSYA } = await import('./sync');
    const z = new Date().toISOString();
    const uzak: Veri = { ...bosVeri(), records: [kayit('u', 'Un', z)] };
    const yerel: Veri = { ...bosVeri(), records: [kayit('y', 'Yağ', z)] };
    let gonderilen: Veri | null = null;
    const eski = globalThis.fetch;
    globalThis.fetch = (async (_u: string, init?: RequestInit) => {
      if (init?.method === 'PATCH') {
        gonderilen = JSON.parse(JSON.parse(String(init.body)).files[DOSYA].content);
        return new Response('{}', { status: 200 });
      }
      return new Response(JSON.stringify({ files: { [DOSYA]: { content: JSON.stringify(uzak) } } }), { status: 200 });
    }) as typeof fetch;
    try {
      const s = await esitle({ gistId: 'abc', token: 't' }, yerel);
      expect(s.records.map((r) => r.id)).toEqual(['u', 'y']);
      expect(gonderilen!.records.map((r) => r.id)).toEqual(['u', 'y']);
    } finally {
      globalThis.fetch = eski;
    }
  });
  it('hatalar Türkçe', async () => {
    const { esitle } = await import('./sync');
    const eski = globalThis.fetch;
    globalThis.fetch = (async () => new Response('', { status: 401 })) as typeof fetch;
    try {
      await expect(esitle({ gistId: 'abc', token: 't' }, bosVeri())).rejects.toThrow('Token geçersiz');
    } finally {
      globalThis.fetch = eski;
    }
  });
});

describe('ana sayfa grupları ve kendi kategoriler', () => {
  it('geçmiş kırmızı, 7 güne kadar yaklaşan, sonrası ve tarihsiz diğer', () => {
    expect(grup('2026-12-19', BUGUN)).toBe('gecti');
    expect(grup('2026-12-20', BUGUN)).toBe('yaklasan');
    expect(grup('2026-12-27', BUGUN)).toBe('yaklasan');
    expect(grup('2026-12-28', BUGUN)).toBe('diger');
    expect(grup(undefined, BUGUN)).toBe('diger');
  });
  it('eski veride kategoriler alanı yoksa boş liste olur', () => {
    const v = duzelt({ records: [], settings: { updatedAt: '', data: { yerler: ['Kiler'], barkodlar: {} } } } as never);
    expect(v.settings.data.kategoriler).toEqual([]);
    expect(v.settings.data.yerler).toEqual(['Kiler']);
  });
});

describe('simgeler', () => {
  it('her tarifin kendi simgesi var', () => {
    expect(TARIFLER.filter((t) => tarifSimge(t.ad) === '🍽️')).toEqual([]);
  });
});

describe('kütüphane ve birimler', async () => {
  const { birimOner, katalogBul, miktarCoz, KATALOG } = await import('./katalog');
  it('sıvılar litre, yumurta adet, sebze kilo, maydanoz bağ', () => {
    expect(birimOner('Süt', 'Süt ürünü')).toBe('lt');
    expect(birimOner('Portakal suyu', 'Diğer')).toBe('lt');
    expect(birimOner('Ayçiçek yağı', 'Diğer')).toBe('lt');
    expect(birimOner('Yumurta', 'Diğer')).toBe('adet');
    expect(birimOner('Köy yumurtası', 'Diğer')).toBe('adet');
    expect(birimOner('Domates', 'Sebze')).toBe('kg');
    expect(birimOner('Bamya', 'Sebze')).toBe('kg');
    expect(birimOner('Maydanoz', 'Sebze')).toBe('bağ');
  });
  it('ada göre doğru ürün bulunur, benzer adlar karışmaz', () => {
    expect(katalogBul('Süzme yoğurt')?.ad).toBe('Yoğurt');
    expect(katalogBul('Dana sucuk')?.ad).toBe('Sucuk');
    expect(katalogBul('Pul biber')?.ad).toBe('Pul biber');
    expect(katalogBul('Biber salçası')?.ad).toBe('Biber salçası');
    expect(katalogBul('Kırmızı biber')).toBeUndefined();
  });
  it('eski miktar yazıları ayrıştırılır', () => {
    expect(miktarCoz('1,5 kg')).toEqual({ sayi: '1,5', birim: 'kg' });
    expect(miktarCoz('1 demet')).toEqual({ sayi: '1', birim: 'bağ' });
    expect(miktarCoz('3 adet')).toEqual({ sayi: '3', birim: 'adet' });
    expect(miktarCoz('yarım paket')).toEqual({ sayi: 'yarım paket' });
  });
  it('kütüphanede aynı ad iki kez yok ve görseller mevcut', async () => {
    const adlar = KATALOG.map((k) => k.ad);
    expect(new Set(adlar).size).toBe(adlar.length);
    const fs = await import('node:fs');
    for (const k of KATALOG) if (k.gorsel) expect(fs.existsSync(`public/urunler/${k.gorsel}.png`), k.gorsel).toBe(true);
  });
});

describe('veri güvenliği (1.3.1)', () => {
  const Z1 = '2026-12-20T10:00:00.000Z';
  const Z2 = '2026-12-21T10:00:00.000Z';

  it('adı olmayan kayıt ayıklanır, eksik alanlar tamamlanır, geçersiz tarih atılır', () => {
    const v = duzelt({
      records: [
        { id: '1', updatedAt: Z1, deleted: false, data: { baslik: 'başka uygulama' } },
        { id: '2', data: { ad: 'Süt', skt: '2026-02-31', miktar: 5 } },
        null,
      ],
      settings: { data: { yerler: ['Kiler', 5, 'Kiler'], barkodlar: { a: null, b: { ad: 'Un' } } } },
    } as never);
    expect(v.records).toHaveLength(1);
    expect(v.records[0].data).toMatchObject({ ad: 'Süt', kategori: 'Diğer', yer: 'Kiler', miktar: '5', skt: undefined });
    expect(v.settings.data.yerler).toEqual(['Kiler']);
    expect(v.settings.data.barkodlar).toEqual({ b: { ad: 'Un' } });
  });

  it('bir cihazda eklenen yer, ötekinin ayarı daha yeni diye kaybolmaz; kaldırılan yer geri gelmez', () => {
    const a = bosVeri();
    const b = bosVeri();
    a.settings.updatedAt = Z1;
    a.settings.data.yerler.push('Balkon');
    b.settings.updatedAt = Z2;
    listedenSil(b, 'yerler', 'Kiler');
    for (const s of [birlestir(a, b), birlestir(b, a)]) {
      expect(s.settings.data.yerler).toContain('Balkon');
      expect(s.settings.data.yerler).not.toContain('Kiler');
    }
    // Yeni kurulan cihazın varsayılan listesi, eski sürümde kaldırılmış yeri geri getirmez
    const eski = bosVeri();
    eski.settings.updatedAt = Z1;
    eski.settings.data.yerler = ['Buzdolabı'];
    expect(birlestir(bosVeri(), eski).settings.data.yerler).toEqual(['Buzdolabı']);
    // Kaldırılan yer sonra yeniden eklenebilir
    b.settings.data.yerZaman!.Kiler.z = Z2;
    const s = birlestir(a, b);
    listeyeEkle(s, 'yerler', 'Kiler');
    expect(birlestir(b, s).settings.data.yerler).toContain('Kiler');
  });

  it('birleştirme tekrarlanınca sonuç değişmez (boşuna gönderim olmaz)', () => {
    const a = bosVeri();
    a.records.push(kayit('1', 'Süt', Z1));
    a.settings.updatedAt = Z1;
    listeyeEkle(a, 'yerler', 'Balkon');
    const b = bosVeri();
    b.settings.updatedAt = Z2;
    b.settings.data.barkodlar = { '9': { ad: 'Un' }, '1': { ad: 'Şeker' } };
    const s = birlestir(a, b);
    expect(ayniIcerik(birlestir(a, s), s)).toBe(true);
    expect(ayniIcerik(birlestir(s, s), s)).toBe(true);
  });

  const gistle = async (files: Record<string, { content: string }>) => {
    const { esitle } = await import('./sync');
    const yontemler: string[] = [];
    const eski = globalThis.fetch;
    globalThis.fetch = (async (_u: string, i?: RequestInit) => {
      yontemler.push(i?.method ?? 'GET');
      return new Response(JSON.stringify({ files }), { status: 200 });
    }) as typeof fetch;
    try {
      const sonuc = await esitle({ gistId: 'a', token: 't' }, { ...bosVeri(), records: [kayit('1', 'Süt', Z1)] }).catch((e: Error) => e.message);
      return { sonuc, yontemler };
    } finally {
      globalThis.fetch = eski;
    }
  };

  it("başka uygulamanın Gist'i okunmaz ve üstüne yazılmaz", async () => {
    const r = await gistle({ 'Pusula_sync.json': { content: JSON.stringify({ app: 'Pusula', records: [{ id: 'x', data: { baslik: 'y' } }] }) } });
    expect(r.sonuc).toContain('başka bir uygulamaya ait');
    expect(r.yontemler).toEqual(['GET']);
  });
  it('okunamayan ortak listenin üstüne yazılmaz; boş Gist doldurulur', async () => {
    const bozuk = await gistle({ 'Kilerim_sync.json': { content: '{"records": [' } });
    expect(bozuk.sonuc).toContain('okunamadı');
    expect(bozuk.yontemler).toEqual(['GET']);
    expect((await gistle({ 'Kilerim_sync.json': { content: '{}' } })).yontemler).toEqual(['GET', 'PATCH']);
    expect((await gistle({ 'gistfile1.txt': { content: '{}' } })).yontemler).toEqual(['GET', 'PATCH']);
  });
});
