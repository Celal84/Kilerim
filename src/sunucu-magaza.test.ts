// Sunucudaki mağaza doğrulamasını gerçek Apple/Google'a gitmeden dener (sahte yanıtlar, gerçek imzalama).
import { describe, expect, it } from 'vitest';
// @ts-expect-error: JS modülü
import { appleDogrula, googleDogrula, jwsYuku, URUN_PRO } from '../sunucu/src/magaza.js';

async function pem(tur: 'ec' | 'rsa') {
  const k = await crypto.subtle.generateKey(
    tur === 'ec' ? { name: 'ECDSA', namedCurve: 'P-256' } : { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const ham = await crypto.subtle.exportKey('pkcs8', k.privateKey);
  const b = btoa(String.fromCharCode(...new Uint8Array(ham)));
  return { pem: `-----BEGIN PRIVATE KEY-----\n${b}\n-----END PRIVATE KEY-----`, acik: k.publicKey };
}
const b64url = (o: object) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

describe('Apple satın alma doğrulaması', () => {
  it('ES256 JWT imzalar, canlıda yoksa test ortamına bakar, işlemi çözer', async () => {
    const { pem: anahtar, acik } = await pem('ec');
    const istekler: string[] = [];
    const getir = async (url: string, o: { headers: Record<string, string> }) => {
      istekler.push(url);
      const jwt = o.headers.Authorization.slice(7);
      const [b, y, imza] = jwt.split('.');
      const dogru = await crypto.subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        acik,
        Uint8Array.from(atob(imza.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - (imza.length % 4)) % 4)), (c) => c.charCodeAt(0)),
        new TextEncoder().encode(`${b}.${y}`),
      );
      expect(dogru).toBe(true);
      expect(jwsYuku(jwt)).toMatchObject({ iss: 'issuer', aud: 'appstoreconnect-v1', bid: 'com.celal84.kilerim' });
      if (url.includes('storekit.itunes')) return new Response('', { status: 404 });
      const islem = { bundleId: 'com.celal84.kilerim', productId: URUN_PRO, purchaseDate: 1766000000000, originalTransactionId: '2000001', appAccountToken: 'u-1', environment: 'Sandbox' };
      return new Response(JSON.stringify({ signedTransactionInfo: `x.${b64url(islem)}.y` }));
    };
    const s = await appleDogrula({ APPLE_IAP_KEY: anahtar, APPLE_IAP_KEY_ID: 'KID', APPLE_ISSUER_ID: 'issuer' }, '2000009', getir);
    expect(istekler.length).toBe(2);
    expect(s).toMatchObject({ urun: URUN_PRO, kimlik: 'ios:2000001', hesapBagi: 'u-1', iptal: false, ortam: 'Sandbox' });
  });
  it('başka uygulamanın satın alması reddedilir', async () => {
    const { pem: anahtar } = await pem('ec');
    const getir = async () => new Response(JSON.stringify({ signedTransactionInfo: `x.${b64url({ bundleId: 'com.baska.app', productId: URUN_PRO, purchaseDate: 1 })}.y` }));
    await expect(appleDogrula({ APPLE_IAP_KEY: anahtar, APPLE_IAP_KEY_ID: 'K', APPLE_ISSUER_ID: 'I' }, '1', getir)).rejects.toThrow('bu uygulamaya ait değil');
  });
});

describe('Google Play satın alma doğrulaması', () => {
  it('servis hesabıyla oturum açar, tamamlanmış satın almayı kabul eder, bekleyeni reddeder', async () => {
    const { pem: anahtar } = await pem('rsa');
    const env = { GOOGLE_SERVIS_HESABI: JSON.stringify({ client_email: 'kilerim@x.iam.gserviceaccount.com', private_key: anahtar }) };
    let durum = 0;
    const getir = async (url: string) => {
      if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 'at' }));
      expect(url).toContain('/applications/com.celal84.kilerim/purchases/products/com.celal84.kilerim.pro/tokens/tok');
      return new Response(JSON.stringify({ purchaseState: durum, purchaseTimeMillis: '1766000000000', orderId: 'GPA.1', obfuscatedExternalAccountId: 'u-2' }));
    };
    expect(await googleDogrula(env, URUN_PRO, 'tok', getir)).toMatchObject({ kimlik: 'android:GPA.1', hesapBagi: 'u-2' });
    durum = 2;
    await expect(googleDogrula(env, URUN_PRO, 'tok', getir)).rejects.toThrow('henüz tamamlanmadı');
  });
});
