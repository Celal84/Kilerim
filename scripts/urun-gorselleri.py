"""Kütüphane ürün görselleri: tasarim/gemini_kutuphane*.png içindeki kartlardan ürün fotoğraflarını keser.
Görseller yeniden örneklenmez (kalite düşmez); yalnızca kırpılır, kenarı beyazla kareye tamamlanır, PNG kaydedilir.
Aynı ürün iki görselde varsa daha büyük olanı seçilir. Kullanım: python3 scripts/urun-gorselleri.py"""
import pathlib
import numpy as np
from PIL import Image

kok = pathlib.Path(__file__).resolve().parent.parent
hedef = kok / 'public/urunler'
hedef.mkdir(parents=True, exist_ok=True)

K4_1 = [(152, 258), (267, 373), (382, 488), (496, 603)]
K3_1 = [(152, 296), (305, 449), (459, 603)]
K4_2 = [(123, 241), (253, 371), (383, 501), (513, 631)]
KAYNAK = {
    'gemini_kutuphane1.png': [
        ((261, 387), K4_1, ['domates', 'sivri-biber', 'muz', 'ispanak']),
        ((396, 521), K4_1, ['limon', 'havuc', 'sogan', 'elma']),
        ((565, 675), K3_1, ['sut', 'yogurt', 'yumurta']),
        ((684, 795), K3_1, ['kasar', 'beyaz-peynir', 'tereyagi']),
        ((838, 949), K3_1, ['kirmizi-mercimek', 'bulgur', 'pirinc']),
        ((958, 1068), K3_1, ['makarna', 'nohut', 'un']),
        ((1112, 1222), K4_1, ['pul-biber', 'kimyon', 'karabiber', 'kekik']),
    ],
    'gemini_kutuphane2.png': [
        ((326, 447), K4_2, ['domates', 'salatalik', 'sivri-biber', 'brokoli']),
        ((460, 581), K4_2, ['mantar', 'patlican', 'kabak', 'marul']),
        ((594, 715), K4_2, ['sarimsak', 'patates', 'havuc', 'ispanak']),
        ((767, 889), K4_2, ['muz', 'elma', 'limon', 'portakal']),
        ((901, 1022), K4_2, ['cilek', 'avokado']),
        ((1075, 1196), K4_2, ['sut', 'yogurt', 'yumurta', 'beyaz-peynir']),
    ],
}

secilen = {}
for dosya, satirlar in KAYNAK.items():
    im = Image.open(kok / 'tasarim' / dosya).convert('RGB')
    a = np.array(im).astype(int)
    for (y0, y1), kolonlar, adlar in satirlar:
        for (x0, x1), ad in zip(kolonlar, adlar):
            ust, alt = y0 + 3, y1 - 50  # alttaki yazı alanı hariç
            bolge = a[ust:alt, x0 + 3:x1 - 3]
            zemin = np.median(np.concatenate([bolge[0], bolge[:, 0], bolge[:, -1]]), axis=0)
            fark = np.abs(bolge - zemin).max(axis=2) > 22
            ys, xs = np.where(fark)
            if len(ys) < 20:
                print('bulunamadı', ad)
                continue
            p = 4
            by0, by1 = max(0, ys.min() - p), min(bolge.shape[0], ys.max() + p + 1)
            bx0, bx1 = max(0, xs.min() - p), min(bolge.shape[1], xs.max() + p + 1)
            parca = im.crop((x0 + 3 + bx0, ust + by0, x0 + 3 + bx1, ust + by1))
            boyut = max(parca.size)
            pa = np.array(parca).astype(int)
            kenar = np.concatenate([pa[0], pa[-1], pa[:, 0], pa[:, -1]])
            dolgu = tuple(int(v) for v in np.median(kenar, axis=0))
            kare = Image.new('RGB', (boyut, boyut), dolgu)
            kare.paste(parca, ((boyut - parca.width) // 2, (boyut - parca.height) // 2))
            if ad not in secilen or boyut > secilen[ad].size[0]:
                secilen[ad] = kare
for ad, img in sorted(secilen.items()):
    img.save(hedef / f'{ad}.png')
print(len(secilen), 'görsel:', ', '.join(f'{a}({i.size[0]})' for a, i in sorted(secilen.items())))
