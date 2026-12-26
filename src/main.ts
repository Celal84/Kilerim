import './style.css';
import { bugunStr, grup, gunEkle, kalanGun, kalanMetin, tarihGoster, type Grup } from './dates';
import {
  KATEGORILER,
  ayniIcerik,
  birlestir,
  TAHMINI_OMUR,
  cihazId,
  duzelt,
  kategoriSimge,
  yerSimge,
  bozukVeri,
  coz,
  kaydet,
  listedenSil,
  listeyeEkle,
  yuklemeDurumu,
  simdi,
  uuid,
  yukle,
  type Kayit,
  type Urun,
  type Veri,
} from './store';
import { normal, tarifOner, tarifSimge } from './recipes';
import { BIRIMLER, KATALOG, birimOner, gorselYolu, katalogBul, miktarCoz, omurMetni, type KatalogUrun } from './katalog';
import { temaUygula, temaOku, temaYaz, TEMALAR, type Tema } from './tema';
import {
  SyncHatasi,
  baglantiTest,
  esitle,
  gistIdKaydet,
  paylasimiKapat,
  sonEsitlemeYaz,
  syncAyarOku,
  syncParcalari,
  tokenHazirla,
  tokenKaydet,
  tokenMaske,
  type SyncDurum,
} from './sync';
import { dosyaPaylas, kopyaOku, kopyaYaz, yerelDepoVar } from './yerel';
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
let kutKategori = 'Tümü';
let yerFiltre = 'Tümü';
let grupFiltre: Grup | null = null;
let arama = '';
let gorunum: 'liste' | 'raf' = localStorage.getItem('kilerim.gorunum') === 'raf' ? 'raf' : 'liste';
let syncDurum: SyncDurum = syncAyarOku() ? 'bekliyor' : 'kapali';
let syncMesaj = '';
let yeniSurum: YeniSurum | null = null;
let syncZamanlayici: ReturnType<typeof setTimeout> | undefined;
let syncCalisiyor = false;
let syncTekrar = false;
/** Telefondaki kopya okunmadan üstüne yazılmasın. */
let kopyaHazir = false;
let kopyaZamanlayici: ReturnType<typeof setTimeout> | undefined;
let cizilenGun = '';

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
const YER_YOK = 'Kaydedilemedi: telefonda yer kalmamış olabilir. Biraz yer açıp tekrar dene';

/** Listeyi telefona yazar; kısa süre sonra ikinci kopyayı da yeniler. */
function sakla(): boolean {
  const tamam = kaydet(veri);
  if (kopyaHazir) {
    clearTimeout(kopyaZamanlayici);
    kopyaZamanlayici = setTimeout(kopyala, 1000);
  }
  return tamam;
}

function kopyala() {
  clearTimeout(kopyaZamanlayici);
  kopyaZamanlayici = undefined;
  if (kopyaHazir) void kopyaYaz(veri, syncParcalari().gistId || undefined);
}

function degisti(): boolean {
  veri.updatedAt = simdi();
  veri.updatedBy = cihazId();
  const tamam = sakla();
  if (!tamam) toast(YER_YOK, undefined, 6000);
  esitlemeyiPlanla(5000);
  ciz();
  return tamam;
}

/** Yazılamazsa değişikliği geri alır ve false döner (form açık kalır). */
function urunKaydet(id: string | null, u: Urun, hazirlik: () => void): boolean {
  const once = JSON.stringify(veri);
  hazirlik();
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
  if (degisti()) return true;
  veri = coz(once) ?? veri;
  ciz();
  return false;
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
  if (!syncAyarOku()) return;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  clearTimeout(syncZamanlayici);
  syncZamanlayici = setTimeout(() => {
    syncZamanlayici = undefined;
    simdiEsitle();
  }, ms);
}

