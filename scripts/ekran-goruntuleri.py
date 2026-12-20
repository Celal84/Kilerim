"""App Store ekran görüntüleri (1320×2868): magaza/ekranlar/tr/
Kullanım: npm run build && npx vite preview --port 4173 &  sonra  python3 scripts/ekran-goruntuleri.py"""
import asyncio
import datetime
import json
import pathlib
import uuid

from playwright.async_api import async_playwright

kok = pathlib.Path(__file__).resolve().parent.parent
hedef = kok / 'magaza/ekranlar/tr'
hedef.mkdir(parents=True, exist_ok=True)
ADRES = 'http://localhost:4173/'

bugun = datetime.date.today()
URUNLER = [
    ('Yoğurt', 'Süt ürünü', 'Buzdolabı', -1, '1 kg'),
    ('Domates', 'Sebze', 'Meyve sebze sepeti', 1, '6 adet'),
    ('Sivri biber', 'Sebze', 'Meyve sebze sepeti', 2, '250 g'),
    ('Muz', 'Meyve', 'Meyve sebze sepeti', 3, '4 adet'),
    ('Süt', 'Süt ürünü', 'Buzdolabı', 5, '1 L'),
    ('Kırmızı mercimek', 'Bakliyat / Tahıl', 'Kiler', 6, '1 kg'),
    ('Yumurta', 'Süt ürünü', 'Buzdolabı', 12, '10 adet'),
    ('Kaşar peyniri', 'Süt ürünü', 'Buzdolabı', 24, '400 g'),
    ('Pul biber', 'Baharat', 'Baharat dolabı', 210, '200 g'),
    ('Kimyon', 'Baharat', 'Baharat dolabı', 400, '100 g'),
    ('Domates salçası', 'Konserve / Sos', 'Kiler', 280, '700 g'),
]


def veri():
    z = datetime.datetime.now(datetime.timezone.utc).isoformat().replace('+00:00', 'Z')
    kayitlar = []
    for ad, kat, yer, gun, mik in URUNLER:
        kayitlar.append({
            'id': str(uuid.uuid4()), 'updatedAt': z, 'deleted': False,
            'data': {'ad': ad, 'kategori': kat, 'yer': yer, 'miktar': mik,
                     'skt': (bugun + datetime.timedelta(days=gun)).isoformat(), 'eklenme': z},
        })
    return {
        'app': 'Kilerim', 'schemaVersion': 1, 'updatedAt': z, 'updatedBy': 'ekran', 'records': kayitlar,
        'settings': {'updatedAt': z, 'data': {'yerler': ['Buzdolabı', 'Derin dondurucu', 'Kiler', 'Baharat dolabı', 'Meyve sebze sepeti'], 'barkodlar': {}}},
    }


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--lang=tr-TR'], env={**__import__('os').environ, 'LANG': 'tr_TR.UTF-8', 'LANGUAGE': 'tr'})
        ctx = await b.new_context(viewport={'width': 440, 'height': 956}, device_scale_factor=3, locale='tr-TR')
        await ctx.route('https://api.github.com/**', lambda r: r.fulfill(status=404, body='{}'))
        pg = await ctx.new_page()
        await pg.goto(ADRES)
        await pg.evaluate("sessionStorage.setItem('kilerim.acilis', '1')")
        await pg.evaluate("v => localStorage.setItem('kilerim.veri', JSON.stringify(v))", veri())
        await pg.reload()
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(hedef / '01_dolap.png'))

        await pg.click('[data-sekme=tarif]')
        await pg.wait_for_timeout(300)
        await pg.click('.tarif details summary')
        await pg.wait_for_timeout(200)
        await pg.screenshot(path=str(hedef / '02_tarifler.png'))

        await pg.click('[data-sekme=dolap]')
        await pg.click('.hizli-ekle')
        await pg.fill('[data-f=ad]', 'Ispanak')
        await pg.select_option('[data-secim=kategori] select', 'Sebze')
        await pg.select_option('[data-secim=yer] select', 'Buzdolabı')
        await pg.click('[data-f=tahmini]')
        await pg.fill('[data-f=miktar]', '1 demet')
        await pg.evaluate('document.activeElement && document.activeElement.blur()'); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(hedef / '03_ekle.png'))
        await pg.click('[data-f=kapat]')

        await pg.click('[data-gorunum=raf]')
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=str(hedef / '04_sanal_dolap.png'))

        await pg.click('[data-sekme=kutuphane]')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=str(hedef / '05_kutuphane.png'))
        await b.close()
    print('ekran görüntüleri:', sorted(x.name for x in hedef.iterdir()))


asyncio.run(main())
