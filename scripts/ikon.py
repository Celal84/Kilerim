"""Kilerim açılış ekranı ve simgeleri.
Açılış: tasarim/gemini_yigin.png (meyve-sebze yığını) kenarları zemine yumuşakça karışacak şekilde 2732×2732 tuvale konur.
Simge: scripts/logo.py ile çizilir (kavanoz + filiz tasarımı).
Kullanım: python3 scripts/ikon.py   (pip install cairocffi pillow)"""
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

kok = pathlib.Path(__file__).resolve().parent.parent


def acilis_foto(klasor):
    foto = Image.open(kok / 'tasarim/gemini_yigin.png').convert('RGB')
    ust, alt = foto.getpixel((foto.width // 2, 4)), foto.getpixel((foto.width // 2, foto.height - 4))
    N = 2732
    zemin = Image.new('RGB', (1, 2))
    zemin.putpixel((0, 0), ust)
    zemin.putpixel((0, 1), alt)
    zemin = zemin.resize((N, N), Image.BILINEAR)
    h = 2200
    w = round(foto.width * h / foto.height)
    foto = foto.resize((w, h), Image.LANCZOS)
    maske = Image.new('L', (w, h), 0)
    ImageDraw.Draw(maske).rectangle((60, 60, w - 60, h - 60), fill=255)
    maske = maske.filter(ImageFilter.GaussianBlur(40))
    zemin.paste(foto, ((N - w) // 2, (N - h) // 2), maske)
    for ad in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'):
        zemin.save(klasor / ad)


xc = kok / 'ios/App/App/Assets.xcassets'
if xc.exists():
    acilis_foto(xc / 'Splash.imageset')
subprocess.run([sys.executable, str(kok / 'scripts/logo.py'), 'a'], check=True)
print('açılış ve simgeler hazır')