async function simdiEsitle(elle = false): Promise<void> {
  const a = syncAyarOku();
  if (!a) return;
  if (syncCalisiyor) {
    syncTekrar = true;
    return;
  }
  syncCalisiyor = true;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  try {
    const once = JSON.stringify(veri.records);
    const gelen = await esitle(a, veri);
    // Bu sırada paylaşım kapatıldı ya da değiştirildiyse sonucu kullanma
    const guncel = syncAyarOku();
    if (!guncel || guncel.gistId !== a.gistId || guncel.token !== a.token) return;
    // İstek sürerken eklenen ya da değişen ürünler korunur
    veri = birlestir(veri, gelen);
    if (!ayniIcerik(veri, gelen)) syncTekrar = true;
    if (!sakla()) toast(YER_YOK, undefined, 6000);
    sonEsitlemeYaz(simdi());
    syncDurum = syncTekrar || syncZamanlayici ? 'bekliyor' : 'esit';
    syncMesaj = '';
    if (elle) toast('Eşitlendi');
    if (once !== JSON.stringify(veri.records) || sekme === 'ayarlar') ciz();
    else noktaGuncelle();
  } catch (e) {
    syncDurum = 'hata';
    syncMesaj = e instanceof SyncHatasi ? e.message : 'Eşitleme yapılamadı';
    if (elle) toast(syncMesaj);
    if (sekme === 'ayarlar') ciz();
    else noktaGuncelle();
    if (syncMesaj === 'Çevrimdışı' || syncMesaj.startsWith('GitHub limiti')) esitlemeyiPlanla(60000);
  } finally {
    syncCalisiyor = false;
    if (syncTekrar) {
      syncTekrar = false;
      esitlemeyiPlanla(5000);
    }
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
  const geriKoy = yazilaniSakla();
  try {
    cizSayfa();
  } catch (e) {
    console.error(e);
    return hataEkrani();
  }
  geriKoy();
  cizilenGun = bugunStr();
  window.scrollTo(0, kaydirma);
}

const TASLAKLAR = ['gist', 'token', 'yeni-yer', 'ara', 'kut-ara'];

/** Ekran yenilenirken kutuya yazılmış ama kaydedilmemiş metin ve imleç kaybolmasın. */
function yazilaniSakla(): () => void {
  const eskiler = TASLAKLAR.flatMap((ad) => {
    const g = app.querySelector<HTMLInputElement>(`[data-${ad}]`);
    if (!g) return [];
    return [{ ad, deger: g.value !== g.defaultValue ? g.value : null, odak: document.activeElement === g, bas: g.selectionStart, son: g.selectionEnd }];
  });
  return () => {
    for (const e of eskiler) {
      const g = app.querySelector<HTMLInputElement>(`[data-${e.ad}]`);
      if (!g) continue;
      if (e.deger !== null) g.value = e.deger;
      if (e.odak) {
        g.focus({ preventScroll: true });
        g.setSelectionRange(e.bas, e.son);
      }
    }
  };
}

/** Kaydedilen kutu, yenilenen ekranda kayıtlı değeri göstersin. */
function kutuyuBirak(ad: string) {
  const g = app.querySelector<HTMLInputElement>(`[data-${ad}]`);
  if (g) g.value = g.defaultValue;
}

/** Çizim hata verirse boş ekran yerine: liste dosya olarak alınabilsin. */
function hataEkrani() {
  app.innerHTML = `<main><div class="bos kart-bos"><div class="simge">🫙</div><h2>Ekran açılamadı</h2>
    <p>Listen telefonda duruyor. Önce dosya olarak kaydet, sonra yeniden dene.</p>
    <div class="satir" style="justify-content:center"><button class="dugme ana" data-h="kaydet">Listeyi dosyaya kaydet</button><button class="dugme" data-h="dene">Yeniden dene</button></div></div></main>`;
  app.querySelector<HTMLButtonElement>('[data-h="kaydet"]')!.onclick = () => dosyaVer(`Kilerim_yedek_${bugunStr()}.json`, JSON.stringify(veri, null, 1));
  app.querySelector<HTMLButtonElement>('[data-h="dene"]')!.onclick = () => location.reload();
}

function cizSayfa() {
  app.innerHTML = `
    <header class="ust">
      <div class="marka"><h1>Kilerim</h1><small>v${SURUM}</small></div>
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
    if (yuklemeDurumu() === 'bozuk')
      return `<div class="bos kart-bos"><div class="simge">⚠️</div><h2>Kayıtlı listen okunamadı</h2>
        <p>Kayıt bozulmuş ve sağlam kopyası yok. Yedeğin varsa Ayarlar'dan yükleyebilirsin; paylaşım açıksa liste eşitlemeyle geri gelir.</p>
        <button class="dugme" data-eylem="bozuk-kaydet">Bozuk kaydı dosyaya al</button></div>`;
    return `<div class="bos kart-bos"><div class="simge">🫙</div><h2>Dolabın boş</h2>
      <p>Alttaki <b>+</b> ile ilk ürününü ekle. Barkodu okutabilir, son kullanma tarihini kameraya gösterebilirsin.</p></div>`;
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
  return `<div class="dolap-ic">${kategoriler
    .map(
      (k) => `<section class="raf">
        <h3><span>${kategoriSimge(k)}</span>${kac(k)}</h3>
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
    .join('')}</div>`;
}

function tarifHtml(): string {
  const oneriler = tarifOner(veri.records);
  const acilSayisi = aktifler().filter((r) => grup(r.data.skt) === 'yaklasan').length;
  let govde: string;
  if (oneriler.length === 0) {
    govde = `<div class="bos"><div class="simge">🍲</div><h2>Şimdilik öneri yok</h2>
      <p>${
        acilSayisi
          ? 'Bitmek üzere olan ürünlerin tariflerdeki malzemelerle eşleşmedi. Ürün adlarını sade yazmak (ör. "domates", "yoğurt") eşleşmeyi kolaylaştırır.'
          : 'Son kullanma tarihine 7 gün ya da daha az kalan ürün olduğunda, onları değerlendirebileceğin tarifler burada çıkar.'
      }</p></div>`;
  } else {
    govde = oneriler
      .map(
        (o) => `<div class="tarif"><div class="tarif-ust">
        <span class="tarif-simge" aria-hidden="true">${tarifSimge(o.tarif.ad)}</span><div class="tarif-govde">
        <h3>${kac(o.tarif.ad)}<small>⏱ ${kac(o.tarif.sure)}</small></h3>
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
      </div>`,
      )
      .join('');
  }
  return `<h2 class="baslik">Ne pişirsem?</h2>
    <div class="aciklama-kart"><p>Tarihi yaklaşan malzemelerini değerlendirebileceğin basit tarifler.</p>
      <div class="lejant"><span class="etiket acil">Acil (yaklaşan)</span><span class="etiket">Evde var</span><span class="etiket eksik">Eksik</span></div></div>${govde}`;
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
        <input class="girdi" data-gist aria-label="Gist ID ya da adresi" placeholder="ör. 4f1c9a…" value="${kac(p.gistId)}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="dugme" data-eylem="yapistir-gist" aria-label="Gist adresini panodan yapıştır">📋</button>
        <button class="dugme ana" data-eylem="gist-kaydet">Kaydet</button>
      </div>
      <label class="alan">2. Token ${p.token ? `<span class="kayitli">✓ kayıtlı: ${tokenMaske(p.token)}</span>` : ''}</label>
      <div class="kaydet-satir">
        <input class="girdi" data-token type="password" aria-label="Token" placeholder="${p.token ? 'Değiştirmek için yeni token' : 'github_pat_…'}" autocapitalize="off" autocorrect="off" spellcheck="false">
        <button class="dugme" data-eylem="yapistir-token" aria-label="Token'ı panodan yapıştır">📋</button>
        <button class="dugme ana" data-eylem="token-kaydet">Kaydet</button>
      </div>
      <p class="ipucu">İkisini ayrı ayrı kopyalayıp kaydedebilirsin. İkisi de kayıtlı olunca eşitleme başlar.</p>
      <div class="satir" style="margin-top:12px">
        <button class="dugme" data-eylem="sync-test" ${a ? '' : 'disabled'}>Bağlantıyı test et</button>
        <button class="dugme" data-eylem="sync-simdi" ${a ? '' : 'disabled'}>Şimdi eşitle</button>
        ${a ? '<button class="dugme tehlike" data-eylem="sync-kapat">Paylaşımı kapat</button>' : ''}
      </div>
      <div class="durum-metin">Durum: <b>${kac(durumYazi)}</b> · Son eşitleme: ${kac(son)}</div>
      <p class="ipucu">Token yalnızca bu cihazda saklanır. Bu token GitHub hesabındaki <b>tüm Gist'lere</b> erişebilir; yalnızca güvendiğin kişilere ver, ortak kullanılan bir bilgisayarda girme.</p>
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
          ? `<label class="onay"><input type="checkbox" data-yedek-paylasim> Gist ve token da yedeğe girsin</label>
             <p class="ipucu" style="margin-top:0">İşaretlersen dosyayı ele geçiren GitHub Gist'lerine de erişir; kimseyle paylaşma.</p>`
          : ''
      }
      <div class="satir">
        <button class="dugme" data-eylem="disa-aktar">${yerelDepoVar() ? 'Yedeği kaydet' : 'Yedeği indir'}</button>
        <label class="dugme">Yedekten yükle<input type="file" accept="application/json,.json" data-ice-aktar hidden></label>
      </div>
    </div>
    <div class="bolum">
      <h3>Hakkında</h3>
      <p class="aciklama" style="margin:0">Kilerim v${SURUM}. Hesap, reklam ve takip yok. Kamera görüntüleri cihazdan çıkmaz. Barkoddan ürün adı için yalnızca barkod numarası Open Food Facts'e sorulur.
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
        listedenSil(veri, 'yerler', y);
        if (yerFiltre === y) yerFiltre = 'Tümü';
        degisti();
      }),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-kat-sil]').forEach(
    (b) =>
      (b.onclick = () => {
        listedenSil(veri, 'kategoriler', veri.settings.data.kategoriler[Number(b.dataset.katSil)]);
        degisti();
      }),
  );
  const ice = app.querySelector<HTMLInputElement>('[data-ice-aktar]');
  if (ice) ice.onchange = () => ice.files?.[0] && yedekYukle(ice.files[0]);

  app.querySelectorAll<HTMLButtonElement>('[data-eylem]').forEach((b) => (b.onclick = () => eylem(b.dataset.eylem!)));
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
      listeyeEkle(veri, 'yerler', y);
      kutuyuBirak('yeni-yer');
      degisti();
      return;
    }
    case 'yapistir-gist':
    case 'yapistir-token':
      try {
        const metin = (await navigator.clipboard.readText()).trim();
        app.querySelector<HTMLInputElement>(ad === 'yapistir-gist' ? '[data-gist]' : '[data-token]')!.value = metin;
      } catch {
        toast('Panoya erişilemedi; kutuya basılı tutup Yapıştır de');
      }
      return;
    case 'gist-kaydet':
    case 'token-kaydet': {
      const gist = ad === 'gist-kaydet';
      const kutu = gist ? 'gist' : 'token';
      const deger = app.querySelector<HTMLInputElement>(`[data-${kutu}]`)!.value.trim();
      if (!deger) return toast(gist ? 'Gist adresini yaz ya da yapıştır' : 'Token yaz ya da yapıştır');
      try {
        if (gist) gistIdKaydet(deger);
        else await tokenKaydet(deger);
      } catch {
        return toast('Token kaydedilemedi, tekrar dene');
      }
      kutuyuBirak(kutu);
      const tamam = !!syncAyarOku();
      if (tamam) syncDurum = 'bekliyor';
      kopyala();
      ciz();
      if (tamam) return simdiEsitle(true);
      return toast(gist ? "Gist kaydedildi. Şimdi token'ı kaydet" : 'Token kaydedildi. Şimdi Gist adresini kaydet');
    }
    case 'sync-test': {
      const a = syncAyarOku();
      if (!a) return toast("Önce Gist ve token'ı kaydet");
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
      await paylasimiKapat().catch(() => {});
      kutuyuBirak('gist');
      kutuyuBirak('token');
      kopyala();
      syncDurum = 'kapali';
      return ciz();
    case 'disa-aktar': {
      const p = syncParcalari();
      const paylasimDahil = !!app.querySelector<HTMLInputElement>('[data-yedek-paylasim]')?.checked;
      const yedek = paylasimDahil ? { ...veri, paylasim: { gistId: p.gistId, token: p.token } } : veri;
      return dosyaVer(`Kilerim_yedek_${bugunStr()}.json`, JSON.stringify(yedek, null, 1));
    }
    case 'bozuk-kaydet':
      return dosyaVer(`Kilerim_bozuk_kayit_${bugunStr()}.txt`, bozukVeri() ?? '');
  }
}

