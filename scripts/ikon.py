"""Kilerim simgesi: kavanoz + takvim etiketi.
Üretir: public/icon-192.png, icon-512.png, apple-touch-icon.png, iOS AppIcon (1024, alfasız) ve açılış ekranı.
Kullanım: python3 scripts/ikon.py   (pip install cairocffi)"""
import math
import pathlib
import cairocffi as cairo

kok = pathlib.Path(__file__).resolve().parent.parent
ZEMIN = '#f6efe4'


def renk(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def yuvarlak(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()


def ciz(c):  # 512 birimlik tuval
    g = cairo.LinearGradient(0, 0, 0, 512)
    g.add_color_stop_rgb(0, *renk('#fbf5ec'))
    g.add_color_stop_rgb(1, *renk('#efe3d0'))
    c.set_source(g)
    c.paint()
    # gölge
    c.save()
    c.translate(256, 452)
    c.scale(150, 18)
    c.arc(0, 0, 1, 0, 2 * math.pi)
    c.restore()
    c.set_source_rgba(0.35, 0.25, 0.15, 0.15)
    c.fill()
    # kavanoz gövdesi
    yuvarlak(c, 116, 150, 280, 300, 56)
    g = cairo.LinearGradient(116, 0, 396, 0)
    g.add_color_stop_rgb(0, *renk('#f2a65a'))
    g.add_color_stop_rgb(1, *renk('#d9772b'))
    c.set_source(g)
    c.fill()
    # cam parıltısı
    yuvarlak(c, 140, 178, 26, 210, 13)
    c.set_source_rgba(1, 1, 1, 0.35)
    c.fill()
    # boyun
    yuvarlak(c, 150, 128, 212, 34, 10)
    c.set_source_rgb(*renk('#c9661f'))
    c.fill()
    # kapak
    yuvarlak(c, 136, 70, 240, 70, 18)
    g = cairo.LinearGradient(0, 70, 0, 140)
    g.add_color_stop_rgb(0, *renk('#3f8a63'))
    g.add_color_stop_rgb(1, *renk('#2f6b4f'))
    c.set_source(g)
    c.fill()
    c.set_source_rgba(1, 1, 1, 0.18)
    for x in range(160, 360, 22):
        c.rectangle(x, 80, 8, 50)
    c.fill()
    # etiket (takvim)
    yuvarlak(c, 176, 230, 160, 150, 18)
    c.set_source_rgb(*renk('#fffdf9'))
    c.fill()
    yuvarlak(c, 176, 230, 160, 42, 18)
    c.rectangle(176, 252, 160, 20)
    c.set_source_rgb(*renk('#c8372d'))
    c.fill()
    for x in (214, 298):
        yuvarlak(c, x - 6, 218, 12, 30, 6)
        c.set_source_rgb(*renk('#2b2118'))
        c.fill()
    # onay işareti
    c.set_source_rgb(*renk('#2f6b4f'))
    c.set_line_width(20)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_join(cairo.LINE_JOIN_ROUND)
    c.move_to(212, 322)
    c.line_to(244, 352)
    c.line_to(302, 292)
    c.stroke()


def png(boyut, yol, olcek=None, kaydir=0, zemin=None, alfa=False):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32 if alfa else cairo.FORMAT_RGB24, boyut, boyut)
    c = cairo.Context(s)
    if zemin:
        c.set_source_rgb(*renk(zemin))
        c.paint()
    c.translate(kaydir, kaydir)
    o = olcek if olcek else boyut / 512
    c.scale(o, o)
    if zemin:
        yuvarlak(c, 0, 0, 512, 512, 110)
        c.clip()
    ciz(c)
    yol.parent.mkdir(parents=True, exist_ok=True)
    s.write_to_png(str(yol))


pub = kok / 'public'
png(192, pub / 'icon-192.png')
png(512, pub / 'icon-512.png')
png(180, pub / 'apple-touch-icon.png')



def acilis_foto(klasor):
    """Açılış ekranı: meyve-sebze yığını fotoğrafı (tasarim/gemini_yigin.png), kenarları zemine yumuşakça karışır."""
    from PIL import Image, ImageDraw, ImageFilter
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
    png(1024, xc / 'AppIcon.appiconset/AppIcon-512@2x.png')
    acilis_foto(xc / 'Splash.imageset')
print('simgeler hazır')
