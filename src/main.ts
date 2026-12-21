import './style.css';
import { bugunStr, grup, gunEkle, kalanGun, kalanMetin, tarihGoster, type Grup } from './dates';
import {
  KATEGORILER,
  birlestir,
  TAHMINI_OMUR,
  cihazId,
  duzelt,
  kategoriSimge,
  yerSimge,
  kaydet,
  simdi,
  uuid,
  yukle,
  type Kayit,
  type Urun,
  type Veri,
} from './store';
import { normal, tarifAra, tarifOner, tarifSimge, TARIF_KATEGORILERI, TUM_TARIFLER, type Oneri } from './recipes';
import { BIRIMLER, KATALOG, birimOner, gorselYolu, katalogBul, miktarCoz, omurMetni, type KatalogUrun } from './katalog';
import {
  HesapHatasi,
  cihazCikar,
  cikisYap,
  girisYap,
  hesabiSil,
  hesap,
  hesapVerisiniEsitle,
  hesapYenile,
  kayitOl,
  planlar,
  proMu,
  satinAlimlariBagla,
  sifreDegistir,
  sonHesapEsitleme,
  sunucuVar,
  urunSiniri,
  type Hesap,
} from './hesap';
import {
  URUN_DENEME,
  URUN_PRO,
  denemeBaslat,
  fiyatlar,
  geriYukle,
  kodKullan,
  magazaDurumu,
  platform,
  proSatinAl,
  satinAlmaVar,
} from './magaza';
import { temaUygula, temaOku, temaYaz, TEMALAR, type Tema } from './tema';
import {
  SyncHatasi,
  baglantiTest,
  esitle,
  gistIdTemizle,
  gistIdKaydet,
  syncAyarOku,
  syncAyarYaz,
  syncParcalari,
  tokenKaydet,
  tokenMaske,
  type SyncDurum,
} from './sync';
import { SURUM, guncelle, servisIsciKaydet, yeniSurumVarMi, yerelMi, type YeniSurum } from './update';
import {
  barkodTara,
  barkodUrun,
  dosyadanResim,
  fotodanBarkod,
  kameraAc,
  kameraKapat,
  kameraVarMi,
  kareKes,
  ocrHazirla,
  tarihOku,
} from './scanner';

// ---------- Durum ----------
let veri: Veri = yukle();
let sekme: 'dolap' | 'kutuphane' | 'tarif' | 'ayarlar' = 'dolap';
let kutAra = '';
let tarifArama = '';
let tarifKat = 'Tümü';
let tarifSayisi = 30;
let kutKategori = 'Tümü';
let yerFiltre = 'Tümü';
let grupFiltre: Grup | null = null;
let arama = '';
let gorunum: 'liste' | 'raf' = localStorage.getItem('kilerim.gorunum') === 'raf' ? 'raf' : 'liste';
let syncDurum: SyncDurum = syncAyarOku() || hesap() ? 'bekliyor' : 'kapali';
const esitlemeVar = () => !!syncAyarOku() || !!hesap();
let syncMesaj = '';
let yeniSurum: YeniSurum | null = null;
let syncZamanlayici: ReturnType<typeof setTimeout> | undefined;
let syncCalisiyor = false;

const app = document.getElementById('app')!;

// ---------- Yardımcılar ----------
const kac = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const IKON = {
  ara: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  kutuphane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg>',
  dolap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 11h16M9 7h1M9 15h1"/></svg>',
  tarif: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 13h12a0 0 0 0 1 0 0 6 6 0 0 1-6 6h0a6 6 0 0 1-6-6 0 0 0 0 1 0 0Z"/><path d="M4 13h16M9 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4"/></svg>',
  ayar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  barkod: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>',
  takvim: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  bilgi: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  kamera: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:-3px"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
};

function toast(metin: string, eylem?: { ad: string; fn: () => void }, sure = 3500) {
  document.querySelector('.toast')?.remove();
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = kac(metin) + (eylem ? `<button>${kac(eylem.ad)}</button>` : '');
  if (eylem) t.querySelector('button')!.onclick = () => (eylem.fn(), t.remove());
  document.body.appendChild(t);
  setTimeout(() => t.remove(), sure);
}

function aktifler(): Kayit[] {
  return veri.records.filter((r) => !r.deleted);
}

function sirala(a: Kayit, b: Kayit): number {
  const ka = a.data.skt ? kalanGun(a.data.skt) : 99999;
  const kb = b.data.skt ? kalanGun(b.data.skt) : 99999;
  return ka - kb || a.data.ad.localeCompare(b.data.ad, 'tr');
}

// ---------- Kayıt değişiklikleri ----------
function degisti() {
  veri.updatedAt = simdi();
  veri.updatedBy = cihazId();
  kaydet(veri);
  esitlemeyiPlanla(5000);
  ciz();
}

/** Ücretsiz sürümde ürün sınırı (Pro ve denemede sınırsız). */
function urunSiniriDoldu(): boolean {
  return !proMu() && aktifler().length >= urunSiniri();
}

function urunKaydet(id: string | null, u: Urun) {
  const zaman = simdi();
  if (id) {
    const k = veri.records.find((r) => r.id === id);
    if (k) {
      k.data = u;
      k.updatedAt = zaman;
    }
  } else {
    veri.records.push({ id: uuid(), updatedAt: zaman, deleted: false, data: u });
  }
  if (u.barkod) {
    veri.settings.data.barkodlar[u.barkod] = { ad: u.ad, kategori: u.kategori };
    veri.settings.updatedAt = zaman;
  }
  degisti();
}

function urunSil(id: string, mesaj: string) {
  const k = veri.records.find((r) => r.id === id);
  if (!k) return;
  k.deleted = true;
  k.updatedAt = simdi();
  degisti();
  toast(mesaj, {
    ad: 'Geri al',
    fn: () => {
      k.deleted = false;
      k.updatedAt = simdi();
      degisti();
    },
  });
}

// ---------- Eşitleme ----------
function esitlemeyiPlanla(ms: number) {
  if (!esitlemeVar()) return;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  clearTimeout(syncZamanlayici);
  syncZamanlayici = setTimeout(() => simdiEsitle(), ms);
}

async function simdiEsitle(elle = false): Promise<void> {
  const a = syncAyarOku();
  if (!a && !hesap()) return;
  if (syncCalisiyor) return;
  syncCalisiyor = true;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  try {
    const once = JSON.stringify(veri.records);
    // 1) Hesabın cihazları arasında (Kilerim sunucusu)  2) Evdekilerle paylaşım (Gist)
    if (hesap()) {
      veri = await hesapVerisiniEsitle(veri);
      kaydet(veri);
    }
    if (a) {
      veri = await esitle(a, veri);
      kaydet(veri);
      a.sonEsitleme = simdi();
      syncAyarYaz(a);
    }
    syncDurum = 'esit';
    syncMesaj = '';
    if (elle) toast('Eşitlendi');
    if (once !== JSON.stringify(veri.records) || sekme === 'ayarlar') ciz();
    else noktaGuncelle();
  } catch (e) {
    syncDurum = 'hata';
    syncMesaj = e instanceof SyncHatasi || e instanceof HesapHatasi ? e.message : 'Eşitleme yapılamadı';
    if (elle) toast(syncMesaj);
    if (sekme === 'ayarlar') ciz();
    else noktaGuncelle();
    if (syncMesaj === 'Çevrimdışı' || syncMesaj.startsWith('İnternet') || syncMesaj.startsWith('GitHub limiti')) esitlemeyiPlanla(60000);
  } finally {
    syncCalisiyor = false;
  }
}

function noktaGuncelle() {
  const n = document.querySelector('.esit-nokta');
  if (n) {
    n.className = `esit-nokta ${syncDurum}`;
    n.setAttribute('title', { kapali: 'Paylaşım kapalı', esit: 'Eşit', bekliyor: 'Eşitleniyor', hata: syncMesaj }[syncDurum]);
  }
}

// ---------- Çizim ----------
function ciz() {
  const kaydirma = window.scrollY;
  app.innerHTML = `
    <header class="ust">
      <div class="marka"><img class="marka-logo" src="./favicon.png" alt=""><h1>Kilerim</h1><small>v${SURUM}</small></div>
      <span class="esit-nokta ${syncDurum}"></span>
      <button class="guncelle ${yeniSurum ? 'var' : ''}" data-eylem="guncelle">${yeniSurum ? `Güncelle (v${kac(yeniSurum.surum)})` : 'Güncelle'}</button>
    </header>
    <main>${
      sekme === 'dolap' ? dolapHtml() : sekme === 'kutuphane' ? kutuphaneHtml() : sekme === 'tarif' ? tarifHtml() : ayarlarHtml()
    }</main>
    <nav class="alt">
      ${navDugme('dolap', 'Dolabım', IKON.dolap)}${navDugme('kutuphane', 'Kütüphane', IKON.kutuphane)}
      <button class="hizli-ekle" data-eylem="ekle" aria-label="Hızlı ekle"><span>+</span>Hızlı ekle</button>
      ${navDugme('tarif', 'Tarifler', IKON.tarif)}${navDugme('ayarlar', 'Ayarlar', IKON.ayar)}
    </nav>`;
  noktaGuncelle();
  baglaOlaylar();
  window.scrollTo(0, kaydirma);
}

const GRUP_BILGI: Record<Grup, { baslik: string; kisa: string; simge: string }> = {
  gecti: { baslik: 'Tarihi geçenler', kisa: 'Tarihi geçti', simge: '⛔' },
  yaklasan: { baslik: 'Son kullanması yaklaşanlar', kisa: 'Yaklaşıyor', simge: '⏳' },
  diger: { baslik: 'Diğerleri', kisa: 'Rahat', simge: '✅' },
};

function navDugme(s: typeof sekme, ad: string, ik: string): string {
  return `<button class="${sekme === s ? 'secili' : ''}" data-sekme="${s}">${ik}${ad}</button>`;
}