/** iPhone ve Android'de paylaş menüsü, web'de indirme. */
async function dosyaVer(ad: string, icerik: string) {
  if (yerelDepoVar()) {
    try {
      await dosyaPaylas(ad, icerik);
    } catch (e) {
      if (!/cancel|iptal/i.test(String((e as Error)?.message))) toast('Dosya hazırlanamadı, tekrar dene');
    }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([icerik], { type: 'application/json' }));
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

async function yedekYukle(dosya: File) {
  let j: { app?: string; records?: unknown[]; paylasim?: { gistId?: string; token?: string } };
  try {
    j = JSON.parse(await dosya.text());
  } catch {
    return toast('Bu dosya Kilerim yedeği değil');
  }
  if (!j || !Array.isArray(j.records) || (j.app && j.app !== 'Kilerim')) return toast('Bu dosya Kilerim yedeği değil');
  const gelen = coz(JSON.stringify(j))!;
  if (j.records.length && !gelen.records.length) return toast('Bu dosyada okunabilen ürün yok');
  if (!confirm(`${gelen.records.filter((r) => !r.deleted).length} ürünlük yedek mevcut listeyle birleştirilsin mi?`)) return;
  const once = JSON.stringify(veri);
  veri = birlestir(veri, gelen);
  if (!degisti()) {
    veri = coz(once) ?? veri;
    return ciz();
  }
  const pay = j.paylasim;
  if (pay && (pay.gistId || pay.token) && confirm('Yedekte paylaşım bilgileri (Gist ve token) de var. Bu cihaza yüklensin mi?')) {
    try {
      if (typeof pay.gistId === 'string' && pay.gistId) gistIdKaydet(pay.gistId);
      if (typeof pay.token === 'string' && pay.token) await tokenKaydet(pay.token);
    } catch {
      toast('Token kaydedilemedi; Ayarlar\'dan elle girebilirsin');
    }
    if (syncAyarOku()) simdiEsitle();
    ciz();
  }
  toast('Yedek yüklendi');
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
  perde.onclick = (e) => e.target === perde && kapat();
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
    kameraEkrani('barkod', async (kod) => {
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
  $('tarih-oku').onclick = () => kameraEkrani('tarih', (iso) => ($<HTMLInputElement>('skt').value = iso));

  let yeniListe = () => {};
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
    yeniListe = () => {
      const ayar = veri.settings.data;
      if (!(KATEGORILER as readonly string[]).includes(kategori) && !ayar.kategoriler.includes(kategori)) listeyeEkle(veri, 'kategoriler', kategori);
      if (!ayar.yerler.includes(yer)) listeyeEkle(veri, 'yerler', yer);
    };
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
    if (!urunKaydet(kayit?.id ?? null, yeni, yeniListe)) return toast(YER_YOK, undefined, 6000);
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
if (yuklemeDurumu() === 'kurtarildi') {
  sakla();
  toast('Kayıt okunamadı; listen son açılıştaki kopyadan geri yüklendi', undefined, 7000);
}
baslat();

/** Telefonda: silinmiş ya da bozulmuş listeyi dosyadaki kopyadan geri alır, token'ı güvenli depodan okur. */
async function baslat() {
  if (yerelDepoVar()) {
    const kopya = await kopyaOku().catch(() => null);
    const eksik = yuklemeDurumu() !== 'tamam';
    const yeniKurulum = yuklemeDurumu() === 'bos' && !kopya && !syncParcalari().gistId;
    if (kopya && eksik) {
      const onceki = aktifler().length;
      veri = birlestir(veri, kopya.veri);
      if (kopya.gistId && !syncParcalari().gistId) gistIdKaydet(kopya.gistId);
      kaydet(veri);
      if (aktifler().length > onceki) toast('Listen telefondaki kopyadan geri yüklendi', undefined, 7000);
    }
    await tokenHazirla(yeniKurulum);
    kopyaHazir = true;
    kopyala();
    if (syncAyarOku()) syncDurum = 'bekliyor';
    ciz();
  }
  if (syncAyarOku()) simdiEsitle();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') {
    if (kopyaZamanlayici) kopyala();
    return;
  }
  if (syncAyarOku()) simdiEsitle();
  if (cizilenGun !== bugunStr()) ciz(); // gün değişmişse renkler yenilensin
});
window.addEventListener('online', () => syncAyarOku() && simdiEsitle());
yeniSurumVarMi().then((y) => {
  yeniSurum = y;
  if (y) ciz();
});
if (yerelMi()) document.documentElement.classList.add('yerel');
