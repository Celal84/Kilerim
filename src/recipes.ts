// Bitmek üzere olan ürünlerle basit tarif önerisi. İnternet ve API anahtarı gerektirmez.

import { kalanGun } from './dates';
import corbaEt from './tarifler/corba-et';
import sebzeBakliyat from './tarifler/sebze-bakliyat';
import kahvaltiHamurTatli from './tarifler/kahvalti-hamur-tatli';
import type { Kayit } from './store';

export interface Tarif {
  ad: string;
  kategori?: string;
  simge?: string;
  /** Her öğe bir malzeme; "|" ile ayrılanlar eş anlamlıdır. */
  malzemeler: string[];
  sure: string;
  adimlar: string;
}

const TARIF_SIMGE: Record<string, string> = {
  Menemen: '🍳', 'Sebzeli omlet': '🍳', 'Mercimek çorbası': '🥣', 'Domates çorbası': '🍅', 'Fırın sebze': '🥘',
  'Patates yemeği': '🥔', 'Zeytinyağlı taze fasulye': '🫛', 'Ispanak yemeği': '🥬', 'Kabak mücver': '🥒',
  'Patlıcan musakka': '🍆', 'Çoban salata': '🥗', 'Mevsim salata': '🥗', Cacık: '🥒', 'Yoğurtlu makarna': '🍝',
  'Domates soslu makarna': '🍝', 'Peynirli tost': '🥪', 'Yumurtalı ekmek': '🍞', 'Bayat ekmek köftesi': '🧆',
  Sütlaç: '🍮', Muhallebi: '🍮', 'Muzlu süt / smoothie': '🥤', 'Muzlu kek': '🍰', 'Elmalı kurabiye': '🍪',
  'Fırın elma / armut': '🍎', 'Meyve kompostosu': '🍹', Reçel: '🍓', 'Sebze çorbası': '🥣', 'Zeytinyağlı pırasa': '🧅',
  'Tavuk sote': '🍗', 'Fırında tavuk ve patates': '🍗', 'Kıymalı ıspanak / kabak': '🥘', 'Balık buğulama': '🐟',
  'Bulgur pilavı': '🍚', 'Kuru fasulye / nohut': '🫘', 'Patates salatası': '🥔', 'Gözleme / bazlama': '🫓',
};

export function tarifSimge(ad: string): string {
  return TARIF_SIMGE[ad] ?? TUM_TARIFLER.find((t) => t.ad === ad)?.simge ?? '🍽️';
}