/** Ürün görseli: kütüphanede fotoğrafı varsa fotoğraf, yoksa kategori simgesi. */
function gorselHtml(ad: string, kategori: string): string {
  const yol = gorselYolu(ad);
  if (yol) return `<img class="urun-foto" src="${yol}" alt="" loading="lazy">`;
  return katalogBul(ad)?.simge ?? kategoriSimge(kategori);
}

// ---------- Kütüphane ----------
const KUT_GRUPLAR: { ad: string; kategoriler: string[] }[] = [
  { ad: 'Sebze & Meyve', kategoriler: ['Sebze', 'Meyve'] },
  { ad: 'Süt & Kahvaltılık', kategoriler: ['Süt ürünü'] },
  { ad: 'Et & Balık', kategoriler: ['Et / Tavuk / Balık'] },
  { ad: 'Kiler & Bakliyat', kategoriler: ['Bakliyat / Tahıl', 'Konserve / Sos'] },
  { ad: 'Baharatlar', kategoriler: ['Baharat'] },
  { ad: 'İçecek & Dondurulmuş', kategoriler: ['İçecek', 'Dondurulmuş'] },
];

function kutuphaneHtml(): string {
  return `
    <h2 class="baslik">Yiyecek & Malzeme Kütüphanesi</h2>
    <p class="aciklama">Dokun, birimi ve tahmini tarihi hazır gelsin. ${KATALOG.length} ürün</p>
    <div class="ara">${IKON.ara}<input type="search" placeholder="Malzeme, meyve, sebze ara…" value="${kac(kutAra)}" data-kut-ara></div>
    <div class="yerler">${['Tümü', ...KUT_GRUPLAR.map((g) => g.ad)]
      .map((g) => `<button class="cip ${kutKategori === g ? 'secili' : ''}" data-kut-kat="${kac(g)}">${kac(g)}</button>`)
      .join('')}</div>
    <div class="kut-liste">${kutListeHtml()}</div>`;
}

function kutListeHtml(): string {
  const q = normal(kutAra);
  const html = KUT_GRUPLAR.filter((g) => kutKategori === 'Tümü' || kutKategori === g.ad)
    .map((g) => {
      const urunler = KATALOG.filter((k) => g.kategoriler.includes(k.kategori) && (!q || normal(k.ad).includes(q)));
      if (!urunler.length) return '';
      return `<section class="kut-grup"><h3>${kac(g.ad)}</h3><div class="kut-kartlar">${urunler
        .map(
          (k) => `<button class="kut-kart" data-katalog="${kac(k.ad)}">
            <span class="kut-gorsel">${k.gorsel ? `<img src="./urunler/${k.gorsel}.png" alt="" loading="lazy">` : `<span>${k.simge}</span>`}</span>
            <span class="kut-ad">${kac(k.ad)}</span>
            <span class="kut-alt">${kac(k.tur)} · ${omurMetni(k.omur)}</span>
            <span class="kut-birim">${k.birim}</span>
          </button>`,
        )
        .join('')}</div></section>`;
    })
    .join('');
  return (
    html ||
    `<div class="bos"><p>"${kac(kutAra)}" kütüphanede yok.</p><button class="dugme ana" data-eylem="ekle-ara">"${kac(kutAra)}" ekle</button></div>`
  );
}

function dolapHtml(): string {
  const hepsi = aktifler();
  if (hepsi.length === 0) {
    return `<div class="bos kart-bos"><div class="simge">🫙</div><h2>Dolabın boş</h2>
      <p>Sağ alttaki <b>+</b> ile ilk ürününü ekle. Barkodu okutabilir, son kullanma tarihini kameraya gösterebilirsin.</p></div>`;
  }
  const say = (g: Grup) => hepsi.filter((r) => grup(r.data.skt) === g).length;
  const yerSayisi = (y: string) => hepsi.filter((r) => r.data.yer === y).length;
  const yerler = ['Tümü', ...veri.settings.data.yerler];
  for (const r of hepsi) if (!yerler.includes(r.data.yer)) yerler.push(r.data.yer);
  return `
    <section class="ozet-kart">
      <div class="ozet-ust"><span>Bugün dolabında</span><b>${hepsi.length} ürün</b></div>
      <div class="ozet">
        ${(['gecti', 'yaklasan', 'diger'] as Grup[])
          .map(
            (g) => `<button class="stat g-${g} ${grupFiltre === g ? 'secili' : ''}" data-grup="${g}">
              <b>${say(g)}</b><span>${GRUP_BILGI[g].kisa}</span></button>`,
          )
          .join('')}
      </div>
    </section>
    <div class="gorunum" role="tablist">
      <button class="${gorunum === 'liste' ? 'secili' : ''}" data-gorunum="liste">☰ Liste</button>
      <button class="${gorunum === 'raf' ? 'secili' : ''}" data-gorunum="raf">🗄️ Sanal dolap</button>
    </div>
    <div class="ara">${IKON.ara}<input type="search" placeholder="Ürün ara" value="${kac(arama)}" data-ara></div>
    <div class="yerler">${yerler
      .map(
        (y) =>
          `<button class="cip ${yerFiltre === y ? 'secili' : ''}" data-yer="${kac(y)}">${kac(y)}<small>${y === 'Tümü' ? hepsi.length : yerSayisi(y)}</small></button>`,
      )
      .join('')}</div>
    <div class="liste">${listeHtml()}</div>`;
}

function filtreli(): Kayit[] {
  const q = arama.toLocaleLowerCase('tr').trim();
  return aktifler()
    .filter((r) => yerFiltre === 'Tümü' || r.data.yer === yerFiltre)
    .filter(
      (r) =>
        !q ||
        [r.data.ad, r.data.kategori, r.data.not, r.data.yer].some((x) => (x || '').toLocaleLowerCase('tr').includes(q)),
    )
    .sort(sirala);
}

function listeHtml(): string {
  if (gorunum === 'raf') return rafHtml();
  const liste = filtreli();
  const gruplar = (['gecti', 'yaklasan', 'diger'] as Grup[]).filter((g) => !grupFiltre || grupFiltre === g);
  const html = gruplar
    .map((g) => {
      const urunler = liste.filter((r) => grup(r.data.skt) === g);
      if (!urunler.length) return '';
      return `<section class="grup g-${g}">
        <h2 class="grup-baslik"><span>${GRUP_BILGI[g].simge}</span>${GRUP_BILGI[g].baslik}<small>${urunler.length}</small></h2>
        <div class="kartlar">${urunler.map(urunHtml).join('')}</div>
      </section>`;
    })
    .join('');
  return html || '<div class="bos"><p>Bu filtreye uyan ürün yok.</p></div>';
}

const UNLEM = '<span class="unlem" title="Tarihi geçti">!</span>';

function durumYazi(skt: string | undefined): string {
  const g = grup(skt);
  return `${g === 'gecti' ? '⚠ ' : g === 'yaklasan' ? '⏳ ' : ''}${kalanMetin(skt)}`;
}

function urunHtml(r: Kayit): string {
  const u = r.data;
  const g = grup(u.skt);
  const alt = [u.yer, u.miktar].filter(Boolean).map(kac).join(' · ');
  return `<button class="urun g-${g}" data-urun="${r.id}">
    <span class="urun-simge" aria-hidden="true">${gorselHtml(u.ad, u.kategori)}${g === 'gecti' ? UNLEM : ''}</span>
    <span class="bilgi"><span class="ad">${kac(u.ad)}</span><span class="alt">${kac(u.kategori)}${alt ? ' · ' + alt : ''}</span></span>
    <span class="kalan"><b>${kac(durumYazi(u.skt))}</b>${u.skt ? `<small>${tarihGoster(u.skt)}</small>` : ''}</span>
  </button>`;
}

/** Sanal dolap: ürünler kategorilere göre raflarda. */
function rafHtml(): string {
  const liste = filtreli().filter((r) => !grupFiltre || grup(r.data.skt) === grupFiltre);
  if (!liste.length) return '<div class="bos"><p>Bu filtreye uyan ürün yok.</p></div>';
  const sira = [...KATEGORILER, ...veri.settings.data.kategoriler] as string[];
  const kategoriler = [...new Set(liste.map((r) => r.data.kategori))].sort(
    (a, b) => (sira.indexOf(a) + 1 || 999) - (sira.indexOf(b) + 1 || 999),
  );
  return `<div class="dolap"><div class="dolap-ust"><b>Sanal dolabım</b><span><i></i></span></div><div class="dolap-ic">${kategoriler
    .map(
      (k) => `<section class="raf">
        <h3><span>${kategoriSimge(k)}</span>${kac(k)}<small>${liste.filter((r) => r.data.kategori === k).length}</small></h3>
        <div class="raf-urunler">${liste
          .filter((r) => r.data.kategori === k)
          .map((r) => {
            const g = grup(r.data.skt);
            return `<button class="kutu g-${g}" data-urun="${r.id}">
              <span class="buyuk" aria-hidden="true">${gorselHtml(r.data.ad, k)}${g === 'gecti' ? UNLEM : ''}</span>
              <span class="ad">${kac(r.data.ad)}</span>
              ${r.data.miktar ? `<span class="mik">${kac(r.data.miktar)}</span>` : ''}
              <span class="rozet">${kac(durumYazi(r.data.skt))}</span>
            </button>`;
          })
          .join('')}</div>
      </section>`,
    )
    .join('')}</div></div>`;
}

function tarifKartHtml(o: Oneri): string {
  return `<div class="tarif"><div class="tarif-ust">
    <span class="tarif-simge" aria-hidden="true">${tarifSimge(o.tarif.ad)}</span><div class="tarif-govde">
    <h3>${kac(o.tarif.ad)}<small>⏱ ${kac(o.tarif.sure)}</small></h3>
    ${o.tarif.kategori ? `<div class="tarif-kat">${kac(o.tarif.kategori)}</div>` : ''}
    <div class="etiketler">
      ${o.eslesen
        .map(
          (e) =>
            `<span class="etiket ${e.kalan !== undefined && e.kalan <= 7 ? 'acil' : ''}">${kac(e.urun)}${
              e.kalan !== undefined && e.kalan <= 7 ? ` · ${e.kalan === 0 ? 'bugün' : e.kalan + ' gün'}` : ''
            }</span>`,
        )
        .join('')}
      ${o.eksik.map((m) => `<span class="etiket eksik">${kac(m)}</span>`).join('')}
    </div>
    </div></div>
    <details><summary>Nasıl yapılır?</summary><p>${kac(o.tarif.adimlar)}</p></details>
  </div>`;
}

