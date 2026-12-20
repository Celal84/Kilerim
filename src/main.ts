import './style.css';
import { bugunStr, durum, gunEkle, kalanGun, kalanMetin, tarihGoster, type Durum } from './dates';
import {
  KATEGORILER,
  birlestir,
  TAHMINI_OMUR,
  cihazId,
  duzelt,
  kaydet,
  simdi,
  uuid,
  yukle,
  type Kayit,
  type Urun,
  type Veri,
} from './store';
import { tarifOner } from './recipes';
import {
  SyncHatasi,
  baglantiTest,
  esitle,
  gistIdTemizle,
  syncAyarOku,
  syncAyarYaz,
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
let sekme: 'dolap' | 'tarif' | 'ayarlar' = 'dolap';
let yerFiltre = 'Tümü';
let durumFiltre: Durum | null = null;
let arama = '';
let syncDurum: SyncDurum = syncAyarOku() ? 'bekliyor' : 'kapali';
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
  dolap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 11h16M9 7h1M9 15h1"/></svg>',
  tarif: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 13h12a0 0 0 0 1 0 0 6 6 0 0 1-6 6h0a6 6 0 0 1-6-6 0 0 0 0 1 0 0Z"/><path d="M4 13h16M9 9c0-2 2-2 2-4M13 9c0-2 2-2 2-4"/></svg>',
  ayar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg>',
  barkod: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M13 8v8M17 8v8"/></svg>',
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
  if (!syncAyarOku()) return;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  clearTimeout(syncZamanlayici);
  syncZamanlayici = setTimeout(() => simdiEsitle(), ms);
}