export const TARIFLER: Tarif[] = [
  { ad: 'Menemen', malzemeler: ['yumurta', 'domates', 'biber', 'soğan'], sure: '15 dk', adimlar: 'Biberi ve isteğe göre soğanı yağda kavur, domatesi ekleyip suyunu çektir, yumurtaları kırıp karıştırarak pişir. Tuz ve pul biberle tatlandır.' },
  { ad: 'Sebzeli omlet', malzemeler: ['yumurta', 'biber|kabak|ıspanak|mantar', 'peynir'], sure: '10 dk', adimlar: 'Doğradığın sebzeyi tavada birkaç dakika sotele, çırpılmış yumurtayı dök, üstüne peynir serpip kapağı kapalı pişir.' },
  { ad: 'Mercimek çorbası', malzemeler: ['mercimek', 'soğan', 'havuç', 'patates', 'kimyon|nane|pul biber'], sure: '35 dk', adimlar: 'Soğanı yağda kavur, havuç ve patatesi ekle, yıkanmış mercimekle suyu koy. Yumuşayınca blenderdan geçir, kimyon ve nane-pul biberli yağla servis et.' },
  { ad: 'Domates çorbası', malzemeler: ['domates', 'un', 'tereyağı|yağ', 'süt', 'kaşar|peynir'], sure: '25 dk', adimlar: 'Unu yağda kokusu çıkana kadar kavur, rendelenmiş domatesi ekle, suyla açıp kaynat. Sütü ekleyip birkaç dakika daha pişir, kaşarla servis et.' },
  { ad: 'Fırın sebze', malzemeler: ['patates', 'kabak', 'patlıcan', 'biber', 'domates', 'soğan', 'kekik'], sure: '45 dk', adimlar: 'Sebzeleri iri doğra, zeytinyağı, tuz, kekik ve karabiberle harmanla, 200 °C fırında kızarana kadar pişir.' },
  { ad: 'Patates yemeği', malzemeler: ['patates', 'soğan', 'salça|domates', 'biber', 'kıyma|et'], sure: '35 dk', adimlar: 'Soğan ve isteğe göre kıymayı kavur, salçayı ekle, küp patatesleri koy, sıcak suyla patatesler yumuşayana kadar pişir.' },
  { ad: 'Zeytinyağlı taze fasulye', malzemeler: ['fasulye', 'soğan', 'domates', 'zeytinyağı'], sure: '45 dk', adimlar: 'Soğanı zeytinyağında öldür, fasulye ve domatesi ekle, az su ve bir tutam şekerle kısık ateşte yumuşayana kadar pişir. Soğuk servis et.' },
  { ad: 'Ispanak yemeği', malzemeler: ['ıspanak', 'soğan', 'pirinç|bulgur', 'yoğurt'], sure: '25 dk', adimlar: 'Soğanı kavur, yıkanmış ıspanağı ekle, bir avuç pirinçle az suda pişir. Sarımsaklı yoğurtla servis et.' },
  { ad: 'Kabak mücver', malzemeler: ['kabak', 'yumurta', 'un', 'dereotu|maydanoz', 'peynir'], sure: '30 dk', adimlar: 'Kabağı rendeleyip suyunu sık, yumurta, un, yeşillik ve peynirle karıştır. Kaşıkla tavaya döküp iki yüzünü kızart ya da fırında pişir.' },
  { ad: 'Patlıcan musakka', malzemeler: ['patlıcan', 'kıyma', 'soğan', 'domates', 'biber'], sure: '60 dk', adimlar: 'Patlıcanları kızart ya da fırınla, kıymayı soğan ve biberle kavur. Tepsiye patlıcan ve kıymayı diz, domates ve suyla fırında pişir.' },
  { ad: 'Çoban salata', malzemeler: ['domates', 'salatalık', 'biber', 'soğan', 'maydanoz', 'limon'], sure: '10 dk', adimlar: 'Hepsini küçük doğra, zeytinyağı, limon ve tuzla karıştır.' },
  { ad: 'Mevsim salata', malzemeler: ['marul|kıvırcık|roka', 'havuç', 'mısır', 'limon|nar ekşisi'], sure: '10 dk', adimlar: 'Yeşillikleri doğra, rendelenmiş havuç ve mısırı ekle, zeytinyağı ve limonla sos yap.' },
  { ad: 'Cacık', malzemeler: ['yoğurt', 'salatalık', 'sarımsak', 'nane|dereotu'], sure: '10 dk', adimlar: 'Salatalığı küçük doğra ya da rendele, sarımsaklı yoğurtla karıştır, suyla kıvamını ayarla, nane ve zeytinyağı gezdir.' },
  { ad: 'Yoğurtlu makarna', malzemeler: ['makarna', 'yoğurt', 'sarımsak', 'tereyağı', 'pul biber'], sure: '20 dk', adimlar: 'Makarnayı haşla, sarımsaklı yoğurdu üstüne dök, pul biberli tereyağı gezdir.' },
  { ad: 'Domates soslu makarna', malzemeler: ['makarna', 'domates', 'sarımsak', 'fesleğen|kekik', 'peynir|kaşar'], sure: '20 dk', adimlar: 'Sarımsağı zeytinyağında çevir, rendelenmiş domatesi koyulaşana kadar pişir, haşlanmış makarnayla karıştırıp peynir serp.' },
  { ad: 'Peynirli tost', malzemeler: ['ekmek', 'kaşar|peynir', 'domates', 'sucuk|salam'], sure: '10 dk', adimlar: 'Ekmeğin arasına peynir ve elindeki malzemeleri koy, tost makinesinde ya da tavada kızart.' },
  { ad: 'Yumurtalı ekmek', malzemeler: ['ekmek', 'yumurta', 'süt'], sure: '10 dk', adimlar: 'Yumurta ve sütü çırp, bayatlamış ekmek dilimlerini batırıp tavada iki yüzünü kızart.' },
  { ad: 'Bayat ekmek köftesi', malzemeler: ['ekmek', 'yumurta', 'soğan', 'maydanoz', 'peynir'], sure: '25 dk', adimlar: 'Ekmeği ıslatıp sık, yumurta, rendelenmiş soğan, maydanoz ve peynirle yoğur, köfte şekli verip kızart.' },
  { ad: 'Sütlaç', malzemeler: ['süt', 'pirinç', 'şeker', 'tarçın'], sure: '45 dk', adimlar: 'Pirinci az suda yumuşat, sütü ekleyip kıvam alana kadar karıştırarak pişir, şekeri koy. Kaselere paylaştırıp tarçın serp.' },
  { ad: 'Muhallebi', malzemeler: ['süt', 'nişasta|un', 'şeker', 'vanilya'], sure: '20 dk', adimlar: 'Süt, nişasta ve şekeri karıştırarak koyulaşana kadar pişir, vanilyayı ekle, kaselere döküp soğut.' },
  { ad: 'Muzlu süt / smoothie', malzemeler: ['muz|çilek|şeftali', 'süt|yoğurt', 'bal'], sure: '5 dk', adimlar: 'Meyveleri süt ya da yoğurtla blenderdan geçir, isteğe göre bal ekle.' },
  { ad: 'Muzlu kek', malzemeler: ['muz', 'yumurta', 'un', 'şeker', 'süt', 'kabartma tozu'], sure: '50 dk', adimlar: 'Olgun muzları ez, yumurta, şeker, süt ve yağla çırp, un ve kabartma tozunu ekle. 175 °C fırında yaklaşık 35 dakika pişir.' },
  { ad: 'Elmalı kurabiye', malzemeler: ['elma', 'tarçın', 'un', 'tereyağı', 'şeker'], sure: '45 dk', adimlar: 'Elmayı rendeleyip şeker ve tarçınla suyunu çekene kadar pişir. Tereyağı ve unla hamur yap, iç harcı koyup şekil ver, 180 °C fırında pişir.' },
  { ad: 'Fırın elma / armut', malzemeler: ['elma|armut|ayva', 'tarçın', 'ceviz', 'bal|şeker'], sure: '35 dk', adimlar: 'Meyveyi ikiye kesip çekirdeğini oy, içine ceviz, tarçın ve bal koy, fırında yumuşayana kadar pişir.' },
  { ad: 'Meyve kompostosu', malzemeler: ['elma|armut|ayva|erik|vişne|çilek|şeftali', 'şeker', 'karanfil|tarçın'], sure: '20 dk', adimlar: 'Meyveleri doğrayıp su, şeker ve karanfille 10-15 dakika kaynat, soğutup iç.' },
  { ad: 'Reçel', malzemeler: ['çilek|vişne|kayısı|erik|incir|ayva', 'şeker', 'limon'], sure: '60 dk', adimlar: 'Meyveyi şekerle bir gece beklet, kıvam alana kadar kısık ateşte pişir, sonunda limon suyu ekle, sıcakken kavanozla.' },
  { ad: 'Sebze çorbası', malzemeler: ['havuç', 'patates', 'kabak', 'soğan', 'kereviz|pırasa|bezelye'], sure: '35 dk', adimlar: 'Sebzeleri küçük doğra, soğanı kavurup sebzeleri ekle, suyla pişir. İstersen blenderdan geçir.' },
  { ad: 'Zeytinyağlı pırasa', malzemeler: ['pırasa', 'havuç', 'pirinç', 'limon'], sure: '35 dk', adimlar: 'Pırasa ve havucu zeytinyağında çevir, bir avuç pirinç ve suyla pişir, limonla servis et.' },
  { ad: 'Tavuk sote', malzemeler: ['tavuk', 'biber', 'domates', 'soğan', 'mantar'], sure: '30 dk', adimlar: 'Tavuğu küp doğrayıp yüksek ateşte sotele, soğan, biber ve mantarı ekle, domatesle birkaç dakika pişir.' },
  { ad: 'Fırında tavuk ve patates', malzemeler: ['tavuk', 'patates', 'kekik|kırmızı biber', 'sarımsak'], sure: '60 dk', adimlar: 'Tavuk ve patatesleri zeytinyağı, sarımsak ve baharatla harmanla, 200 °C fırında kızarana kadar pişir.' },
  { ad: 'Kıymalı ıspanak / kabak', malzemeler: ['kıyma', 'ıspanak|kabak', 'soğan', 'salça|domates'], sure: '30 dk', adimlar: 'Kıymayı soğanla kavur, salçayı ekle, doğranmış sebzeyi koyup kendi suyuyla pişir.' },
  { ad: 'Balık buğulama', malzemeler: ['balık', 'domates', 'biber', 'soğan', 'limon'], sure: '30 dk', adimlar: 'Tepsiye soğan, domates ve biberi diz, balığı üstüne koy, limon ve az su ekleyip kapağı kapalı ya da folyolu pişir.' },
  { ad: 'Bulgur pilavı', malzemeler: ['bulgur', 'soğan', 'biber', 'domates|salça'], sure: '30 dk', adimlar: 'Soğan ve biberi kavur, salça ya da domatesi ekle, bulguru çevir, iki katı sıcak suyla kısık ateşte pişir, demlendir.' },
  { ad: 'Kuru fasulye / nohut', malzemeler: ['kuru fasulye|nohut', 'soğan', 'salça', 'et|sucuk|pastırma'], sure: '90 dk', adimlar: 'Bir gece ıslattığın bakliyatı haşla, soğan ve salçayı kavurup ekle, isteğe göre etle kısık ateşte pişir.' },
  { ad: 'Patates salatası', malzemeler: ['patates', 'soğan|taze soğan', 'maydanoz', 'limon', 'pul biber'], sure: '30 dk', adimlar: 'Patatesleri haşlayıp küp doğra, yeşillik, soğan, limon, zeytinyağı ve pul biberle karıştır.' },
  { ad: 'Gözleme / bazlama', malzemeler: ['un', 'yoğurt', 'peynir', 'ıspanak|maydanoz|patates'], sure: '40 dk', adimlar: 'Un, yoğurt ve tuzla yumuşak hamur yoğur, açıp içine peynir ve yeşillik koy, kapatıp sacda ya da tavada pişir.' },
];