function tumTariflerHtml(): string {
  const liste = tarifAra(veri.records, tarifArama, tarifKat);
  if (!liste.length) return `<div class="bos"><p>"${kac(tarifArama)}" için tarif bulunamadı.</p></div>`;
  return (
    liste.slice(0, tarifSayisi).map(tarifKartHtml).join('') +
    (liste.length > tarifSayisi
      ? `<button class="dugme genis" data-eylem="tarif-daha">Daha fazla göster (${liste.length - tarifSayisi} tarif daha)</button>`
      : '')
  );
}

function tarifHtml(): string {
  const oneriler = tarifOner(veri.records, undefined, 6);
  const acilSayisi = aktifler().filter((r) => grup(r.data.skt) === 'yaklasan').length;
  const oneriHtml = oneriler.length
    ? oneriler.map(tarifKartHtml).join('')
    : `<p class="aciklama">${
        acilSayisi
          ? 'Bitmek üzere olan ürünlerin tariflerdeki malzemelerle eşleşmedi. Ürün adlarını sade yazmak (ör. "domates", "yoğurt") eşleşmeyi kolaylaştırır.'
          : 'Son kullanma tarihine 7 gün ya da daha az kalan ürün olduğunda, onları değerlendirebileceğin tarifler burada çıkar.'
      }</p>`;
  return `<h2 class="baslik">Ne pişirsem?</h2>
    <div class="aciklama-kart"><p>${TUM_TARIFLER.length} tarif, Türk mutfağı ağırlıklı. Evindeki malzemeler renkli gösterilir.</p>
      <div class="lejant"><span class="etiket acil">Acil (yaklaşan)</span><span class="etiket">Evde var</span><span class="etiket eksik">Eksik</span></div></div>
    <h3 class="bolum-baslik">⏳ Bitmek üzere olanlarla</h3>
    ${oneriHtml}
    <h3 class="bolum-baslik">📖 Tüm tarifler ${proMu() ? '' : '<span class="pro-rozet">PRO</span>'}</h3>
    ${
      !proMu()
        ? `<div class="pro-kilit"><div class="pro-kilit-simge">🔒</div><div><b>${TUM_TARIFLER.length} tarifin tamamı Pro'da</b>
            <p>Çorbalardan tatlılara Türk mutfağı ağırlıklı tüm tarifler, aramayla ve evindeki malzemelere göre sıralı.</p>
            <button class="dugme ana" data-eylem="pro-goster">Pro'yu incele</button></div></div>`
        : `
    <div class="ara">${IKON.ara}<input type="search" placeholder="Tarif ya da malzeme ara (ör. karnıyarık, ıspanak)" value="${kac(tarifArama)}" data-tarif-ara></div>
    <div class="yerler">${['Tümü', ...TARIF_KATEGORILERI]
      .map((k) => `<button class="cip ${tarifKat === k ? 'secili' : ''}" data-tarif-kat="${kac(k)}">${kac(k)}</button>`)
      .join('')}</div>
    <p class="ipucu" style="margin:0 2px 10px">Evde malzemesi en çok olan tarifler önce.</p>
    <div class="tum-tarifler">${tumTariflerHtml()}</div>`
    }`;
}

function ayarlarHtml(): string {
  const a = syncAyarOku();
  const durumYazi = !a
    ? 'Paylaşım kapalı'
    : syncDurum === 'esit'
      ? '✓ Eşit'
      : syncDurum === 'hata'
        ? `⚠ ${syncMesaj}`
        : '⏳ Bekliyor';
  const son = a?.sonEsitleme ? new Date(a.sonEsitleme).toLocaleString('tr-TR') : '—';
  const p = syncParcalari();
  return `
    <h2 class="baslik">Ayarlar</h2>
    ${hesapBolumuHtml()}
    <div class="bolum">
      <h3>Tema</h3>
      <div class="temalar">${TEMALAR.map(
        (t) => `<button class="tema-sec ${temaOku() === t.id ? 'secili' : ''}" data-tema-sec="${t.id}">
          <span class="tema-ornek" style="background:${t.zemin};--o-ana:${t.ana}"></span>${t.ad}</button>`,
      ).join('')}</div>
    </div>
    <div class="bolum">
      <h3>Evdekilerle paylaş</h3>
      <p class="aciklama" style="margin:0">Aynı listeyi evdeki herkes kendi telefonunda görür. Liste senin GitHub hesabındaki gizli bir Gist'te durur.</p>
      <ol>
        <li><a href="https://gist.github.com/" target="_blank" rel="noopener">gist.github.com</a> adresinde <b>Create secret gist</b> ile gizli bir Gist aç. Dosya adı <b>Kilerim_sync.json</b>, içerik <b>{}</b>.</li>
        <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Yeni token</a> oluştur: yalnızca <b>Gists: Read and write</b> izni.</li>
        <li>Gist adresini ya da ID'sini ve token'ı aşağıya gir. Evdeki diğer telefonlara da aynı ikisini gir.</li>
      </ol>
      <label class="alan">1. Gist ID ya da adresi ${p.gistId ? '<span class="kayitli">✓ kayıtlı</span>' : ''}</label>
      <div class="kaydet-satir">
        <input class="girdi" data-gist placeholder="ör. 4f1c9a…" value="${kac(p.gistId)}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="dugme" data-eylem="yapistir-gist" aria-label="Panodan yapıştır">📋</button>
        <button class="dugme ana" data-eylem="gist-kaydet">Kaydet</button>
      </div>
      <label class="alan">2. Token ${p.token ? `<span class="kayitli">✓ kayıtlı: ${tokenMaske(p.token)}</span>` : ''}</label>
      <div class="kaydet-satir">
        <input class="girdi" data-token type="password" placeholder="${p.token ? 'Değiştirmek için yeni token' : 'github_pat_…'}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="dugme" data-eylem="yapistir-token" aria-label="Panodan yapıştır">📋</button>
        <button class="dugme ana" data-eylem="token-kaydet">Kaydet</button>
      </div>
      <p class="ipucu">Önce Gist adresini kopyala, 📋 ile yapıştırıp kaydet; sonra token için aynısını yap. İkisi de kayıtlı olunca eşitleme başlar.</p>
      <div class="satir" style="margin-top:8px">
        <button class="dugme" data-eylem="sync-test" ${a ? '' : 'disabled'}>Bağlantıyı test et</button>
        <button class="dugme" data-eylem="sync-simdi" ${a ? '' : 'disabled'}>Şimdi eşitle</button>
        ${a ? '<button class="dugme tehlike" data-eylem="sync-kapat">Paylaşımı kapat</button>' : ''}
      </div>
      <div class="durum-metin">Durum: <b>${kac(durumYazi)}</b> · Son eşitleme: ${kac(son)}</div>
      <p class="ipucu">Token yalnızca bu cihazda saklanır. Ortak kullanılan bir bilgisayarda girme.</p>
    </div>
    <div class="bolum">
      <h3>Dolap yerleri</h3>
      ${veri.settings.data.yerler
        .map((y, i) => `<div class="yer-satir"><span>${kac(y)}</span><button data-yer-sil="${i}">Kaldır</button></div>`)
        .join('')}
      <div class="satir" style="margin-top:10px"><input class="girdi" style="flex:1" data-yeni-yer placeholder="Yeni yer (ör. Balkon)"><button class="dugme" data-eylem="yer-ekle">Ekle</button></div>
    </div>
    ${
      veri.settings.data.kategoriler.length
        ? `<div class="bolum"><h3>Kendi kategorilerin</h3>${veri.settings.data.kategoriler
            .map((k, i) => `<div class="yer-satir"><span>${kategoriSimge(k)} ${kac(k)}</span><button data-kat-sil="${i}">Kaldır</button></div>`)
            .join('')}<p class="ipucu">Yeni kategoriyi ürün eklerken "Kendin yaz" ile ekleyebilirsin.</p></div>`
        : ''
    }
    <div class="bolum">
      <h3>Yedek</h3>
      <p class="aciklama" style="margin:0 0 10px">Listeyi dosya olarak kaydet ya da yedekten geri yükle.</p>
      ${
        p.gistId || p.token
          ? `<label class="onay"><input type="checkbox" data-yedek-paylasim checked> Paylaşım bilgileri (Gist ve token) de yedeğe girsin</label>
             <p class="ipucu" style="margin-top:0">Bu yedek dosyasıyla listene erişilebilir; dosyayı kimseyle paylaşma.</p>`
          : ''
      }
      <div class="satir">
        <button class="dugme" data-eylem="disa-aktar">Yedeği indir</button>
        <label class="dugme">Yedekten yükle<input type="file" accept="application/json,.json" data-ice-aktar hidden></label>
      </div>
    </div>
    <div class="bolum">
      <h3>Hakkında</h3>
      <p class="aciklama" style="margin:0">Kilerim v${SURUM}. Hesap isteğe bağlı; reklam ve takip yok. Kamera görüntüleri cihazdan çıkmaz. Barkoddan ürün adı için yalnızca barkod numarası Open Food Facts'e sorulur.
      <a href="https://celal84.github.io/Kilerim/gizlilik.html" target="_blank" rel="noopener">Gizlilik</a></p>
    </div>`;
}

// ---------- Olaylar ----------
function baglaOlaylar() {
  app.querySelectorAll<HTMLButtonElement>('[data-sekme]').forEach(
    (b) => (b.onclick = () => ((sekme = b.dataset.sekme as typeof sekme), window.scrollTo(0, 0), ciz())),
  );
  const kutAraGirdi = app.querySelector<HTMLInputElement>('[data-kut-ara]');
  if (kutAraGirdi)
    kutAraGirdi.oninput = () => {
      kutAra = kutAraGirdi.value;
      app.querySelector('.kut-liste')!.innerHTML = kutListeHtml();
      kutKartBagla();
    };
  const tarifAraGirdi = app.querySelector<HTMLInputElement>('[data-tarif-ara]');
  if (tarifAraGirdi)
    tarifAraGirdi.oninput = () => {
      tarifArama = tarifAraGirdi.value;
      tarifSayisi = 30;
      app.querySelector('.tum-tarifler')!.innerHTML = tumTariflerHtml();
      tarifDahaBagla();
    };
  app.querySelectorAll<HTMLButtonElement>('[data-tarif-kat]').forEach(
    (b) => (b.onclick = () => ((tarifKat = b.dataset.tarifKat!), (tarifSayisi = 30), ciz())),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-kut-kat]').forEach(
    (b) => (b.onclick = () => ((kutKategori = b.dataset.kutKat!), ciz())),
  );
  kutKartBagla();
  app.querySelectorAll<HTMLButtonElement>('[data-gorunum]').forEach(
    (b) =>
      (b.onclick = () => {
        gorunum = b.dataset.gorunum as typeof gorunum;
        localStorage.setItem('kilerim.gorunum', gorunum);
        ciz();
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-tema-sec]').forEach(
    (b) =>
      (b.onclick = () => {
        temaYaz(b.dataset.temaSec as Tema);
        ciz();
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-yer]').forEach(
    (b) => (b.onclick = () => ((yerFiltre = b.dataset.yer!), ciz())),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-grup]').forEach(
    (b) =>
      (b.onclick = () => {
        const g = b.dataset.grup as Grup;
        grupFiltre = grupFiltre === g ? null : g;
        ciz();
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-urun]').forEach(
    (b) => (b.onclick = () => formAc(veri.records.find((r) => r.id === b.dataset.urun) ?? null)),
  );
  const ara = app.querySelector<HTMLInputElement>('[data-ara]');
  if (ara)
    ara.oninput = () => {
      arama = ara.value;
      app.querySelector('.liste')!.innerHTML = listeHtml();
      app.querySelectorAll<HTMLButtonElement>('[data-urun]').forEach(
        (b) => (b.onclick = () => formAc(veri.records.find((r) => r.id === b.dataset.urun) ?? null)),
      );
    };
  app.querySelectorAll<HTMLButtonElement>('[data-yer-sil]').forEach(
    (b) =>
      (b.onclick = () => {
        const i = Number(b.dataset.yerSil);
        const y = veri.settings.data.yerler[i];
        if (veri.settings.data.yerler.length <= 1) return toast('En az bir yer kalmalı');
        const kullanan = aktifler().filter((r) => r.data.yer === y).length;
        if (kullanan && !confirm(`"${y}" yerinde ${kullanan} ürün var. Ürünler silinmez, yalnızca yer listeden kalkar. Devam edilsin mi?`)) return;
        veri.settings.data.yerler.splice(i, 1);
        veri.settings.updatedAt = simdi();
        if (yerFiltre === y) yerFiltre = 'Tümü';
        degisti();
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-kat-sil]').forEach(
    (b) =>
      (b.onclick = () => {
        veri.settings.data.kategoriler.splice(Number(b.dataset.katSil), 1);
        veri.settings.updatedAt = simdi();
        degisti();
      }),
  );
  const ice = app.querySelector<HTMLInputElement>('[data-ice-aktar]');
  if (ice) ice.onchange = () => ice.files?.[0] && yedekYukle(ice.files[0]);

  app.querySelectorAll<HTMLButtonElement>('[data-cihaz-cikar]').forEach(
    (b) =>
      (b.onclick = async () => {
        if (!confirm(`${b.dataset.ad} bu hesaptan çıkarılsın mı?`)) return;
        try {
          await cihazCikar(b.dataset.cihazCikar!);
          toast('Cihaz çıkarıldı');
          ciz();
        } catch (e) {
          toast((e as Error).message);
        }
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-eylem]').forEach((b) => (b.onclick = () => eylem(b.dataset.eylem!)));
}

function tarifDahaBagla() {
  const b = app.querySelector<HTMLButtonElement>('[data-eylem="tarif-daha"]');
  if (b)
    b.onclick = () => {
      tarifSayisi += 30;
      app.querySelector('.tum-tarifler')!.innerHTML = tumTariflerHtml();
      tarifDahaBagla();
    };
}

function kutKartBagla() {
  app.querySelectorAll<HTMLButtonElement>('[data-katalog]').forEach(
    (b) => (b.onclick = () => formAc(null, KATALOG.find((k) => k.ad === b.dataset.katalog))),
  );
  const ekleAra = app.querySelector<HTMLButtonElement>('[data-eylem="ekle-ara"]');
  if (ekleAra) ekleAra.onclick = () => formAc(null, undefined, kutAra.trim());
}

async function eylem(ad: string) {
  switch (ad) {
    case 'ekle':
      return formAc(null);
    case 'pro-goster':
      return proEkrani('genel');
    case 'geri-yukle':
      try {
        const l = await geriYukle();
        if (hesap()) await satinAlimlariBagla();
        toast(l.length ? 'Satın alımların geri yüklendi' : 'Geri yüklenecek satın alma bulunamadı');
      } catch (e) {
        toast((e as Error).message);
      }
      return ciz();
    case 'giris':
      return girisEkrani();
    case 'kayit':
      return kayitEkrani();
    case 'cikis':
      if (!confirm('Bu cihazda hesaptan çıkılsın mı? Liste bu telefonda kalır.')) return;
      await cikisYap();
      syncDurum = syncAyarOku() ? 'bekliyor' : 'kapali';
      toast('Çıkış yapıldı');
      return ciz();
    case 'sifre-degistir':
      return sifreEkrani();
    case 'hesap-sil':
      return hesapSilEkrani();
    case 'tarif-daha':
      tarifSayisi += 30;
      app.querySelector('.tum-tarifler')!.innerHTML = tumTariflerHtml();
      return tarifDahaBagla();
    case 'guncelle':
      if (yeniSurum) return guncelle(yeniSurum);
      toast('Kontrol ediliyor…', undefined, 1500);
      yeniSurum = await yeniSurumVarMi();
      if (yeniSurum) return ciz();
      return toast(`En güncel sürümü kullanıyorsun (v${SURUM})`);
    case 'yer-ekle': {
      const g = app.querySelector<HTMLInputElement>('[data-yeni-yer]')!;
      const y = g.value.trim();
      if (!y) return;
      if (veri.settings.data.yerler.includes(y)) return toast('Bu yer zaten var');
      veri.settings.data.yerler.push(y);
      veri.settings.updatedAt = simdi();
      return degisti();
    }
    case 'yapistir-gist':
    case 'yapistir-token': {
      try {
        const metin = (await navigator.clipboard.readText()).trim();
        app.querySelector<HTMLInputElement>(ad === 'yapistir-gist' ? '[data-gist]' : '[data-token]')!.value = metin;
      } catch {
        toast('Panoya erişilemedi; kutuya basılı tutup Yapıştır de');
      }
      return;
    }
    case 'gist-kaydet':
    case 'token-kaydet': {
      const gist = ad === 'gist-kaydet';
      const deger = app.querySelector<HTMLInputElement>(gist ? '[data-gist]' : '[data-token]')!.value.trim();
      if (!deger) return toast(gist ? 'Gist adresini yaz ya da yapıştır' : 'Token yaz ya da yapıştır');
      if (gist) {
        const onceki = syncParcalari().gistId;
        gistIdKaydet(deger);
        if (onceki !== gistIdTemizle(deger)) localStorage.removeItem('kilerim.sonEsitleme');
      } else tokenKaydet(deger);
      const tamam = !!syncAyarOku();
      toast(gist ? (tamam ? 'Gist kaydedildi' : 'Gist kaydedildi. Şimdi token\'ı kaydet') : tamam ? 'Token kaydedildi' : 'Token kaydedildi. Şimdi Gist adresini kaydet');
      if (tamam) syncDurum = 'bekliyor';
      ciz();
      if (tamam) simdiEsitle(true);
      return;
    }
    case 'sync-test': {
      const a = syncAyarOku();
      if (!a) return toast('Önce Gist ve token\'ı kaydet');
      try {
        toast(await baglantiTest(a));
      } catch (e) {
        toast(e instanceof SyncHatasi ? e.message : 'Bağlantı kurulamadı');
      }
      return;
    }
    case 'sync-simdi':
      return simdiEsitle(true);
    case 'sync-kapat':
      if (!confirm('Bu cihazda paylaşım kapatılsın mı? Liste bu telefonda kalır.')) return;
      syncAyarYaz(null);
      syncDurum = 'kapali';
      return ciz();
    case 'disa-aktar': {
      const p = syncParcalari();
      const paylasimDahil = !!(p.gistId || p.token) && !!app.querySelector<HTMLInputElement>('[data-yedek-paylasim]')?.checked;
      const yedek = paylasimDahil ? { ...veri, paylasim: { gistId: p.gistId, token: p.token } } : veri;
      const blob = new Blob([JSON.stringify(yedek, null, 1)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Kilerim_yedek_${bugunStr()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      return;
    }
  }
}

async function yedekYukle(dosya: File) {
  try {
    const j = JSON.parse(await dosya.text());
    if (!Array.isArray(j.records)) throw new Error();
    const gelen = duzelt(j);
    if (!confirm(`${gelen.records.filter((r) => !r.deleted).length} ürünlük yedek mevcut listeyle birleştirilsin mi?`)) return;
    veri = birlestir(veri, gelen);
    const pay = j.paylasim as { gistId?: string; token?: string } | undefined;
    if (pay && (pay.gistId || pay.token) && confirm('Yedekte paylaşım bilgileri (Gist ve token) de var. Bu cihaza yüklensin mi?')) {
      if (pay.gistId) gistIdKaydet(pay.gistId);
      if (pay.token) tokenKaydet(pay.token);
      if (syncAyarOku()) syncDurum = 'bekliyor';
    }
    degisti();
    toast('Yedek yüklendi');
  } catch {
    toast('Bu dosya Kilerim yedeği değil');
  }
}

// ---------- Açılış ekranı (web; iPhone uygulamasında yerel açılış ekranı var) ----------
function acilisGoster() {
  if (yerelMi() || sessionStorage.getItem('kilerim.acilis')) return;
  sessionStorage.setItem('kilerim.acilis', '1');
  const a = document.createElement('div');
  a.className = 'acilis';
  a.innerHTML = '<img src="./acilis.jpg" alt=""><h1>Kilerim</h1>';
  document.body.appendChild(a);
  setTimeout(() => {
    a.classList.add('bitti');
    setTimeout(() => a.remove(), 500);
  }, 1100);
}

// ---------- Ürün formu ----------
function formAc(kayit: Kayit | null, katalog?: KatalogUrun, adOn?: string) {
  if (!kayit && urunSiniriDoldu()) return proEkrani('urun');
  const u: Urun = kayit
    ? { ...kayit.data }
    : katalog
      ? {
          ad: katalog.ad,
          kategori: katalog.kategori,
          yer: katalog.yer,
          skt: gunEkle(bugunStr(), katalog.omur),
          miktar: `${katalog.birim === 'g' ? 100 : katalog.birim === 'ml' ? 200 : 1} ${katalog.birim}`,
          eklenme: simdi(),
        }
      : { ad: adOn ?? '', kategori: 'Diğer', yer: yerFiltre !== 'Tümü' ? yerFiltre : veri.settings.data.yerler[0], eklenme: simdi() };
  const m = miktarCoz(u.miktar);
  let birimElle = !!(kayit && m.birim);
  const baslangicBirim = m.birim ?? birimOner(u.ad, u.kategori);
  const yerler = veri.settings.data.yerler.includes(u.yer) ? veri.settings.data.yerler : [...veri.settings.data.yerler, u.yer];
  const tumKategoriler = [...KATEGORILER, ...veri.settings.data.kategoriler.filter((k) => !(KATEGORILER as readonly string[]).includes(k))];
  if (!tumKategoriler.includes(u.kategori)) tumKategoriler.push(u.kategori);
  const perde = document.createElement('div');
  perde.className = 'perde';
  perde.innerHTML = `<div class="sayfa" role="dialog" aria-modal="true">
    <div class="tutamak"></div>
    <div class="sayfa-ust"><h2>${kayit ? 'Ürünü düzenle' : 'Ürün ekle'}</h2><button class="kapat" data-f="kapat" aria-label="Kapat">✕</button></div>
    <label class="alan">Ürün adı</label>
    <div class="ad-satir"><div class="ikonlu" style="flex:1"><span class="on-simge ad-simge" data-f="ad-simge"></span><input class="girdi" data-f="ad" value="${kac(u.ad)}" placeholder="ör. Pul biber, Domates, Yoğurt" enterkeyhint="done" list="kilerim-katalog" autocomplete="off"></div>
      <datalist id="kilerim-katalog">${KATALOG.map((k) => `<option value="${kac(k.ad)}"></option>`).join('')}</datalist>
      <button class="simge-dugme" data-f="barkod" aria-label="Barkod okut">${IKON.barkod}</button></div>
    <div class="ipucu" data-f="barkod-bilgi">${u.barkod ? `Barkod: ${kac(u.barkod)}` : ''}</div>
    <div class="iki">
      <div><label class="alan">Kategori</label>${secimHtml('kategori', tumKategoriler, u.kategori, 'ör. Kahvaltılık', kategoriSimge)}</div>
      <div><label class="alan">Yeri</label>${secimHtml('yer', yerler, u.yer, 'ör. Balkon dolabı', yerSimge)}</div>
    </div>
    <label class="alan">Son kullanma tarihi</label>
    <div class="ad-satir"><div class="ikonlu" style="flex:1"><span class="on-simge">${IKON.takvim}</span><input class="girdi" type="date" data-f="skt" value="${kac(u.skt ?? '')}"></div>
      <button class="simge-dugme" data-f="tarih-oku" aria-label="Tarihi kameradan oku">${IKON.kamera}</button></div>
    <div class="hizli">
      <button data-gun="3">+3 gün</button><button data-gun="7">+1 hafta</button><button data-gun="30">+1 ay</button><button data-gun="180">+6 ay</button>
      <button data-f="tahmini">Tahmini</button><button data-f="tarihsiz">Tarih yok</button>
    </div>
    <div class="ipucu" data-f="tahmin-bilgi"></div>
    <div class="iki">
      <div><label class="alan">Miktar</label><div class="miktar-satir">
        <input class="girdi" data-f="miktar" value="${kac(m.sayi)}" placeholder="1" inputmode="decimal">
        <select class="girdi" data-f="birim" aria-label="Birim">${BIRIMLER.map((b) => `<option ${b === baslangicBirim ? 'selected' : ''}>${b}</option>`).join('')}</select>
      </div></div>
      <div><label class="alan">Not</label><input class="girdi" data-f="not" value="${kac(u.not ?? '')}" placeholder="İsteğe bağlı"></div>
    </div>
    <div class="form-alt">
      ${kayit ? '<button class="dugme tehlike" data-f="sil">Sil</button><button class="dugme" data-f="bitti">Kullandım</button>' : ''}
      <button class="dugme ana" data-f="kaydet">Kaydet</button>
    </div>
  </div>`;
  document.body.appendChild(perde);
  const $ = <T extends HTMLElement>(f: string) => perde.querySelector<T>(`[data-f="${f}"]`)!;
  const kapat = () => perde.remove();
  perde.onclick = (e) => {
    if (e.target === perde) kapat();
  };
  $('kapat').onclick = kapat;
  if (!kayit) setTimeout(() => $<HTMLInputElement>('ad').focus(), 250);

  const secimler = { kategori: secimBagla(perde, 'kategori', () => tahminGoster()), yer: secimBagla(perde, 'yer') };
  const omurBul = () => {
    const kat = katalogBul($<HTMLInputElement>('ad').value);
    const k = secimler.kategori.deger() || 'Diğer';
    return kat ? { gun: kat.omur, ad: kat.ad } : { gun: TAHMINI_OMUR[k] ?? 30, ad: `${k} kategorisi` };
  };
  const tahminGoster = () => {
    const o = omurBul();
    $('tahmin-bilgi').innerHTML = `<span class="bilgi-i">${IKON.bilgi}</span>"Tahmini": paketinde tarih yazmayan ürünler için ${kac(o.ad)} → yaklaşık ${o.gun} gün.`;
    const ad = $<HTMLInputElement>('ad').value;
    $('ad-simge').innerHTML = gorselHtml(ad, secimler.kategori.deger() || 'Diğer');
    if (!birimElle) $<HTMLSelectElement>('birim').value = birimOner(ad, secimler.kategori.deger() || 'Diğer');
  };
  tahminGoster();
  $<HTMLSelectElement>('birim').onchange = () => (birimElle = true);
  // Kütüphanedeki bir ürün yazılınca kategori, yer ve birim kendiliğinden gelsin (yeni üründe)
  $<HTMLInputElement>('ad').oninput = () => {
    const kat = katalogBul($<HTMLInputElement>('ad').value);
    if (kat && !kayit) {
      secimler.kategori.ayarla(kat.kategori);
      secimler.yer.ayarla(kat.yer);
    }
    tahminGoster();
  };

  perde.querySelectorAll<HTMLButtonElement>('[data-gun]').forEach(
    (b) => (b.onclick = () => ($<HTMLInputElement>('skt').value = gunEkle(bugunStr(), Number(b.dataset.gun)))),
  );
  $('tahmini').onclick = () => {
    $<HTMLInputElement>('skt').value = gunEkle(bugunStr(), omurBul().gun);
  };
  $('tarihsiz').onclick = () => ($<HTMLInputElement>('skt').value = '');

  $('barkod').onclick = () =>
    !proMu() ? proEkrani('kamera') : kameraEkrani('barkod', async (kod) => {
      u.barkod = kod;
      $('barkod-bilgi').textContent = `Barkod: ${kod} · ürün aranıyor…`;
      const bilinen = veri.settings.data.barkodlar[kod];
      const bilgi = bilinen ?? (await barkodUrun(kod));
      if (bilgi) {
        if (!$<HTMLInputElement>('ad').value.trim()) $<HTMLInputElement>('ad').value = bilgi.ad;
        if (bilgi.kategori) secimler.kategori.ayarla(bilgi.kategori);
        tahminGoster();
        $('barkod-bilgi').textContent = `Barkod: ${kod} · ${bilgi.ad}`;
      } else {
        $('barkod-bilgi').textContent = `Barkod: ${kod} · ürün bulunamadı, adını yaz (bir sonraki sefere hatırlanır)`;
        $<HTMLInputElement>('ad').focus();
      }
    });
  $('tarih-oku').onclick = () => (!proMu() ? proEkrani('kamera') : kameraEkrani('tarih', (iso) => ($<HTMLInputElement>('skt').value = iso)));

  const formdan = (): Urun | null => {
    const ad = $<HTMLInputElement>('ad').value.trim();
    if (!ad) {
      toast('Ürün adını yaz');
      $<HTMLInputElement>('ad').focus();
      return null;
    }
    const kategori = secimler.kategori.deger();
    const yer = secimler.yer.deger();
    if (!kategori || !yer) {
      toast(!kategori ? 'Kategoriyi yaz' : 'Yeri yaz');
      return null;
    }
    // Elle yazılan yeni kategori ve yer bir sonraki sefere listede çıksın
    const ayar = veri.settings.data;
    if (!(KATEGORILER as readonly string[]).includes(kategori) && !ayar.kategoriler.includes(kategori)) {
      ayar.kategoriler.push(kategori);
      veri.settings.updatedAt = simdi();
    }
    if (!ayar.yerler.includes(yer)) {
      ayar.yerler.push(yer);
      veri.settings.updatedAt = simdi();
    }
    return {
      ...u,
      ad,
      kategori,
      yer,
      skt: $<HTMLInputElement>('skt').value || undefined,
      miktar: $<HTMLInputElement>('miktar').value.trim()
        ? `${$<HTMLInputElement>('miktar').value.trim()} ${$<HTMLSelectElement>('birim').value}`
        : undefined,
      not: $<HTMLInputElement>('not').value.trim() || undefined,
    };
  };
  $('kaydet').onclick = () => {
    const yeni = formdan();
    if (!yeni) return;
    urunKaydet(kayit?.id ?? null, yeni);
    kapat();
    toast(kayit ? 'Kaydedildi' : `${yeni.ad} eklendi`);
  };
  if (kayit) {
    $('sil').onclick = () => (kapat(), urunSil(kayit.id, `${kayit.data.ad} silindi`));
    $('bitti').onclick = () => (kapat(), urunSil(kayit.id, `${kayit.data.ad} kullanıldı olarak işaretlendi`));
  }
}

// Liste + "Kendin yaz" seçimi (kategori ve yer için)
const ELLE = '__elle__';

function secimHtml(ad: string, secenekler: string[], secili: string, ornek: string, simge: (x: string) => string): string {
  return `<div class="secim" data-secim="${ad}">
    <select class="girdi">${secenekler
      .map((x) => `<option value="${kac(x)}" ${x === secili ? 'selected' : ''}>${simge(x)} ${kac(x)}</option>`)
      .join('')}<option value="${ELLE}">✎ Kendin yaz…</option></select>
    <div class="elle gizli"><input class="girdi" placeholder="${kac(ornek)}" maxlength="40"><button type="button" class="listeye">Listeden seç</button></div>
  </div>`;
}

function secimBagla(kok: HTMLElement, ad: string, degisince?: () => void) {
  const kutu = kok.querySelector<HTMLElement>(`[data-secim="${ad}"]`)!;
  const sec = kutu.querySelector('select')!;
  const elle = kutu.querySelector<HTMLElement>('.elle')!;
  const girdi = elle.querySelector('input')!;
  let onceki = sec.value;
  const elleMi = () => !elle.classList.contains('gizli');
  sec.onchange = () => {
    if (sec.value === ELLE) {
      sec.classList.add('gizli');
      elle.classList.remove('gizli');
      girdi.value = '';
      girdi.focus();
    } else onceki = sec.value;
    degisince?.();
  };
  girdi.oninput = () => degisince?.();
  elle.querySelector<HTMLButtonElement>('.listeye')!.onclick = () => {
    elle.classList.add('gizli');
    sec.classList.remove('gizli');
    sec.value = onceki;
    degisince?.();
  };
  return {
    deger: () => (elleMi() ? girdi.value.trim().replace(/\s+/g, ' ') : sec.value),
    ayarla: (v: string) => {
      if (![...sec.options].some((o) => o.value === v)) {
        const o = new Option(v, v);
        sec.insertBefore(o, sec.lastElementChild);
      }
      sec.value = onceki = v;
      elle.classList.add('gizli');
      sec.classList.remove('gizli');
    },
  };
}

// ---------- Hesap ve Pro ----------
function durumRozeti(h: Hesap | null): string {
  if (!h) return '<span class="durum-rozet ucretsiz">Ücretsiz</span>';
  if (h.durum === 'pro') return `<span class="durum-rozet pro">Pro${h.bitis ? ` · ${new Date(h.bitis).toLocaleDateString('tr-TR')} tarihine kadar` : ' · süresiz'}</span>`;
  if (h.durum === 'deneme') return `<span class="durum-rozet deneme">Pro deneme · ${h.kalanGun ?? 0} gün kaldı</span>`;
  return '<span class="durum-rozet ucretsiz">Ücretsiz</span>';
}

function hesapBolumuHtml(): string {
  const h = hesap();
  const md = magazaDurumu();
  const cihazPro = md.pro
    ? '<p class="ipucu">✓ Bu cihazda Kilerim Pro satın alınmış.</p>'
    : md.denemeBitis && Date.parse(md.denemeBitis) > Date.now()
      ? `<p class="ipucu">🎁 Pro deneme ${new Date(md.denemeBitis).toLocaleDateString('tr-TR')} tarihine kadar açık.</p>`
      : '';
  if (!sunucuVar())
    return `<div class="bolum"><h3>Hesabım</h3><p class="aciklama" style="margin:0">Hesap ve Pro özellikleri yakında.</p></div>`;
  if (!h)
    return `<div class="bolum hesap-kart">
      <h3>Hesabım ${proMu() ? '<span class="durum-rozet pro">Pro</span>' : durumRozeti(null)}</h3>
      ${cihazPro}
      <p class="aciklama" style="margin:4px 0 12px">${
        proMu()
          ? 'Hesap açarsan Pro\'n ve listen ikinci cihazında da açılır; liste kendiliğinden eşitlenir.'
          : platform() === 'ios'
            ? 'Hesap açarsan listen 2 cihaz arasında kendiliğinden eşitlenir; satın aldığın Pro iki cihazda da açılır.'
            : 'Kayıt ol, <b>30 gün Pro\'yu ücretsiz dene</b>: sınırsız ürün, kamerayla okuma, tüm tarifler. Hesabın 2 cihazda açılır, liste kendiliğinden eşitlenir.'
      }</p>
      <div class="satir"><button class="dugme ana" data-eylem="kayit">Kayıt ol</button><button class="dugme" data-eylem="giris">Giriş yap</button><button class="dugme" data-eylem="pro-goster">Planlar</button></div>
    </div>`;
  const son = sonHesapEsitleme();
  return `<div class="bolum hesap-kart">
    <h3>Hesabım ${durumRozeti(h)}</h3>
    <div class="hesap-ad">👤 ${kac(h.kullaniciAdi)}</div>
    ${cihazPro}
    ${h.durum === 'ucretsiz' ? `<p class="ipucu">${h.denemeKullanildi ? 'Deneme süren bitti.' : ''} Ücretsiz sürümde en fazla ${h.ucretsizUrun} ürün eklenebilir.</p>` : ''}
    <label class="alan">Cihazlar (${h.cihazlar.length}/${h.maksCihaz}) · liste bu cihazlar arasında eşitlenir</label>
    ${h.cihazlar
      .map(
        (c) => `<div class="yer-satir"><span>${c.bu ? '📱' : '💻'} ${kac(c.ad)} ${c.bu ? '<small>(bu cihaz)</small>' : `<small>son: ${new Date(c.sonGorulme).toLocaleDateString('tr-TR')}</small>`}</span>
          ${c.bu ? '' : `<button data-cihaz-cikar="${kac(c.cihazId)}" data-ad="${kac(c.ad)}">Çıkar</button>`}</div>`,
      )
      .join('')}
    <div class="durum-metin">Son eşitleme: ${son ? new Date(son).toLocaleString('tr-TR') : '—'}</div>
    <div class="satir" style="margin-top:10px">
      <button class="dugme" data-eylem="sync-simdi">Şimdi eşitle</button>
      ${h.durum === 'ucretsiz' && !proMu() ? '<button class="dugme ana" data-eylem="pro-goster">Pro\'ya geç</button>' : ''}
      ${satinAlmaVar() ? '<button class="dugme" data-eylem="geri-yukle">Satın alımları geri yükle</button>' : ''}
      <button class="dugme" data-eylem="sifre-degistir">Şifre değiştir</button>
      <button class="dugme" data-eylem="cikis">Çıkış yap</button>
      <button class="dugme tehlike" data-eylem="hesap-sil">Hesabı sil</button>
    </div>
  </div>`;
}

async function hesabiTazele() {
  if (!hesap()) return;
  const onceki = JSON.stringify(hesap());
  try {
    await hesapYenile();
  } catch (e) {
    if (e instanceof HesapHatasi && e.kod === 'oturum') {
      toast('Oturumun kapanmış, tekrar giriş yap');
      ciz();
    }
    return;
  }
  if (JSON.stringify(hesap()) !== onceki) ciz();
}

/** Alttan açılan sayfa: içerik HTML'i, kapanınca kaldırılır. */
function sayfaAc(icerik: string): { perde: HTMLElement; kapat: () => void } {
  const perde = document.createElement('div');
  perde.className = 'perde';
  perde.innerHTML = `<div class="sayfa" role="dialog" aria-modal="true"><div class="tutamak"></div>${icerik}</div>`;
  document.body.appendChild(perde);
  const kapat = () => perde.remove();
  perde.onclick = (e) => {
    if (e.target === perde) kapat();
  };
  perde.querySelectorAll<HTMLElement>('[data-kapat]').forEach((b) => (b.onclick = kapat));
  return { perde, kapat };
}

const PRO_NEDEN: Record<string, string> = {
  urun: `Ücretsiz sürümde en fazla ${UCRETSIZ_URUN_YAZI()} ürün eklenebilir.`,
  kamera: 'Barkod ve son kullanma tarihini kamerayla okuma Pro özelliği.',
  genel: '',
};
function UCRETSIZ_URUN_YAZI() {
  return String(urunSiniri());
}

async function proEkrani(neden: 'urun' | 'kamera' | 'genel') {
  const h = hesap();
  const ios = platform() === 'ios' || import.meta.env.VITE_SAHTE_MAGAZA === '1';
  const md = magazaDurumu();
  const acik = proMu();
  const { perde, kapat } = sayfaAc(`
    <div class="sayfa-ust"><h2>Kilerim Pro</h2><button class="kapat" data-kapat aria-label="Kapat">✕</button></div>
    ${PRO_NEDEN[neden] ? `<p class="pro-neden">🔒 ${kac(neden === 'urun' ? `Ücretsiz sürümde en fazla ${urunSiniri()} ürün eklenebilir.` : PRO_NEDEN[neden])}</p>` : ''}
    <div class="planlar"><p class="aciklama">Planlar yükleniyor…</p></div>
    <div class="pro-dugmeler">${
      acik
        ? `<p class="ipucu">Pro'n açık ${
            md.pro
              ? '<span class="durum-rozet pro">Satın alındı</span>'
              : h && h.durum !== 'ucretsiz'
                ? durumRozeti(h)
                : md.denemeBitis
                  ? `<span class="durum-rozet deneme">Deneme · ${new Date(md.denemeBitis).toLocaleDateString('tr-TR')} tarihine kadar</span>`
                  : ''
          }</p>${!md.pro && satinAlmaVar() ? '<button class="dugme ana genis" data-p="satin-al">Pro\'yu satın al · <span data-fiyat="pro">99,99 ₺</span> (tek seferlik)</button>' : ''}`
        : satinAlmaVar()
          ? `<button class="dugme ana genis" data-p="satin-al">Pro'yu satın al · <span data-fiyat="pro">99,99 ₺</span> (tek seferlik)</button>
             ${
               ios
                 ? md.denemeKullanildi
                   ? ''
                   : `<button class="dugme genis" data-p="deneme">🎁 30 gün ücretsiz dene (<span data-fiyat="deneme">0 ₺</span>)</button>`
                 : !h && sunucuVar()
                   ? '<button class="dugme genis" data-p="kayit">🎁 Kayıt ol, 30 gün ücretsiz dene</button>'
                   : ''
             }
             <div class="pro-alt">
               <button class="baglanti" data-p="geri">Satın alımları geri yükle</button>
               ${ios ? '<button class="baglanti" data-p="kod">Kod kullan</button>' : ''}
               ${sunucuVar() && !h ? '<button class="baglanti" data-p="giris">Hesabım var</button>' : ''}
             </div>
             <p class="ipucu">Ödeme ${ios ? 'Apple kimliğinden' : 'Google Play hesabından'} alınır. Tek seferlik satın alma; abonelik değildir, yenilenmez.${ios ? ' Deneme 30 gün sonra kendiliğinden biter, ücret alınmaz.' : ''}</p>`
          : `<p class="ipucu">Pro, iPhone ve Android uygulamasından satın alınabilir.${sunucuVar() ? ' Satın aldığın hesapla burada giriş yaparsan Pro burada da açılır.' : ''}</p>
             ${sunucuVar() && !h ? '<button class="dugme ana genis" data-p="kayit">Kayıt ol, 30 gün ücretsiz dene</button><button class="dugme genis" data-p="giris">Giriş yap</button>' : ''}`
    }</div>`);
  const isle = async (b: HTMLButtonElement, is: () => Promise<unknown>, tamam: string) => {
    const eski = b.innerHTML;
    b.disabled = true;
    b.textContent = 'Bekleniyor…';
    try {
      await is();
      if (hesap()) await satinAlimlariBagla().catch(() => {});
      kapat();
      toast(tamam, undefined, 4000);
      ciz();
    } catch (e) {
      b.disabled = false;
      b.innerHTML = eski;
      const m = (e as Error)?.message || '';
      if (!/cancel|iptal/i.test(m)) toast(m ? `Olmadı: ${m}` : 'İşlem tamamlanmadı');
    }
  };
  perde.querySelectorAll<HTMLButtonElement>('[data-p]').forEach(
    (b) =>
      (b.onclick = () => {
        const p = b.dataset.p;
        if (p === 'kayit') return kapat(), kayitEkrani();
        if (p === 'giris') return kapat(), girisEkrani();
        if (p === 'satin-al') return isle(b, () => proSatinAl(hesap()?.hesapUuid), 'Teşekkürler! Kilerim Pro açıldı');
        if (p === 'deneme') return isle(b, () => denemeBaslat(hesap()?.hesapUuid), '30 günlük Pro deneme başladı');
        if (p === 'geri')
          return isle(
            b,
            async () => {
              const l = await geriYukle();
              if (!l.length) throw new Error('Bu hesapta geri yüklenecek satın alma bulunamadı');
            },
            'Satın alımların geri yüklendi',
          );
        if (p === 'kod') return isle(b, () => kodKullan(), 'Kod işlendi');
      }),
  );
  fiyatlar().then((f) => {
    if (f[URUN_PRO]) perde.querySelectorAll('[data-fiyat="pro"]').forEach((e) => (e.textContent = f[URUN_PRO]));
    if (f[URUN_DENEME]) perde.querySelectorAll('[data-fiyat="deneme"]').forEach((e) => (e.textContent = f[URUN_DENEME]));
  });
  const pl = await planlar();
  perde.querySelector('.planlar')!.innerHTML = pl
    .map(
      (p) => `<div class="plan ${p.id === 'pro' ? 'plan-pro' : ''}">
        <div class="plan-ust"><b>${kac(p.ad)}</b><span>${kac(p.fiyat)}</span></div>
        ${p.deneme ? `<div class="plan-deneme">🎁 ${kac(p.deneme)}</div>` : ''}
        <ul>${p.ozellikler.map((o) => `<li>${kac(o)}</li>`).join('')}</ul>
      </div>`,
    )
    .join('');
}

function kayitEkrani() {
  const { perde, kapat } = sayfaAc(`
    <div class="sayfa-ust"><h2>Kayıt ol</h2><button class="kapat" data-kapat aria-label="Kapat">✕</button></div>
    <p class="aciklama">${
      platform() === 'ios'
        ? 'Hesabın en fazla 2 cihazda kullanılabilir; liste bu cihazlar arasında eşitlenir. Satın aldığın Pro ya da başlattığın deneme hesabına bağlanır.'
        : 'Kayıt olunca <b>30 gün Pro</b> ücretsiz açılır. Hesabın en fazla 2 cihazda kullanılabilir; liste bu cihazlar arasında eşitlenir.'
    }</p>
    <div class="planlar"></div>
    <label class="alan">Kullanıcı adı</label>
    <input class="girdi" data-k="ad" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="username" placeholder="ör. celal84">
    <label class="alan">Şifre (en az 6 karakter)</label>
    <div class="kaydet-satir"><input class="girdi" data-k="sifre" type="password" autocomplete="new-password"><button class="dugme" data-k="goster">👁</button></div>
    <div class="ipucu" data-k="mesaj"></div>
    <div class="form-alt"><button class="dugme ana" data-k="gonder">${platform() === 'ios' ? 'Kayıt ol' : 'Kayıt ol ve denemeyi başlat'}</button></div>
    <p class="ipucu">Kayıtla birlikte kullanıcı adın, şifrenin şifrelenmiş özeti, cihaz adın ve listen Kilerim sunucusunda saklanır. Hesabını Ayarlar'dan istediğin an silebilirsin.</p>`);
  planlar().then(
    (pl) =>
      (perde.querySelector('.planlar')!.innerHTML = pl
        .map((p) => `<div class="plan mini ${p.id === 'pro' ? 'plan-pro' : ''}"><b>${kac(p.ad)}</b> <span>${kac(p.deneme ?? p.fiyat)}</span><div class="ipucu">${p.ozellikler.map(kac).join(' · ')}</div></div>`)
        .join('')),
  );
  const $k = (k: string) => perde.querySelector<HTMLInputElement>(`[data-k="${k}"]`)!;
  $k('goster').onclick = () => ($k('sifre').type = $k('sifre').type === 'password' ? 'text' : 'password');
  $k('gonder').onclick = async () => {
    $k('gonder').disabled = true;
    $k('mesaj').textContent = 'Kayıt yapılıyor…';
    try {
      const r = await kayitOl($k('ad').value.trim(), $k('sifre').value);
      kapat();
      const h2 = hesap() ?? r.hesap;
      toast(
        r.mesaj ?? (h2.durum === 'ucretsiz' ? `Hoş geldin ${h2.kullaniciAdi}!` : `Hoş geldin ${h2.kullaniciAdi}! ${h2.durum === 'pro' ? 'Pro açık.' : `${h2.kalanGun} gün Pro deneme açık.`}`),
        undefined,
        5000,
      );
      syncDurum = 'bekliyor';
      ciz();
      simdiEsitle();
    } catch (e) {
      $k('mesaj').textContent = (e as Error).message;
      $k('gonder').disabled = false;
    }
  };
}