async function simdiEsitle(elle = false): Promise<void> {
  const a = syncAyarOku();
  if (!a) return;
  if (syncCalisiyor) return;
  syncCalisiyor = true;
  syncDurum = 'bekliyor';
  noktaGuncelle();
  try {
    const once = JSON.stringify(veri.records);
    veri = await esitle(a, veri);
    kaydet(veri);
    a.sonEsitleme = simdi();
    syncAyarYaz(a);
    syncDurum = 'esit';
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
      <div class="marka"><h1>Kilerim</h1><small>v${SURUM}</small></div>
      <span class="esit-nokta ${syncDurum}"></span>
      <button class="guncelle ${yeniSurum ? 'var' : ''}" data-eylem="guncelle">${yeniSurum ? `Güncelle (v${kac(yeniSurum.surum)})` : 'Güncelle'}</button>
    </header>
    <main>${sekme === 'dolap' ? dolapHtml() : sekme === 'tarif' ? tarifHtml() : ayarlarHtml()}</main>
    ${sekme === 'dolap' ? '<button class="ekle-dugme" data-eylem="ekle" aria-label="Ürün ekle">+</button>' : ''}
    <nav class="alt">
      ${(
        [
          ['dolap', 'Dolabım', IKON.dolap],
          ['tarif', 'Tarifler', IKON.tarif],
          ['ayarlar', 'Ayarlar', IKON.ayar],
        ] as const
      )
        .map(([s, ad, ik]) => `<button class="${sekme === s ? 'secili' : ''}" data-sekme="${s}">${ik}${ad}</button>`)
        .join('')}
    </nav>`;
  noktaGuncelle();
  baglaOlaylar();
  window.scrollTo(0, kaydirma);
}

function dolapHtml(): string {
  const hepsi = aktifler();
  const say = (d: Durum) => hepsi.filter((r) => durum(r.data.skt) === d).length;
  const yerSayisi = (y: string) => hepsi.filter((r) => r.data.yer === y).length;
  const q = arama.toLocaleLowerCase('tr').trim();
  const liste = hepsi
    .filter((r) => yerFiltre === 'Tümü' || r.data.yer === yerFiltre)
    .filter((r) => !durumFiltre || durum(r.data.skt) === durumFiltre)
    .filter(
      (r) =>
        !q ||
        [r.data.ad, r.data.kategori, r.data.not, r.data.yer].some((x) => (x || '').toLocaleLowerCase('tr').includes(q)),
    )
    .sort(sirala);

  if (hepsi.length === 0) {
    return `<div class="bos"><div class="simge">🫙</div><h2>Dolabın boş</h2>
      <p>Sağ alttaki <b>+</b> ile ilk ürününü ekle. Barkodu okutabilir, son kullanma tarihini kameraya gösterebilirsin.</p></div>`;
  }
  const yerler = ['Tümü', ...veri.settings.data.yerler];
  return `
    <div class="ozet">
      <button class="gecti ${durumFiltre === 'gecti' ? 'secili' : ''}" data-durum="gecti"><b>${say('gecti')}</b><span>Tarihi geçti</span></button>
      <button class="kritik ${durumFiltre === 'kritik' ? 'secili' : ''}" data-durum="kritik"><b>${say('kritik')}</b><span>3 gün içinde</span></button>
      <button class="yakin ${durumFiltre === 'yakin' ? 'secili' : ''}" data-durum="yakin"><b>${say('yakin')}</b><span>7 gün içinde</span></button>
    </div>
    <div class="ara">${IKON.ara}<input type="search" placeholder="Ürün ara" value="${kac(arama)}" data-ara></div>
    <div class="yerler">${yerler
      .map(
        (y) =>
          `<button class="cip ${yerFiltre === y ? 'secili' : ''}" data-yer="${kac(y)}">${kac(y)}<small>${y === 'Tümü' ? hepsi.length : yerSayisi(y)}</small></button>`,
      )
      .join('')}</div>
    <div class="liste">${
      liste.length
        ? liste.map(urunHtml).join('')
        : '<div class="bos"><p>Bu filtreye uyan ürün yok.</p></div>'
    }</div>`;
}

function urunHtml(r: Kayit): string {
  const u = r.data;
  const d = durum(u.skt);
  const alt = [u.yer, u.kategori, u.miktar].filter(Boolean).map(kac).join(' · ');
  return `<button class="urun d-${d}" data-urun="${r.id}">
    <div class="bilgi"><div class="ad">${kac(u.ad)}</div><div class="alt">${alt}</div></div>
    <div class="kalan"><b>${kac(kalanMetin(u.skt))}</b>${u.skt ? `<small>${tarihGoster(u.skt)}</small>` : ''}</div>
  </button>`;
}

function tarifHtml(): string {
  const oneriler = tarifOner(veri.records);
  const acilSayisi = aktifler().filter((r) => {
    const d = durum(r.data.skt);
    return d === 'kritik' || d === 'yakin';
  }).length;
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
        (o) => `<div class="tarif">
        <h3>${kac(o.tarif.ad)}<small>${kac(o.tarif.sure)}</small></h3>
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
        <details><summary>Nasıl yapılır?</summary><p>${kac(o.tarif.adimlar)}</p></details>
      </div>`,
      )
      .join('');
  }
  return `<h2 class="baslik">Ne pişirsem?</h2>
    <p class="aciklama">Tarihi yaklaşan ürünlerini kullanan basit tarifler. Turuncu etiketler acil olanlar, gri olanlar evde görünmeyen malzemeler.</p>${govde}`;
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
  return `
    <h2 class="baslik">Ayarlar</h2>
    <div class="bolum">
      <h3>Evdekilerle paylaş</h3>
      <p class="aciklama" style="margin:0">Aynı listeyi evdeki herkes kendi telefonunda görür. Liste senin GitHub hesabındaki gizli bir Gist'te durur.</p>
      <ol>
        <li><a href="https://gist.github.com/" target="_blank" rel="noopener">gist.github.com</a> adresinde <b>Create secret gist</b> ile gizli bir Gist aç. Dosya adı <b>Kilerim_sync.json</b>, içerik <b>{}</b>.</li>
        <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Yeni token</a> oluştur: yalnızca <b>Gists: Read and write</b> izni.</li>
        <li>Gist adresini ya da ID'sini ve token'ı aşağıya gir. Evdeki diğer telefonlara da aynı ikisini gir.</li>
      </ol>
      <label class="alan">Gist ID ya da adresi</label>
      <input class="girdi" data-gist placeholder="ör. 4f1c9a…" value="${kac(a?.gistId ?? '')}" autocapitalize="off" autocorrect="off" spellcheck="false">
      <label class="alan">Token ${a ? `<span style="font-weight:400">(kayıtlı: ${tokenMaske(a.token)})</span>` : ''}</label>
      <input class="girdi" data-token type="password" placeholder="${a ? 'Değiştirmek için yeni token gir' : 'github_pat_…'}" autocapitalize="off" autocorrect="off" spellcheck="false">
      <div class="satir" style="margin-top:12px">
        <button class="dugme ana" data-eylem="sync-kaydet">Kaydet</button>
        <button class="dugme" data-eylem="sync-test">Bağlantıyı test et</button>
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
    <div class="bolum">
      <h3>Yedek</h3>
      <p class="aciklama" style="margin:0 0 10px">Listeyi dosya olarak kaydet ya da yedekten geri yükle.</p>
      <div class="satir">
        <button class="dugme" data-eylem="disa-aktar">Yedeği indir</button>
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
  app.querySelectorAll<HTMLButtonElement>('[data-yer]').forEach(
    (b) => (b.onclick = () => ((yerFiltre = b.dataset.yer!), ciz())),
  );
  app.querySelectorAll<HTMLButtonElement>('[data-durum]').forEach(
    (b) =>
      (b.onclick = () => {
        const d = b.dataset.durum as Durum;
        durumFiltre = durumFiltre === d ? null : d;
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
      const liste = app.querySelector('.liste')!;
      const gecici = document.createElement('div');
      gecici.innerHTML = dolapHtml();
      liste.replaceWith(gecici.querySelector('.liste')!);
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
  const ice = app.querySelector<HTMLInputElement>('[data-ice-aktar]');
  if (ice) ice.onchange = () => ice.files?.[0] && yedekYukle(ice.files[0]);

  app.querySelectorAll<HTMLButtonElement>('[data-eylem]').forEach((b) => (b.onclick = () => eylem(b.dataset.eylem!)));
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
      veri.settings.data.yerler.push(y);
      veri.settings.updatedAt = simdi();
      return degisti();
    }
    case 'sync-kaydet':
    case 'sync-test': {
      const eski = syncAyarOku();
      const gistId = gistIdTemizle(app.querySelector<HTMLInputElement>('[data-gist]')!.value);
      const token = app.querySelector<HTMLInputElement>('[data-token]')!.value.trim() || eski?.token || '';
      if (!gistId || !token) return toast('Gist ID ve token gerekli');
      const yeni = { gistId, token, sonEsitleme: eski?.gistId === gistId ? eski.sonEsitleme : undefined };
      if (ad === 'sync-test') {
        try {
          toast(await baglantiTest(yeni));
        } catch (e) {
          toast(e instanceof SyncHatasi ? e.message : 'Bağlantı kurulamadı');
        }
        return;
      }
      syncAyarYaz(yeni);
      ciz();
      return simdiEsitle(true);
    }
    case 'sync-simdi':
      return simdiEsitle(true);
    case 'sync-kapat':
      if (!confirm('Bu cihazda paylaşım kapatılsın mı? Liste bu telefonda kalır.')) return;
      syncAyarYaz(null);
      syncDurum = 'kapali';
      return ciz();
    case 'disa-aktar': {
      const blob = new Blob([JSON.stringify(veri, null, 1)], { type: 'application/json' });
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
    degisti();
    toast('Yedek yüklendi');
  } catch {
    toast('Bu dosya Kilerim yedeği değil');
  }
}

// ---------- Ürün formu ----------
function formAc(kayit: Kayit | null) {
  const u: Urun = kayit
    ? { ...kayit.data }
    : { ad: '', kategori: 'Diğer', yer: yerFiltre !== 'Tümü' ? yerFiltre : veri.settings.data.yerler[0], eklenme: simdi() };
  const yerler = veri.settings.data.yerler.includes(u.yer) ? veri.settings.data.yerler : [...veri.settings.data.yerler, u.yer];
  const perde = document.createElement('div');
  perde.className = 'perde';
  perde.innerHTML = `<div class="sayfa" role="dialog" aria-modal="true">
    <div class="tutamak"></div>
    <div class="sayfa-ust"><h2>${kayit ? 'Ürünü düzenle' : 'Ürün ekle'}</h2><button class="kapat" data-f="kapat" aria-label="Kapat">✕</button></div>
    <label class="alan">Ürün adı</label>
    <div class="ad-satir"><input class="girdi" data-f="ad" value="${kac(u.ad)}" placeholder="ör. Pul biber, Domates, Yoğurt" enterkeyhint="done">
      <button class="simge-dugme" data-f="barkod" aria-label="Barkod okut">${IKON.barkod}</button></div>
    <div class="ipucu" data-f="barkod-bilgi">${u.barkod ? `Barkod: ${kac(u.barkod)}` : ''}</div>
    <div class="iki">
      <div><label class="alan">Kategori</label><select class="girdi" data-f="kategori">${KATEGORILER.map(
        (k) => `<option ${k === u.kategori ? 'selected' : ''}>${k}</option>`,
      ).join('')}</select></div>
      <div><label class="alan">Yeri</label><select class="girdi" data-f="yer">${yerler
        .map((y) => `<option ${y === u.yer ? 'selected' : ''}>${kac(y)}</option>`)
        .join('')}</select></div>
    </div>
    <label class="alan">Son kullanma tarihi</label>
    <div class="ad-satir"><input class="girdi" type="date" data-f="skt" value="${kac(u.skt ?? '')}">
      <button class="simge-dugme" data-f="tarih-oku" aria-label="Tarihi kameradan oku">${IKON.kamera}</button></div>
    <div class="hizli">
      <button data-gun="3">+3 gün</button><button data-gun="7">+1 hafta</button><button data-gun="30">+1 ay</button><button data-gun="180">+6 ay</button>
      <button data-f="tahmini">Tahmini</button><button data-f="tarihsiz">Tarih yok</button>
    </div>
    <div class="ipucu" data-f="tahmin-bilgi"></div>
    <div class="iki">
      <div><label class="alan">Miktar</label><input class="girdi" data-f="miktar" value="${kac(u.miktar ?? '')}" placeholder="ör. 1 kg, 3 adet"></div>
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

  const tahminGoster = () => {
    const k = $<HTMLSelectElement>('kategori').value;
    $('tahmin-bilgi').textContent = `"Tahmini": ${k} için yaklaşık ${TAHMINI_OMUR[k] ?? 30} gün (paketinde tarih yazmayan ürünler için).`;
  };
  tahminGoster();
  $<HTMLSelectElement>('kategori').onchange = tahminGoster;

  perde.querySelectorAll<HTMLButtonElement>('[data-gun]').forEach(
    (b) => (b.onclick = () => ($<HTMLInputElement>('skt').value = gunEkle(bugunStr(), Number(b.dataset.gun)))),
  );
  $('tahmini').onclick = () => {
    const k = $<HTMLSelectElement>('kategori').value;
    $<HTMLInputElement>('skt').value = gunEkle(bugunStr(), TAHMINI_OMUR[k] ?? 30);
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
        if (bilgi.kategori) $<HTMLSelectElement>('kategori').value = bilgi.kategori;
        tahminGoster();
        $('barkod-bilgi').textContent = `Barkod: ${kod} · ${bilgi.ad}`;
      } else {
        $('barkod-bilgi').textContent = `Barkod: ${kod} · ürün bulunamadı, adını yaz (bir sonraki sefere hatırlanır)`;
        $<HTMLInputElement>('ad').focus();
      }
    });
  $('tarih-oku').onclick = () => kameraEkrani('tarih', (iso) => ($<HTMLInputElement>('skt').value = iso));

  const formdan = (): Urun | null => {
    const ad = $<HTMLInputElement>('ad').value.trim();
    if (!ad) {
      toast('Ürün adını yaz');
      $<HTMLInputElement>('ad').focus();
      return null;
    }
    return {
      ...u,
      ad,
      kategori: $<HTMLSelectElement>('kategori').value,
      yer: $<HTMLSelectElement>('yer').value,
      skt: $<HTMLInputElement>('skt').value || undefined,
      miktar: $<HTMLInputElement>('miktar').value.trim() || undefined,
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
ciz();
servisIsciKaydet();
if (syncAyarOku()) simdiEsitle();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (syncAyarOku()) simdiEsitle();
    ciz(); // gün değişmiş olabilir
  }
});
window.addEventListener('online', () => syncAyarOku() && simdiEsitle());
yeniSurumVarMi().then((y) => {
  yeniSurum = y;
  if (y) ciz();
});
if (yerelMi()) document.documentElement.classList.add('yerel');