const ESKI_KATEGORI: Record<string, string> = {
  Menemen: 'Kahvaltılık', 'Sebzeli omlet': 'Kahvaltılık', 'Mercimek çorbası': 'Çorba', 'Domates çorbası': 'Çorba',
  'Sebze çorbası': 'Çorba', 'Fırın sebze': 'Sebze yemeği', 'Patates yemeği': 'Sebze yemeği',
  'Zeytinyağlı taze fasulye': 'Zeytinyağlı', 'Ispanak yemeği': 'Sebze yemeği', 'Kabak mücver': 'Sebze yemeği',
  'Patlıcan musakka': 'Etli yemek', 'Çoban salata': 'Salata', 'Mevsim salata': 'Salata', Cacık: 'Meze',
  'Yoğurtlu makarna': 'Makarna', 'Domates soslu makarna': 'Makarna', 'Peynirli tost': 'Kahvaltılık',
  'Yumurtalı ekmek': 'Kahvaltılık', 'Bayat ekmek köftesi': 'Etli yemek', Sütlaç: 'Tatlı', Muhallebi: 'Tatlı',
  'Muzlu süt / smoothie': 'İçecek', 'Muzlu kek': 'Tatlı', 'Elmalı kurabiye': 'Tatlı', 'Fırın elma / armut': 'Tatlı',
  'Meyve kompostosu': 'Tatlı', Reçel: 'Konserve', 'Zeytinyağlı pırasa': 'Zeytinyağlı', 'Tavuk sote': 'Tavuk',
  'Fırında tavuk ve patates': 'Tavuk', 'Kıymalı ıspanak / kabak': 'Etli yemek', 'Balık buğulama': 'Balık',
  'Bulgur pilavı': 'Pilav', 'Kuru fasulye / nohut': 'Bakliyat', 'Patates salatası': 'Salata', 'Gözleme / bazlama': 'Hamur işi',
};
for (const t of TARIFLER) t.kategori = ESKI_KATEGORI[t.ad] ?? 'Diğer';