function girisEkrani(cihazListesi?: { cihazId: string; ad: string; sonGorulme: string }[], ad = '', sifre = '') {
  const { perde, kapat } = sayfaAc(`
    <div class="sayfa-ust"><h2>Giriş yap</h2><button class="kapat" data-kapat aria-label="Kapat">✕</button></div>
    <label class="alan">Kullanıcı adı</label>
    <input class="girdi" data-k="ad" value="${kac(ad)}" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="username">
    <label class="alan">Şifre</label>
    <div class="kaydet-satir"><input class="girdi" data-k="sifre" type="password" value="${kac(sifre)}" autocomplete="current-password"><button class="dugme" data-k="goster">👁</button></div>
    ${
      cihazListesi
        ? `<div class="pro-neden">Bu hesap 2 cihazda açık. Bu cihazda girmek için birini çıkar:</div>
           ${cihazListesi.map((c) => `<label class="onay"><input type="radio" name="cikar" value="${kac(c.cihazId)}"> ${kac(c.ad)} <small>(son: ${new Date(c.sonGorulme).toLocaleDateString('tr-TR')})</small></label>`).join('')}`
        : ''
    }
    <div class="ipucu" data-k="mesaj"></div>
    <div class="form-alt"><button class="dugme ana" data-k="gonder">Giriş yap</button></div>`);
  const $k = (k: string) => perde.querySelector<HTMLInputElement>(`[data-k="${k}"]`)!;
  $k('goster').onclick = () => ($k('sifre').type = $k('sifre').type === 'password' ? 'text' : 'password');
  $k('gonder').onclick = async () => {
    const cikar = perde.querySelector<HTMLInputElement>('input[name="cikar"]:checked')?.value;
    if (cihazListesi && !cikar) return ($k('mesaj').textContent = 'Çıkarılacak cihazı seç');
    $k('gonder').disabled = true;
    $k('mesaj').textContent = 'Giriş yapılıyor…';
    try {
      const h = await girisYap($k('ad').value.trim(), $k('sifre').value, cikar);
      kapat();
      toast(`Hoş geldin ${h.kullaniciAdi}${h.durum === 'pro' ? ' · Pro açık' : h.durum === 'deneme' ? ` · Pro deneme ${h.kalanGun} gün` : ''}`, undefined, 4000);
      syncDurum = 'bekliyor';
      ciz();
      simdiEsitle();
    } catch (e) {
      if (e instanceof HesapHatasi && e.kod === 'cihaz_siniri') {
        kapat();
        return girisEkrani(e.ek.cihazlar as never, $k('ad').value.trim(), $k('sifre').value);
      }
      $k('mesaj').textContent = (e as Error).message;
      $k('gonder').disabled = false;
    }
  };
}

