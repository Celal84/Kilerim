// Kilerim hesap sunucusu — Cloudflare Workers + D1
// Kayıt/giriş, 30 gün Pro deneme, Pro süresi, hesap başına 2 cihaz, cihazlar arası liste eşitleme,
// hesap silme ve geliştiricinin kullandığı yönetim sayfası (/yonetim).
import YONETIM_SAYFASI from './yonetim.html';
import { DogrulamaHatasi, URUN_DENEME, URUN_PRO, appleDogrula, googleDogrula, sahteDogrula } from './magaza.js';

const IZINLI_KOKENLER = [
  'capacitor://localhost', // iPhone uygulaması
  'https://localhost', // Android uygulaması
  'http://localhost',
  'http://localhost:4173',
  'http://localhost:5173',
  'https://celal84.github.io',
];
const PBKDF2_TUR = 100000;
const MAKS_VERI = 1024 * 1024; // 1 MB
const HATALI_GIRIS_SINIRI = 8;
const KILIT_DK = 15;

// ---------- yardımcılar ----------
const simdi = () => new Date().toISOString();
const gunSonra = (gun) => new Date(Date.now() + gun * 86400000).toISOString();

function yanit(veri, durum = 200, istek) {
  const basliklar = { 'Content-Type': 'application/json; charset=utf-8', ...corsBasliklari(istek) };
  return new Response(JSON.stringify(veri), { status: durum, headers: basliklar });
}

function hata(kod, mesaj, durum = 400, istek, ek = {}) {
  return yanit({ hata: kod, mesaj, ...ek }, durum, istek);
}

function corsBasliklari(istek) {
  const koken = istek?.headers.get('Origin');
  if (!koken || !IZINLI_KOKENLER.includes(koken)) return {};
  return {
    'Access-Control-Allow-Origin': koken,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const b64url = (buf) => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rastgele = (n) => crypto.getRandomValues(new Uint8Array(n));

async function sifreHash(sifre, tuzB64) {
  const tuz = Uint8Array.from(atob(tuzB64), (c) => c.charCodeAt(0));
  const anahtar = await crypto.subtle.importKey('raw', new TextEncoder().encode(sifre), 'PBKDF2', false, ['deriveBits']);
  const bitler = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: tuz, iterations: PBKDF2_TUR }, anahtar, 256);
  return b64(bitler);
}

async function sha256(metin) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(metin));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function esitMi(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let fark = 0;
  for (let i = 0; i < a.length; i++) fark |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return fark === 0;
}

/** Okunması kolay şifre: 3 hece grubu + 2 rakam, ör. "kavun-tepe-limo-47" */
function okunurSifre() {
  const s = 'bcdfgklmnprstvyz';
  const u = 'aeiou';
  const r = rastgele(16);
  let k = 0;
  const hece = () => s[r[k++] % s.length] + u[r[k++] % u.length];
  const parca = () => hece() + hece();
  return `${parca()}-${parca()}-${parca()}-${String(r[15] % 90 + 10)}`;
}

function kullaniciAdiGecerli(ad) {
  return typeof ad === 'string' && /^[\p{L}\p{N}._-]{3,30}$/u.test(ad);
}

async function govde(istek) {
  try {
    return await istek.json();
  } catch {
    return {};
  }
}

// ---------- hesap durumu ----------
function hesapDurumu(k, env) {
  const t = simdi();
  if (k.pro_bitis === 'sinirsiz') return { durum: 'pro', bitis: null, kaynak: k.pro_kaynak };
  if (k.pro_bitis && k.pro_bitis > t) return { durum: 'pro', bitis: k.pro_bitis, kaynak: k.pro_kaynak };
  if (k.deneme_bitis && k.deneme_bitis > t) return { durum: 'deneme', bitis: k.deneme_bitis };
  return { durum: 'ucretsiz', bitis: null, denemeKullanildi: !!k.deneme_bitis };
}