/** "Ad|kategori|süre|simge|malzeme, malzeme/eşanlam|yapılış" satırlarını çözer. */
export function tarifSatirlari(metin: string): Tarif[] {
  return metin
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((satir) => {
      const [ad, kategori, sure, simge, malzeme, adimlar] = satir.split('|').map((x) => x.trim());
      return {
        ad,
        kategori,
        sure,
        simge,
        adimlar,
        malzemeler: malzeme
          .split(',')
          .map((m) => m.trim().split('/').map((x) => x.trim()).filter(Boolean).join('|'))
          .filter(Boolean),
      };
    });
}

/** Uygulamadaki tüm tarifler: eski 36 tarif + Türk mutfağı ağırlıklı geniş kütüphane. */
export const TUM_TARIFLER: Tarif[] = (() => {
  const liste = [...TARIFLER];
  const adlar = new Set(liste.map((t) => normal(t.ad)));
  for (const t of [corbaEt, sebzeBakliyat, kahvaltiHamurTatli].flatMap(tarifSatirlari)) {
    if (!adlar.has(normal(t.ad))) {
      adlar.add(normal(t.ad));
      liste.push(t);
    }
  }
  return liste;
})();

export const TARIF_KATEGORILERI = [
  'Çorba', 'Etli yemek', 'Tavuk', 'Balık', 'Sebze yemeği', 'Zeytinyağlı', 'Bakliyat', 'Pilav', 'Makarna',
  'Hamur işi', 'Kahvaltılık', 'Salata', 'Meze', 'Tatlı', 'İçecek', 'Dünya mutfağı', 'Konserve',
];