function sifreEkrani() {
  const { perde, kapat } = sayfaAc(`
    <div class="sayfa-ust"><h2>Şifre değiştir</h2><button class="kapat" data-kapat aria-label="Kapat">✕</button></div>
    <label class="alan">Mevcut şifre</label><input class="girdi" data-k="eski" type="password" autocomplete="current-password">
    <label class="alan">Yeni şifre (en az 6 karakter)</label><input class="girdi" data-k="yeni" type="password" autocomplete="new-password">
    <div class="ipucu" data-k="mesaj"></div>
    <div class="form-alt"><button class="dugme ana" data-k="gonder">Değiştir</button></div>`);
  const $k = (k: string) => perde.querySelector<HTMLInputElement>(`[data-k="${k}"]`)!;
  $k('gonder').onclick = async () => {
    try {
      await sifreDegistir($k('eski').value, $k('yeni').value);
      kapat();
      toast('Şifre değişti');
    } catch (e) {
      $k('mesaj').textContent = (e as Error).message;
    }
  };
}

function hesapSilEkrani() {
  const { perde, kapat } = sayfaAc(`
    <div class="sayfa-ust"><h2>Hesabı sil</h2><button class="kapat" data-kapat aria-label="Kapat">✕</button></div>
    <p class="pro-neden">Hesabın, cihaz kayıtların ve sunucudaki listen kalıcı olarak silinir. Bu telefondaki liste kalır.</p>
    <label class="alan">Onaylamak için şifreni yaz</label><input class="girdi" data-k="sifre" type="password" autocomplete="current-password">
    <div class="ipucu" data-k="mesaj"></div>
    <div class="form-alt"><button class="dugme" data-kapat>Vazgeç</button><button class="dugme tehlike" data-k="gonder">Hesabı kalıcı sil</button></div>`);
  const $k = (k: string) => perde.querySelector<HTMLInputElement>(`[data-k="${k}"]`)!;
  $k('gonder').onclick = async () => {
    try {
      await hesabiSil($k('sifre').value);
      kapat();
      syncDurum = syncAyarOku() ? 'bekliyor' : 'kapali';
      toast('Hesabın silindi');
      ciz();
    } catch (e) {
      $k('mesaj').textContent = (e as Error).message;
    }
  };
}

