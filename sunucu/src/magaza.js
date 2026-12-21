// Mağaza satın alımlarının sunucuda doğrulanması.
// Apple: App Store Server API (In-App Purchase anahtarı ile ES256 JWT).
// Google: Google Play Developer API (servis hesabı ile RS256 JWT → OAuth erişim anahtarı).

export const URUN_PRO = 'com.celal84.kilerim.pro';
export const URUN_DENEME = 'com.celal84.kilerim.deneme30';
const BUNDLE = 'com.celal84.kilerim';

const b64url = (veri) => {
  const bayt = typeof veri === 'string' ? new TextEncoder().encode(veri) : new Uint8Array(veri);
  return btoa(String.fromCharCode(...bayt)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const b64urlCoz = (s) => {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return decodeURIComponent(escape(atob(t + '='.repeat((4 - (t.length % 4)) % 4))));
};

function pemAnahtar(pem) {
  const govde = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  return Uint8Array.from(atob(govde), (c) => c.charCodeAt(0));
}

async function jwtImzala(baslik, yuk, anahtarPem, algoritma) {
  const girdi = `${b64url(JSON.stringify(baslik))}.${b64url(JSON.stringify(yuk))}`;
  const es = algoritma === 'ES256';
  const anahtar = await crypto.subtle.importKey(
    'pkcs8',
    pemAnahtar(anahtarPem),
    es ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const imza = await crypto.subtle.sign(es ? { name: 'ECDSA', hash: 'SHA-256' } : 'RSASSA-PKCS1-v1_5', anahtar, new TextEncoder().encode(girdi));
  return `${girdi}.${b64url(imza)}`;
}

export function jwsYuku(jws) {
  return JSON.parse(b64urlCoz(jws.split('.')[1]));
}

export class DogrulamaHatasi extends Error {
  constructor(kod, mesaj) {
    super(mesaj);
    this.kod = kod;
  }
}

/** Apple: işlem numarasından satın almayı doğrular. Önce canlı, bulunamazsa test (sandbox) ortamına bakar. */
export async function appleDogrula(env, islemId, getir = fetch) {
  if (!env.APPLE_IAP_KEY || !env.APPLE_IAP_KEY_ID || !env.APPLE_ISSUER_ID) throw new DogrulamaHatasi('ayar', 'Apple doğrulama anahtarı tanımlı değil.');
  const t = Math.floor(Date.now() / 1000);
  const jwt = await jwtImzala(
    { alg: 'ES256', kid: env.APPLE_IAP_KEY_ID, typ: 'JWT' },
    { iss: env.APPLE_ISSUER_ID, iat: t, exp: t + 1200, aud: 'appstoreconnect-v1', bid: BUNDLE },
    env.APPLE_IAP_KEY,
    'ES256',
  );
  for (const sunucu of ['https://api.storekit.itunes.apple.com', 'https://api.storekit-sandbox.itunes.apple.com']) {
    const r = await getir(`${sunucu}/inApps/v1/transactions/${encodeURIComponent(islemId)}`, { headers: { Authorization: `Bearer ${jwt}` } });
    if (r.status === 404) continue;
    if (!r.ok) throw new DogrulamaHatasi('apple', `Apple doğrulaması başarısız (${r.status}).`);
    const j = await r.json();
    const i = jwsYuku(j.signedTransactionInfo);
    if (i.bundleId !== BUNDLE) throw new DogrulamaHatasi('gecersiz', 'Satın alma bu uygulamaya ait değil.');
    return {
      urun: i.productId,
      tarih: new Date(Number(i.purchaseDate)).toISOString(),
      kimlik: `ios:${i.originalTransactionId}`,
      hesapBagi: i.appAccountToken || null,
      iptal: !!i.revocationDate,
      ortam: i.environment,
    };
  }
  throw new DogrulamaHatasi('bulunamadi', 'Satın alma Apple kayıtlarında bulunamadı.');
}

/** Google Play: satın alma anahtarını (purchaseToken) doğrular. */
export async function googleDogrula(env, urun, token, getir = fetch) {
  if (!env.GOOGLE_SERVIS_HESABI) throw new DogrulamaHatasi('ayar', 'Google doğrulama hesabı tanımlı değil.');
  const sa = JSON.parse(env.GOOGLE_SERVIS_HESABI);
  const t = Math.floor(Date.now() / 1000);
  const jwt = await jwtImzala(
    { alg: 'RS256', typ: 'JWT' },
    { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/androidpublisher', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 },
    sa.private_key,
    'RS256',
  );
  const tr = await getir('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${jwt}`,
  });
  if (!tr.ok) throw new DogrulamaHatasi('google', 'Google oturumu açılamadı.');
  const { access_token } = await tr.json();
  const r = await getir(
    `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${BUNDLE}/purchases/products/${encodeURIComponent(urun)}/tokens/${encodeURIComponent(token)}`,
    { headers: { Authorization: `Bearer ${access_token}` } },
  );
  if (r.status === 404 || r.status === 400) throw new DogrulamaHatasi('bulunamadi', 'Satın alma Google Play kayıtlarında bulunamadı.');
  if (!r.ok) throw new DogrulamaHatasi('google', `Google doğrulaması başarısız (${r.status}).`);
  const p = await r.json();
  if (p.purchaseState !== 0) throw new DogrulamaHatasi('gecersiz', p.purchaseState === 2 ? 'Ödeme henüz tamamlanmadı.' : 'Satın alma iptal edilmiş.');
  return {
    urun,
    tarih: new Date(Number(p.purchaseTimeMillis)).toISOString(),
    kimlik: `android:${p.orderId || token}`,
    hesapBagi: p.obfuscatedExternalAccountId || null,
    iptal: false,
    ortam: p.purchaseType === 0 ? 'Sandbox' : 'Production',
  };
}

/** Yerel denemelerde gerçek mağazaya gitmeden kabul edilen sahte satın alma (yalnızca SAHTE_DOGRULAMA=1). */
export function sahteDogrula(urun, islemId) {
  return { urun, tarih: new Date().toISOString(), kimlik: `test:${islemId}`, hesapBagi: null, iptal: false, ortam: 'Sandbox' };
}