/** Her evde bulunduğu varsayılan, eksik sayılmayan malzemeler. */
const TEMEL = new Set(['su', 'tuz']);

export function normal(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .replace(/[âà]/g, 'a')
    .replace(/[îì]/g, 'i')
    .replace(/[ûù]/g, 'u')
    .trim();
}

export interface Oneri {
  tarif: Tarif;
  eslesen: { malzeme: string; urun: string; kalan?: number }[];
  eksik: string[];
  puan: number;
}

/**
 * Elde olan ürünlere göre tarifleri sıralar. Bitmek üzere olan (7 gün içinde)
 * ürünü en az bir tane kullanan tarifler öne çıkar.
 */
type EvUrunu = { ad: string; orijinal: string; kalan?: number };

function evUrunleri(kayitlar: Kayit[], bugun?: string): EvUrunu[] {
  return kayitlar
    .filter((k) => !k.deleted)
    .map((k) => ({ ad: normal(k.data.ad), orijinal: k.data.ad, kalan: k.data.skt ? kalanGun(k.data.skt, bugun) : undefined }))
    .filter((u) => u.kalan === undefined || u.kalan >= 0);
}

function eslestir(tarif: Tarif, urunler: EvUrunu[]): Oneri {
  const eslesen: Oneri['eslesen'] = [];
  const eksik: string[] = [];
  for (const m of tarif.malzemeler) {
    const secenek = m.split('|').map(normal);
    if (secenek.some((x) => TEMEL.has(x))) continue;
    const bulunan = urunler
      .filter((u) => secenek.some((s) => kelimeIceriyor(u.ad, s)))
      .sort((a, b) => (a.kalan ?? 9999) - (b.kalan ?? 9999))[0];
    if (bulunan) eslesen.push({ malzeme: m.split('|')[0], urun: bulunan.orijinal, kalan: bulunan.kalan });
    else eksik.push(m.split('|').join(' / '));
  }
  return { tarif, eslesen, eksik, puan: 0 };
}