// ---------- Kamera ekranı ----------
const IZIN = 'kilerim.kameraBilgi';

function kameraBilgisi(): Promise<boolean> {
  if (localStorage.getItem(IZIN)) return Promise.resolve(true);
  return new Promise((coz) => {
    const p = document.createElement('div');
    p.className = 'perde';
    p.innerHTML = `<div class="sayfa"><div class="tutamak"></div>
      <h2 style="font-family:ui-serif,Georgia,serif;margin:6px 0">Kamera izni</h2>
      <p>Kilerim kamerayı yalnızca iki şey için kullanır:</p>
      <ul><li>Ürünün <b>barkodunu</b> okuyup adını bulmak</li><li>Paketteki <b>son kullanma tarihini</b> okumak</li></ul>
      <p class="aciklama">Görüntü kaydedilmez ve cihazdan dışarı gönderilmez. Bir sonraki adımda telefon izin isteyecek.</p>
      <div class="form-alt"><button class="dugme" data-v="0">Vazgeç</button><button class="dugme ana" data-v="1">Devam</button></div></div>`;
    document.body.appendChild(p);
    p.querySelectorAll<HTMLButtonElement>('[data-v]').forEach(
      (b) =>
        (b.onclick = () => {
          p.remove();
          if (b.dataset.v === '1') localStorage.setItem(IZIN, '1');
          coz(b.dataset.v === '1');
        }),
    );
  });
}