async function hesapBilgisi(env, k, cihazId) {
  const cihazlar = await env.DB.prepare('SELECT cihaz_id, cihaz_adi, son_gorulme FROM cihazlar WHERE kullanici_id = ? ORDER BY olusturma')
    .bind(k.id)
    .all();
  const d = hesapDurumu(k, env);
  return {
    kullaniciAdi: k.kullanici_adi,
    hesapUuid: k.hesap_uuid,
    ...d,
    kalanGun: d.bitis ? Math.max(0, Math.ceil((Date.parse(d.bitis) - Date.now()) / 86400000)) : null,
    maksCihaz: Number(env.MAKS_CIHAZ || 2),
    ucretsizUrun: Number(env.UCRETSIZ_URUN || 10),
    cihazlar: cihazlar.results.map((c) => ({ cihazId: c.cihaz_id, ad: c.cihaz_adi, sonGorulme: c.son_gorulme, bu: c.cihaz_id === cihazId })),
  };
}

function planlar(env) {
  return [
    {
      id: 'ucretsiz',
      ad: 'Ücretsiz',
      fiyat: '0 ₺',
      ozellikler: [`En fazla ${env.UCRETSIZ_URUN || 10} ürün`, 'Renkli son kullanma takibi', 'Sanal dolap ve kütüphane', 'Bitmek üzere olanlarla tarif önerisi'],
    },
    {
      id: 'pro',
      ad: 'Pro',
      fiyat: env.PRO_FIYAT || '99,99 ₺ · tek seferlik',
      ozellikler: ['Sınırsız ürün', 'Barkod ve son kullanma tarihini kamerayla okuma', '300+ tarifin tamamı', `${env.MAKS_CIHAZ || 2} cihazda aynı liste`],
      deneme: `${env.DENEME_GUN || 30} gün ücretsiz dene`,
      urun: URUN_PRO,
    },
  ];
}

// ---------- oturum ----------
async function oturum(istek, env) {
  const a = istek.headers.get('Authorization') || '';
  const token = a.startsWith('Bearer ') ? a.slice(7) : '';
  if (!token) return null;
  const h = await sha256(token);
  const satir = await env.DB.prepare(
    'SELECT k.*, c.cihaz_id AS oturum_cihaz FROM cihazlar c JOIN kullanicilar k ON k.id = c.kullanici_id WHERE c.token_hash = ?',
  )
    .bind(h)
    .first();
  if (!satir) return null;
  await env.DB.prepare('UPDATE cihazlar SET son_gorulme = ? WHERE token_hash = ?').bind(simdi(), h).run();
  return satir;
}

async function cihazOturumuAc(env, kullaniciId, cihazId, cihazAdi) {
  const token = b64url(rastgele(32));
  const h = await sha256(token);
  const t = simdi();
  await env.DB.prepare(
    `INSERT INTO cihazlar (kullanici_id, cihaz_id, cihaz_adi, token_hash, olusturma, son_gorulme) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (kullanici_id, cihaz_id) DO UPDATE SET token_hash = excluded.token_hash, cihaz_adi = excluded.cihaz_adi, son_gorulme = excluded.son_gorulme`,
  )
    .bind(kullaniciId, cihazId, (cihazAdi || 'Cihaz').slice(0, 40), h, t, t)
    .run();
  return token;
}