/** Tüm tarifler, evdeki malzemelerle eşleşmeleriyle; isteğe göre arama ve kategori süzgeci. */
export function tarifAra(kayitlar: Kayit[], arama = '', kategori = 'Tümü', bugun?: string): Oneri[] {
  const urunler = evUrunleri(kayitlar, bugun);
  const q = normal(arama);
  return TUM_TARIFLER.filter((t) => kategori === 'Tümü' || t.kategori === kategori)
    .filter((t) => !q || normal(t.ad).includes(q) || t.malzemeler.some((m) => normal(m).includes(q)))
    .map((t) => {
      const o = eslestir(t, urunler);
      const toplam = o.eslesen.length + o.eksik.length || 1;
      o.puan = o.eslesen.length / toplam + o.eslesen.length * 0.01;
      return o;
    })
    .sort((a, b) => b.puan - a.puan || a.tarif.ad.localeCompare(b.tarif.ad, 'tr'));
}

export function tarifOner(kayitlar: Kayit[], bugun?: string, limit = 8): Oneri[] {
  const urunler = evUrunleri(kayitlar, bugun);
  const adaylar: Oneri[] = [];
  for (const tarif of TUM_TARIFLER) {
    const o = eslestir(tarif, urunler);
    if (!o.eslesen.some((e) => e.kalan !== undefined && e.kalan <= 7)) continue;
    adaylar.push(o);
  }
  // Açgözlü seçim: aynı acil ürünü kullanan tarifler art arda dizilmesin,
  // her acil ürün için en az bir tarif öne çıksın.
  const kullanim = new Map<string, number>();
  const puanla = (o: Oneri) =>
    o.eslesen.reduce(
      (p, e) => p + (e.kalan !== undefined && e.kalan <= 7 ? ((8 - e.kalan) * 2) / (1 + (kullanim.get(e.urun) ?? 0)) : 0),
      0,
    ) +
    o.eslesen.length * 3 -
    o.eksik.length * 2;
  const secilen: Oneri[] = [];
  while (adaylar.length && secilen.length < limit) {
    adaylar.forEach((o) => (o.puan = puanla(o)));
    adaylar.sort((a, b) => b.puan - a.puan);
    const o = adaylar.shift()!;
    secilen.push(o);
    for (const e of o.eslesen) if (e.kalan !== undefined && e.kalan <= 7) kullanim.set(e.urun, (kullanim.get(e.urun) ?? 0) + 1);
  }
  return secilen;
}

function kelimeIceriyor(urun: string, aranan: string): boolean {
  if (urun === aranan) return true;
  if (aranan.includes(' ')) return urun.includes(aranan);
  // Türkçe tamlamada asıl ürün son kelimedir: "biber salçası" salçadır, biber değil.
  // "Sivri biber", "kuru fasulye" gibi sıfatlı adlarda ise her kelimeye bakılır.
  const kelimeler = urun.split(/\s+/);
  const son = kelimeler[kelimeler.length - 1];
  const tamlama = kelimeler.length > 1 && son.length >= 4 && /(s[ıiuü]|y[ıiuü]|[ıiuü])$/.test(son);
  const bakilan = tamlama ? [son] : kelimeler;
  return bakilan.some((k) => k === aranan || (aranan.length >= 3 && k.startsWith(aranan) && k.length - aranan.length <= 3));
}