async function kameraEkrani(mod: 'barkod' | 'tarih', sonuc: (deger: string) => void) {
  if (!(await kameraBilgisi())) return;
  const k = document.createElement('div');
  k.className = 'kamera';
  k.innerHTML = `
    <video autoplay playsinline muted></video>
    <div class="cerceve ${mod}"></div>
    <div class="ust-bilgi"><h3>${mod === 'barkod' ? 'Barkodu çerçeveye getir' : 'Son kullanma tarihini çerçeveye getir'}</h3>
      <p>${mod === 'barkod' ? 'Okununca kendiliğinden kapanır' : 'Tarih yazısı çerçeveyi doldursun, sonra Oku’ya bas'}</p></div>
    <div class="alt-panel">
      <div class="adaylar"></div>
      <div class="kmesaj"></div>
      <div class="dugmeler">
        <button class="dugme" data-k="kapat">Kapat</button>
        <label class="dugme" style="text-align:center">Fotoğraftan<input type="file" accept="image/*" capture="environment" hidden data-k="foto"></label>
        ${mod === 'tarih' ? '<button class="dugme ana" data-k="oku">Oku</button>' : ''}
      </div>
    </div>`;
  document.body.appendChild(k);
  const video = k.querySelector('video')!;
  const mesaj = k.querySelector<HTMLElement>('.kmesaj')!;
  const adaylar = k.querySelector<HTMLElement>('.adaylar')!;
  let durdur: (() => void) | undefined;
  const kapat = () => {
    durdur?.();
    kameraKapat(video);
    k.remove();
  };
  k.querySelector<HTMLButtonElement>('[data-k="kapat"]')!.onclick = kapat;

  const tarihSonucu = (bulunan: string[], metin: string) => {
    if (!bulunan.length) {
      mesaj.textContent = metin ? `Tarih bulunamadı (okunan: ${metin.replace(/\s+/g, ' ').slice(0, 40)}). Biraz yaklaş ve tekrar dene.` : 'Yazı okunamadı. Işığı artır, biraz yaklaş ve tekrar dene.';
      adaylar.innerHTML = '';
      return;
    }
    mesaj.textContent = bulunan.length > 1 ? 'Doğru tarihe dokun' : 'Bu tarih mi? Dokunarak onayla';
    adaylar.innerHTML = bulunan.map((t) => `<button data-t="${t}">${tarihGoster(t)}</button>`).join('');
    adaylar.querySelectorAll<HTMLButtonElement>('[data-t]').forEach(
      (b) => (b.onclick = () => (sonuc(b.dataset.t!), kapat())),
    );
  };

  const foto = k.querySelector<HTMLInputElement>('[data-k="foto"]')!;
  foto.onchange = async () => {
    const f = foto.files?.[0];
    if (!f) return;
    if (mod === 'barkod') {
      mesaj.textContent = 'Fotoğraf inceleniyor…';
      const kod = await fotodanBarkod(f);
      if (kod) {
        kapat();
        sonuc(kod);
      } else mesaj.textContent = 'Fotoğrafta barkod bulunamadı';
    } else {
      mesaj.textContent = 'Tarih okunuyor…';
      try {
        const img = await dosyadanResim(f);
        const { adaylar: b, metin } = await tarihOku(kareKes(img, true));
        tarihSonucu(b, metin);
      } catch {
        mesaj.textContent = 'Tarih okunamadı';
      }
    }
  };

  if (!kameraVarMi()) {
    mesaj.textContent = 'Canlı kamera açılamadı. "Fotoğraftan" ile çekim yapabilirsin.';
    return;
  }
  try {
    await kameraAc(video);
  } catch {
    mesaj.textContent = 'Kameraya izin verilmedi. Ayarlar’dan izin verebilir ya da "Fotoğraftan" ile devam edebilirsin.';
    return;
  }
  if (mod === 'barkod') {
    try {
      durdur = await barkodTara(video, (kod) => {
        if (navigator.vibrate) navigator.vibrate(60);
        kapat();
        sonuc(kod);
      });
    } catch {
      mesaj.textContent = 'Barkod okuyucu başlatılamadı';
    }
  } else {
    mesaj.textContent = 'Tarih okuyucu hazırlanıyor…';
    ocrHazirla()
      .then(() => (mesaj.textContent === 'Tarih okuyucu hazırlanıyor…' ? (mesaj.textContent = '') : null))
      .catch(() => (mesaj.textContent = 'Tarih okuyucu yüklenemedi'));
    const oku = k.querySelector<HTMLButtonElement>('[data-k="oku"]')!;
    oku.onclick = async () => {
      oku.disabled = true;
      mesaj.textContent = 'Okunuyor…';
      try {
        const { adaylar: b, metin } = await tarihOku(kareKes(video));
        tarihSonucu(b, metin);
      } catch {
        mesaj.textContent = 'Tarih okunamadı, tekrar dene';
      } finally {
        oku.disabled = false;
      }
    };
  }
}

// ---------- Başlat ----------
temaUygula();
acilisGoster();
ciz();
servisIsciKaydet();
if (esitlemeVar()) simdiEsitle();
hesabiTazele();
if (platform() !== 'web')
  geriYukle()
    .then(async (l) => {
      if (l.length && hesap()) await satinAlimlariBagla();
      if (l.length) ciz();
    })
    .catch(() => {});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (esitlemeVar()) simdiEsitle();
    hesabiTazele();
    ciz(); // gün değişmiş olabilir
  }
});
window.addEventListener('online', () => esitlemeVar() && simdiEsitle());
yeniSurumVarMi().then((y) => {
  yeniSurum = y;
  if (y) ciz();
});
if (yerelMi()) document.documentElement.classList.add('yerel');