// ---------- mağaza satın alımı ----------
async function satinAlmaBagla(istek, env, k) {
  const { platform, urun, islemId } = await govde(istek);
  if (![URUN_PRO, URUN_DENEME].includes(urun) || typeof islemId !== 'string' || !islemId) return hata('bicim', 'Geçersiz satın alma.', 400, istek);
  let s;
  try {
    if (env.SAHTE_DOGRULAMA === '1' && islemId.startsWith('test-')) s = sahteDogrula(urun, islemId);
    else if (platform === 'ios') s = await appleDogrula(env, islemId);
    else if (platform === 'android') s = await googleDogrula(env, urun, islemId);
    else return hata('bicim', 'Geçersiz platform.', 400, istek);
  } catch (e) {
    if (e instanceof DogrulamaHatasi) return hata(e.kod, e.message, e.kod === 'ayar' ? 503 : 400, istek);
    throw e;
  }
  if (s.urun !== urun) return hata('gecersiz', 'Satın alınan ürün eşleşmiyor.', 400, istek);
  if (s.iptal) return hata('iptal', 'Bu satın alma iade edilmiş ya da iptal edilmiş.', 400, istek);
  if (s.hesapBagi && k.hesap_uuid && s.hesapBagi !== k.hesap_uuid) return hata('baska_hesap', 'Bu satın alma başka bir hesaba ait.', 409, istek);
  const var_ = await env.DB.prepare('SELECT kullanici_id FROM satin_almalar WHERE kimlik = ?').bind(s.kimlik).first();
  if (var_ && var_.kullanici_id !== k.id) return hata('baska_hesap', 'Bu satın alma başka bir hesaba bağlı.', 409, istek);
  if (!var_)
    await env.DB.prepare('INSERT INTO satin_almalar (kimlik, kullanici_id, urun, tarih, ortam, kayit) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(s.kimlik, k.id, s.urun, s.tarih, s.ortam, simdi())
      .run();
  if (s.urun === URUN_PRO) {
    await env.DB.prepare('UPDATE kullanicilar SET pro_bitis = ?, pro_kaynak = ? WHERE id = ?')
      .bind('sinirsiz', platform === 'ios' ? 'app_store' : 'google_play', k.id)
      .run();
  } else {
    const bitis = new Date(Date.parse(s.tarih) + Number(env.DENEME_GUN || 30) * 86400000).toISOString();
    if (!k.deneme_bitis || k.deneme_bitis < bitis) await env.DB.prepare('UPDATE kullanicilar SET deneme_bitis = ? WHERE id = ?').bind(bitis, k.id).run();
  }
  const guncel = await env.DB.prepare('SELECT * FROM kullanicilar WHERE id = ?').bind(k.id).first();
  return yanit({ hesap: await hesapBilgisi(env, guncel, k.oturum_cihaz) }, 200, istek);
}

// ---------- uygulama uçları ----------
async function kayit(istek, env) {
  const { kullaniciAdi, sifre, cihazId, cihazAdi, platform } = await govde(istek);
  if (!kullaniciAdiGecerli(kullaniciAdi)) return hata('kullanici_adi', 'Kullanıcı adı 3-30 karakter olmalı; harf, rakam, nokta, tire ve alt çizgi kullanılabilir.', 400, istek);
  if (typeof sifre !== 'string' || sifre.length < 6) return hata('sifre', 'Şifre en az 6 karakter olmalı.', 400, istek);
  if (typeof cihazId !== 'string' || cihazId.length < 8) return hata('cihaz', 'Cihaz bilgisi eksik.', 400, istek);
  const var_ = await env.DB.prepare('SELECT id FROM kullanicilar WHERE kullanici_adi = ?').bind(kullaniciAdi).first();
  if (var_) return hata('alinmis', 'Bu kullanıcı adı alınmış.', 409, istek);

  const oncekiDeneme = await env.DB.prepare('SELECT 1 FROM deneme_cihazlari WHERE cihaz_id = ?').bind(cihazId).first();
  const tuz = b64(rastgele(16));
  const t = simdi();
  // iPhone'da deneme Apple kuralı gereği 0 ₺'lik uygulama içi satın almayla başlar; kayıtla verilmez.
  const iosMu = platform === 'ios';
  const deneme = oncekiDeneme || iosMu ? null : gunSonra(Number(env.DENEME_GUN || 30));
  const sonuc = await env.DB.prepare(
    'INSERT INTO kullanicilar (kullanici_adi, hesap_uuid, sifre_hash, tuz, olusturma, deneme_bitis) VALUES (?, ?, ?, ?, ?, ?) RETURNING *',
  )
    .bind(kullaniciAdi, crypto.randomUUID(), await sifreHash(sifre, tuz), tuz, t, deneme)
    .first();
  if (deneme) await env.DB.prepare('INSERT INTO deneme_cihazlari (cihaz_id, kullanici_id, tarih) VALUES (?, ?, ?)').bind(cihazId, sonuc.id, t).run();
  const token = await cihazOturumuAc(env, sonuc.id, cihazId, cihazAdi);
  return yanit(
    { token, hesap: await hesapBilgisi(env, sonuc, cihazId), mesaj: deneme || iosMu ? undefined : 'Bu cihazda deneme süresi daha önce kullanılmış.' },
    201,
    istek,
  );
}

async function giris(istek, env) {
  const { kullaniciAdi, sifre, cihazId, cihazAdi, cikarilacakCihaz } = await govde(istek);
  if (!kullaniciAdi || !sifre || !cihazId) return hata('eksik', 'Kullanıcı adı ve şifre gerekli.', 400, istek);
  const k = await env.DB.prepare('SELECT * FROM kullanicilar WHERE kullanici_adi = ?').bind(kullaniciAdi).first();
  const yanlis = () => hata('yanlis', 'Kullanıcı adı ya da şifre yanlış.', 401, istek);
  if (!k) return yanlis();
  if (k.kilit_bitis && k.kilit_bitis > simdi()) return hata('kilit', `Çok fazla hatalı deneme. ${KILIT_DK} dakika sonra tekrar dene.`, 429, istek);
  if (!esitMi(await sifreHash(sifre, k.tuz), k.sifre_hash)) {
    const n = k.hatali_giris + 1;
    await env.DB.prepare('UPDATE kullanicilar SET hatali_giris = ?, kilit_bitis = ? WHERE id = ?')
      .bind(n >= HATALI_GIRIS_SINIRI ? 0 : n, n >= HATALI_GIRIS_SINIRI ? new Date(Date.now() + KILIT_DK * 60000).toISOString() : null, k.id)
      .run();
    return yanlis();
  }
  await env.DB.prepare('UPDATE kullanicilar SET hatali_giris = 0, kilit_bitis = NULL WHERE id = ?').bind(k.id).run();

  const maks = Number(env.MAKS_CIHAZ || 2);
  const kayitli = await env.DB.prepare('SELECT cihaz_id, cihaz_adi, son_gorulme FROM cihazlar WHERE kullanici_id = ?').bind(k.id).all();
  const zatenVar = kayitli.results.some((c) => c.cihaz_id === cihazId);
  if (!zatenVar && kayitli.results.length >= maks) {
    if (cikarilacakCihaz && kayitli.results.some((c) => c.cihaz_id === cikarilacakCihaz)) {
      await env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ? AND cihaz_id = ?').bind(k.id, cikarilacakCihaz).run();
    } else {
      return hata('cihaz_siniri', `Bu hesap en fazla ${maks} cihazda açık olabilir. Devam etmek için bir cihazı çıkar.`, 409, istek, {
        cihazlar: kayitli.results.map((c) => ({ cihazId: c.cihaz_id, ad: c.cihaz_adi, sonGorulme: c.son_gorulme })),
      });
    }
  }
  const token = await cihazOturumuAc(env, k.id, cihazId, cihazAdi);
  return yanit({ token, hesap: await hesapBilgisi(env, k, cihazId) }, 200, istek);
}

async function uygulamaUclari(istek, env, yol) {
  const m = istek.method;
  if (yol === '/planlar' && m === 'GET') return yanit({ planlar: planlar(env) }, 200, istek);
  if (yol === '/kayit' && m === 'POST') return kayit(istek, env);
  if (yol === '/giris' && m === 'POST') return giris(istek, env);

  const k = await oturum(istek, env);
  if (!k) return hata('oturum', 'Oturum kapanmış, tekrar giriş yap.', 401, istek);

  if (yol === '/hesap' && m === 'GET') return yanit({ hesap: await hesapBilgisi(env, k, k.oturum_cihaz) }, 200, istek);

  if (yol === '/cikis' && m === 'POST') {
    await env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ? AND cihaz_id = ?').bind(k.id, k.oturum_cihaz).run();
    return yanit({ tamam: true }, 200, istek);
  }

  if (yol === '/cihaz-cikar' && m === 'POST') {
    const { cihazId } = await govde(istek);
    await env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ? AND cihaz_id = ?').bind(k.id, cihazId).run();
    return yanit({ hesap: await hesapBilgisi(env, k, k.oturum_cihaz) }, 200, istek);
  }

  if (yol === '/sifre' && m === 'POST') {
    const { eski, yeni } = await govde(istek);
    if (!esitMi(await sifreHash(eski || '', k.tuz), k.sifre_hash)) return hata('yanlis', 'Mevcut şifre yanlış.', 401, istek);
    if (typeof yeni !== 'string' || yeni.length < 6) return hata('sifre', 'Yeni şifre en az 6 karakter olmalı.', 400, istek);
    const tuz = b64(rastgele(16));
    await env.DB.prepare('UPDATE kullanicilar SET sifre_hash = ?, tuz = ? WHERE id = ?').bind(await sifreHash(yeni, tuz), tuz, k.id).run();
    return yanit({ tamam: true }, 200, istek);
  }

  if (yol === '/hesap' && m === 'DELETE') {
    const { sifre } = await govde(istek);
    if (!esitMi(await sifreHash(sifre || '', k.tuz), k.sifre_hash)) return hata('yanlis', 'Şifre yanlış.', 401, istek);
    await env.DB.batch([
      env.DB.prepare('DELETE FROM veriler WHERE kullanici_id = ?').bind(k.id),
      env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ?').bind(k.id),
      env.DB.prepare('DELETE FROM kullanicilar WHERE id = ?').bind(k.id),
    ]);
    return yanit({ tamam: true }, 200, istek);
  }

  if (yol === '/satin-alma' && m === 'POST') return satinAlmaBagla(istek, env, k);

  if (yol === '/veri' && m === 'GET') {
    const v = await env.DB.prepare('SELECT icerik, guncelleme FROM veriler WHERE kullanici_id = ?').bind(k.id).first();
    return yanit({ icerik: v ? JSON.parse(v.icerik) : null, guncelleme: v?.guncelleme ?? null }, 200, istek);
  }

  if (yol === '/veri' && m === 'PUT') {
    const metin = await istek.text();
    if (metin.length > MAKS_VERI) return hata('buyuk', 'Liste çok büyük (1 MB sınırı).', 413, istek);
    let j;
    try {
      j = JSON.parse(metin);
    } catch {
      return hata('bicim', 'Geçersiz veri.', 400, istek);
    }
    if (!j?.icerik || !Array.isArray(j.icerik.records)) return hata('bicim', 'Geçersiz veri.', 400, istek);
    const t = simdi();
    await env.DB.prepare(
      'INSERT INTO veriler (kullanici_id, icerik, guncelleme) VALUES (?, ?, ?) ON CONFLICT (kullanici_id) DO UPDATE SET icerik = excluded.icerik, guncelleme = excluded.guncelleme',
    )
      .bind(k.id, JSON.stringify(j.icerik), t)
      .run();
    return yanit({ guncelleme: t }, 200, istek);
  }

  return hata('yok', 'Bulunamadı.', 404, istek);
}

// ---------- yönetim (yalnızca geliştirici) ----------
async function yonetimUclari(istek, env, yol) {
  if (!env.YONETIM_ANAHTARI) return hata('kapali', 'YONETIM_ANAHTARI tanımlı değil.', 503, istek);
  const a = istek.headers.get('Authorization') || '';
  if (!esitMi(await sha256(a.replace(/^Bearer /, '')), await sha256(env.YONETIM_ANAHTARI))) return hata('yetki', 'Yönetim anahtarı yanlış.', 401, istek);
  const g = istek.method === 'GET' ? {} : await govde(istek);
  const bul = (ad) => env.DB.prepare('SELECT * FROM kullanicilar WHERE kullanici_adi = ?').bind(ad).first();
  const bitis = (gun) => (gun === null || gun === undefined || gun === '' || Number(gun) <= 0 ? 'sinirsiz' : gunSonra(Number(gun)));

  if (yol === '/yonetim/api/hesaplar') {
    const q = new URL(istek.url).searchParams.get('q') || '';
    const r = await env.DB.prepare(
      `SELECT k.kullanici_adi, k.olusturma, k.deneme_bitis, k.pro_bitis, k.pro_kaynak, k.not_yonetim,
              (SELECT COUNT(*) FROM cihazlar c WHERE c.kullanici_id = k.id) AS cihaz_sayisi
       FROM kullanicilar k WHERE k.kullanici_adi LIKE ? ORDER BY k.olusturma DESC LIMIT 200`,
    )
      .bind(`%${q}%`)
      .all();
    return yanit({ hesaplar: r.results.map((k) => ({ ...k, ...hesapDurumu(k, env) })) }, 200, istek);
  }

  if (yol === '/yonetim/api/hesap-ac') {
    if (!kullaniciAdiGecerli(g.kullaniciAdi)) return hata('kullanici_adi', 'Kullanıcı adı geçersiz.', 400, istek);
    if (await bul(g.kullaniciAdi)) return hata('alinmis', 'Bu kullanıcı adı alınmış.', 409, istek);
    const sifre = g.sifre && g.sifre.length >= 6 ? g.sifre : okunurSifre();
    const tuz = b64(rastgele(16));
    await env.DB.prepare(
      'INSERT INTO kullanicilar (kullanici_adi, hesap_uuid, sifre_hash, tuz, olusturma, pro_bitis, pro_kaynak, not_yonetim) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
      .bind(g.kullaniciAdi, crypto.randomUUID(), await sifreHash(sifre, tuz), tuz, simdi(), g.pro === false ? null : bitis(g.gun), g.pro === false ? null : 'yonetim', g.not || null)
      .run();
    return yanit({ kullaniciAdi: g.kullaniciAdi, sifre }, 201, istek);
  }

  const k = g.kullaniciAdi ? await bul(g.kullaniciAdi) : null;
  if (!k) return hata('yok', 'Hesap bulunamadı.', 404, istek);

  if (yol === '/yonetim/api/pro') {
    const deger = g.kaldir ? null : bitis(g.gun);
    await env.DB.prepare('UPDATE kullanicilar SET pro_bitis = ?, pro_kaynak = ? WHERE id = ?').bind(deger, deger ? 'yonetim' : null, k.id).run();
    return yanit({ tamam: true, proBitis: deger }, 200, istek);
  }
  if (yol === '/yonetim/api/sifre-sifirla') {
    const sifre = okunurSifre();
    const tuz = b64(rastgele(16));
    await env.DB.batch([
      env.DB.prepare('UPDATE kullanicilar SET sifre_hash = ?, tuz = ?, hatali_giris = 0, kilit_bitis = NULL WHERE id = ?').bind(await sifreHash(sifre, tuz), tuz, k.id),
      env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ?').bind(k.id),
    ]);
    return yanit({ kullaniciAdi: k.kullanici_adi, sifre }, 200, istek);
  }
  if (yol === '/yonetim/api/cihazlar') {
    const r = await env.DB.prepare('SELECT cihaz_id, cihaz_adi, son_gorulme FROM cihazlar WHERE kullanici_id = ?').bind(k.id).all();
    return yanit({ cihazlar: r.results }, 200, istek);
  }
  if (yol === '/yonetim/api/cihaz-cikar') {
    await env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ? AND cihaz_id = ?').bind(k.id, g.cihazId).run();
    return yanit({ tamam: true }, 200, istek);
  }
  if (yol === '/yonetim/api/sil') {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM veriler WHERE kullanici_id = ?').bind(k.id),
      env.DB.prepare('DELETE FROM cihazlar WHERE kullanici_id = ?').bind(k.id),
      env.DB.prepare('DELETE FROM kullanicilar WHERE id = ?').bind(k.id),
    ]);
    return yanit({ tamam: true }, 200, istek);
  }
  return hata('yok', 'Bulunamadı.', 404, istek);
}

export default {
  async fetch(istek, env) {
    const yol = new URL(istek.url).pathname.replace(/\/+$/, '') || '/';
    if (istek.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsBasliklari(istek) });
    try {
      if (yol === '/yonetim') return new Response(YONETIM_SAYFASI, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY' } });
      if (yol.startsWith('/yonetim/api/')) return await yonetimUclari(istek, env, yol);
      if (yol === '/') return yanit({ uygulama: 'Kilerim', durum: 'çalışıyor' }, 200, istek);
      return await uygulamaUclari(istek, env, yol);
    } catch (e) {
      console.error(e);
      return hata('sunucu', 'Sunucu hatası, sonra tekrar dene.', 500, istek);
    }
  },
};
